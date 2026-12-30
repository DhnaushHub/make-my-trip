package com.makemytrip.makemytrip.controllers;

import com.makemytrip.makemytrip.controllers.dto.PaymentInitiateRequest;
import com.makemytrip.makemytrip.controllers.dto.PaymentVerifyRequest;
import com.makemytrip.makemytrip.exception.ResourceNotFoundException;
import com.makemytrip.makemytrip.models.Booking;
import com.makemytrip.makemytrip.models.Payment;
import com.makemytrip.makemytrip.repositories.BookingRepository;
import com.makemytrip.makemytrip.repositories.PaymentRepository;
import com.makemytrip.makemytrip.services.NotificationService;
import jakarta.validation.Valid;
import org.bson.types.ObjectId;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.util.HexFormat;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/payments")
@PreAuthorize("isAuthenticated()")
public class PaymentController {

    private final PaymentRepository paymentRepository;
    private final BookingRepository bookingRepository;
    private final NotificationService notificationService;

    @Value("${app.payment.razorpay.key-id:}")
    private String razorpayKeyId;

    @Value("${app.payment.razorpay.key-secret:}")
    private String razorpayKeySecret;

    public PaymentController(
            PaymentRepository paymentRepository,
            BookingRepository bookingRepository,
            NotificationService notificationService
    ) {
        this.paymentRepository = paymentRepository;
        this.bookingRepository = bookingRepository;
        this.notificationService = notificationService;
    }

    @PostMapping("/initiate")
    public ResponseEntity<Map<String, Object>> initiate(
            Authentication auth,
            @Valid @RequestBody PaymentInitiateRequest req
    ) {
        if (!ObjectId.isValid(req.bookingId())) {
            throw new ResourceNotFoundException("Booking was not found.");
        }
        Booking booking = bookingRepository.findByIdAndUserId(req.bookingId(), auth.getName())
                .orElseThrow(() -> new ResourceNotFoundException("Booking was not found."));

        boolean razorpayConfigured = razorpayKeyId != null && !razorpayKeyId.isBlank()
                && razorpayKeySecret != null && !razorpayKeySecret.isBlank();
        String gateway = razorpayConfigured && "RAZORPAY".equalsIgnoreCase(req.gateway()) ? "RAZORPAY" : "DEMO_SANDBOX";

        Payment p = new Payment();
        p.setBookingId(booking.getId());
        p.setUserId(auth.getName());
        p.setGateway(gateway);
        p.setProviderOrderId("ORD-" + UUID.randomUUID().toString().replace("-", "").substring(0, 12).toUpperCase());
        p.setAmount(java.math.BigDecimal.valueOf(booking.getPrice()));
        p.setCurrency("INR");
        p.setStatus("INITIATED");
        Payment saved = paymentRepository.save(p);

        booking.setPaymentStatus("INITIATED");
        booking.setPaymentId(saved.getId());
        bookingRepository.save(booking);

        Map<String, Object> body = new LinkedHashMap<>();
        body.put("payment", saved);
        body.put("razorpayConfigured", razorpayConfigured);
        if (razorpayConfigured) body.put("razorpayKeyId", razorpayKeyId);
        body.put("note", razorpayConfigured
                ? "Payment order created."
                : "Razorpay keys not configured — running in DEMO_SANDBOX mode (no real money charged).");
        return ResponseEntity.ok(body);
    }

    @PostMapping("/verify")
    public ResponseEntity<Map<String, Object>> verify(
            Authentication auth,
            @Valid @RequestBody PaymentVerifyRequest req
    ) {
        Payment payment = paymentRepository.findByProviderOrderIdAndUserId(req.orderId(), auth.getName())
                .orElseThrow(() -> new ResourceNotFoundException("Payment order not found."));
        Booking booking = bookingRepository.findByIdAndUserId(payment.getBookingId(), auth.getName())
                .orElseThrow(() -> new ResourceNotFoundException("Booking not found."));

        if (req.simulateFailure()) {
            payment.setStatus("FAILED");
            payment.setFailureReason("Simulated payment failure in sandbox.");
            payment.setUpdatedAt(LocalDateTime.now());
            paymentRepository.save(payment);
            booking.setPaymentStatus("FAILED");
            booking.setStatus("FAILED");
            bookingRepository.save(booking);
            notificationService.createNotification(auth.getName(), "Payment failed",
                    "Demo payment for booking " + booking.getBookingReference() + " failed.", "ERROR");
            return ResponseEntity.badRequest().body(Map.of("error", "Payment verification failed.", "payment", payment));
        }

        if ("RAZORPAY".equals(payment.getGateway())) {
            if (req.signature() == null || req.signature().isBlank() || !verifyRazorpaySignature(req.orderId(), req.paymentId(), req.signature())) {
                payment.setStatus("FAILED");
                payment.setFailureReason("Invalid Razorpay HMAC-SHA256 signature.");
                payment.setUpdatedAt(LocalDateTime.now());
                paymentRepository.save(payment);
                booking.setPaymentStatus("FAILED");
                bookingRepository.save(booking);
                return ResponseEntity.badRequest().body(Map.of("error", "Payment signature verification failed."));
            }
            payment.setStatus("VERIFIED");
            booking.setPaymentStatus("VERIFIED");
        } else {
            payment.setStatus("DEMO_VERIFIED");
            booking.setPaymentStatus("DEMO_VERIFIED");
        }

        payment.setProviderPaymentId(req.paymentId());
        payment.setUpdatedAt(LocalDateTime.now());
        paymentRepository.save(payment);

        booking.setStatus("CONFIRMED");
        booking.setUpdatedAt(LocalDateTime.now());
        bookingRepository.save(booking);

        notificationService.createNotification(auth.getName(), "Payment verified (DEMO)",
                "Demo payment of ₹" + payment.getAmount() + " verified for booking " + booking.getBookingReference() + ".", "SUCCESS");
        return ResponseEntity.ok(Map.of("payment", payment, "booking", booking));
    }

    @GetMapping("/booking/{bookingId}")
    public ResponseEntity<Payment> getPaymentForBooking(@PathVariable String bookingId, Authentication auth) {
        return paymentRepository.findTopByBookingIdAndUserIdOrderByCreatedAtDesc(bookingId, auth.getName())
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    private boolean verifyRazorpaySignature(String orderId, String paymentId, String signature) {
        if (razorpayKeySecret == null || razorpayKeySecret.isBlank()) return false;
        try {
            Mac sha256 = Mac.getInstance("HmacSHA256");
            sha256.init(new SecretKeySpec(razorpayKeySecret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            String payload = orderId + "|" + paymentId;
            String expected = HexFormat.of().formatHex(sha256.doFinal(payload.getBytes(StandardCharsets.UTF_8)));
            return expected.equalsIgnoreCase(signature.trim());
        } catch (Exception ex) {
            return false;
        }
    }
}

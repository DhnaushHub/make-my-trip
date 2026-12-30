package com.makemytrip.makemytrip.controllers;

import com.makemytrip.makemytrip.controllers.dto.WalletPaymentRequest;
import com.makemytrip.makemytrip.models.Booking;
import com.makemytrip.makemytrip.models.Wallet;
import com.makemytrip.makemytrip.models.WalletTransaction;
import com.makemytrip.makemytrip.repositories.BookingRepository;
import com.makemytrip.makemytrip.services.WalletService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;

/**
 * Controller for wallet-based payments.
 * Integrates demo wallet with booking payment flow.
 */
@RestController
@RequestMapping("/api/payments/demo")
public class WalletPaymentController {

    private static Map<String, Object> errorBody(String error, String message) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("error", error);
        body.put("message", message != null && !message.isBlank() ? message : error);
        return body;
    }

    @Autowired
    private WalletService walletService;

    @Autowired
    private BookingRepository bookingRepository;

    /**
     * Charge wallet for a booking.
     * POST /api/payments/demo/charge
     */
    @PostMapping("/charge")
    @Transactional
    public ResponseEntity<?> chargeWallet(
            Authentication authentication,
            @RequestBody WalletPaymentRequest request
    ) {
        try {
            String userId = authentication.getName();

            // Get or create wallet
            Wallet wallet = walletService.getOrCreateWallet(userId);

            // Get booking
            Booking booking = bookingRepository.findById(request.getBookingId())
                    .orElseThrow(() -> new IllegalArgumentException("Booking not found"));

            // Verify booking ownership
            if (!userId.equals(booking.getUserId())) {
                return ResponseEntity.status(403).body(Map.of(
                        "error", "Access denied",
                        "message", "You do not own this booking"
                ));
            }

            // Check if booking is already paid
            if ("DEMO_VERIFIED".equals(booking.getPaymentStatus()) || "VERIFIED".equals(booking.getPaymentStatus())) {
                return ResponseEntity.badRequest().body(Map.of(
                        "error", "Already paid",
                        "message", "This booking has already been paid"
                ));
            }

            // Generate idempotency key if not provided
            String idempotencyKey = request.getIdempotencyKey();
            if (idempotencyKey == null) {
                idempotencyKey = "WALLET-PAY-" + booking.getId() + "-" + UUID.randomUUID().toString();
            }

            // Debit wallet
            WalletTransaction transaction = walletService.debitWallet(
                    wallet,
                    request.getAmountInPaise(),
                    booking.getId(),
                    booking.getBookingReference(),
                    "Payment for " + booking.getBookingType() + " booking",
                    idempotencyKey
            );

            // Update booking payment status
            booking.setPaymentStatus("DEMO_VERIFIED");
            booking.setPaymentId(transaction.getId());
            booking.setStatus("DEMO_CONFIRMED");
            booking.setUpdatedAt(java.time.LocalDateTime.now());
            bookingRepository.save(booking);

            // Create notification
            walletService.createNotification(
                    userId,
                    "Booking Payment Successful",
                    String.format("Your %s booking has been paid with demo wallet. Reference: %s",
                            booking.getBookingType(), booking.getBookingReference())
            );

            return ResponseEntity.ok(Map.of(
                    "success", true,
                    "message", "Payment successful",
                    "transaction", transaction,
                    "booking", booking,
                    "newBalance", walletService.getWalletSummary(userId)
            ));

        } catch (IllegalStateException e) {
            return ResponseEntity.badRequest().body(errorBody("Payment failed", e.getMessage()));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(errorBody("Invalid request", e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body(errorBody("Payment processing failed", e.getMessage()));
        }
    }

    /**
     * Get payment history for authenticated user.
     * GET /api/payments/me/history
     */
    @GetMapping("/me/history")
    public ResponseEntity<?> getPaymentHistory(Authentication authentication) {
        try {
            String userId = authentication.getName();
            return ResponseEntity.ok(walletService.getTransactionHistory(userId,
                    org.springframework.data.domain.PageRequest.of(0, 50)));
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body(errorBody("Failed to retrieve payment history", e.getMessage()));
        }
    }

    /**
     * Get payment status for a specific booking.
     * GET /api/payments/{id}/status
     */
    @GetMapping("/{id}/status")
    public ResponseEntity<?> getPaymentStatus(
            @PathVariable String id,
            Authentication authentication
    ) {
        try {
            Booking booking = bookingRepository.findById(id)
                    .orElseThrow(() -> new IllegalArgumentException("Booking not found"));

            // Verify ownership
            if (!authentication.getName().equals(booking.getUserId())) {
                return ResponseEntity.status(403).body(Map.of(
                        "error", "Access denied",
                        "message", "You do not own this booking"
                ));
            }

            return ResponseEntity.ok(Map.of(
                    "bookingId", booking.getId(),
                    "bookingReference", booking.getBookingReference(),
                    "paymentStatus", booking.getPaymentStatus(),
                    "amount", booking.getPrice(),
                    "currency", booking.getCurrency()
            ));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(errorBody("Invalid request", e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body(errorBody("Failed to retrieve payment status", e.getMessage()));
        }
    }
}

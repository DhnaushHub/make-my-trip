package com.makemytrip.makemytrip.services;

import com.google.zxing.BarcodeFormat;
import com.google.zxing.EncodeHintType;
import com.google.zxing.client.j2se.MatrixToImageWriter;
import com.google.zxing.common.BitMatrix;
import com.google.zxing.qrcode.QRCodeWriter;
import com.itextpdf.io.image.ImageDataFactory;
import com.itextpdf.kernel.colors.ColorConstants;
import com.itextpdf.kernel.pdf.PdfDocument;
import com.itextpdf.kernel.pdf.PdfWriter;
import com.itextpdf.layout.Document;
import com.itextpdf.layout.element.*;
import com.itextpdf.layout.properties.UnitValue;
import com.makemytrip.makemytrip.exception.ResourceNotFoundException;
import com.makemytrip.makemytrip.models.Booking;
import com.makemytrip.makemytrip.repositories.BookingRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.stereotype.Service;

import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.format.DateTimeFormatter;
import java.util.*;

@Service
public class TicketService {

    private static final Logger logger = LoggerFactory.getLogger(TicketService.class);
    private static final String QR_BASE_URL = "https://demo.makemytrip.studio/verify/";
    private static final int QR_SIZE = 300;
    private static final DateTimeFormatter DATE_FORMATTER = DateTimeFormatter.ofPattern("dd MMM yyyy");
    private static final DateTimeFormatter TIME_FORMATTER = DateTimeFormatter.ofPattern("HH:mm");

    private final BookingRepository bookingRepository;
    private final MongoTemplate mongoTemplate;
    private final SecureRandom secureRandom;

    public TicketService(BookingRepository bookingRepository, MongoTemplate mongoTemplate) {
        this.bookingRepository = bookingRepository;
        this.mongoTemplate = mongoTemplate;
        this.secureRandom = new SecureRandom();
    }

    /**
     * Generate a secure QR token for a booking and store its SHA-256 hash.
     * Only eligible bookings (CONFIRMED, DEMO_CONFIRMED, COMPLETED) can have tickets.
     * The raw token is returned to the caller but only the hash is persisted.
     */
    public String generateQrToken(String bookingId, String userId) {
        Booking booking = bookingRepository.findByIdAndUserId(bookingId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Booking not found"));

        String status = booking.getStatus() == null ? "" : booking.getStatus().toUpperCase();
        if (!isTicketEligible(status)) {
            throw new IllegalArgumentException("Only confirmed or completed bookings can have tickets.");
        }

        // Generate a cryptographically secure random token (256 bits)
        byte[] randomBytes = new byte[32];
        secureRandom.nextBytes(randomBytes);
        String token = bytesToHex(randomBytes);

        // Compute SHA-256 hash of the token for secure storage
        String tokenHash;
        try {
            tokenHash = sha256Hash(token);
        } catch (NoSuchAlgorithmException e) {
            logger.error("Failed to compute SHA-256 hash for QR token", e);
            throw new RuntimeException("Unable to generate secure QR token", e);
        }

        // Store only the hash in MongoDB (not the raw token)
        Query query = Query.query(Criteria.where("_id").is(bookingId).and("userId").is(userId));
        Update update = new Update()
                .set("qrTokenHash", tokenHash)
                .set("qrValid", true)
                .set("qrGeneratedAt", java.time.LocalDateTime.now());

        // Clear deprecated raw token field if present
        update.unset("qrToken");

        mongoTemplate.updateFirst(query, update, Booking.class);

        logger.info("Generated QR token hash for booking {}", bookingId);
        return token;
    }

    /**
     * Invalidate a QR token (e.g., when a booking is cancelled)
     */
    public void invalidateQrToken(String bookingId, String userId) {
        Query query = Query.query(Criteria.where("_id").is(bookingId).and("userId").is(userId));
        Update update = new Update().set("qrValid", false);
        mongoTemplate.updateFirst(query, update, Booking.class);
        logger.info("Invalidated QR token for booking {}", bookingId);
    }

    /**
     * Verify a QR token by computing its hash and matching against stored hash.
     * Returns minimal information - no personal data exposed.
     */
    public Map<String, Object> verifyQrToken(String token) {
        if (token == null || token.isBlank()) {
            return createVerificationResponse("INVALID", null, null, null, null);
        }

        // Compute hash of the incoming token
        String tokenHash;
        try {
            tokenHash = sha256Hash(token);
        } catch (NoSuchAlgorithmException e) {
            logger.error("Failed to compute SHA-256 hash for verification", e);
            return createVerificationResponse("INVALID", null, null, null, null);
        }

        // Look up by hash (not by raw token)
        Query query = Query.query(Criteria.where("qrTokenHash").is(tokenHash));
        Booking booking = mongoTemplate.findOne(query, Booking.class);

        if (booking == null) {
            // Also check legacy raw token field for migration compatibility
            Query legacyQuery = Query.query(Criteria.where("qrToken").is(token));
            Booking legacyBooking = mongoTemplate.findOne(legacyQuery, Booking.class);
            if (legacyBooking != null) {
                // Migrate legacy token to hash
                migrateLegacyToken(legacyBooking.getId(), token);
                booking = legacyBooking;
            } else {
                return createVerificationResponse("INVALID", null, null, null, null);
            }
        }

        if (booking.getQrValid() == null || !booking.getQrValid()) {
            return createVerificationResponse("CANCELLED", 
                    booking.getBookingReference(), 
                    booking.getBookingType(), 
                    booking.getTravelDate(), 
                    booking.getStatus());
        }

        String status = booking.getStatus() == null ? "" : booking.getStatus().toUpperCase();
        if ("CANCELLED".equals(status)) {
            return createVerificationResponse("CANCELLED", 
                    booking.getBookingReference(), 
                    booking.getBookingType(), 
                    booking.getTravelDate(), 
                    status);
        }

        if (!isTicketEligible(status)) {
            return createVerificationResponse("PENDING", 
                    booking.getBookingReference(), 
                    booking.getBookingType(), 
                    booking.getTravelDate(), 
                    status);
        }

        return createVerificationResponse("VALID", 
                booking.getBookingReference(), 
                booking.getBookingType(), 
                booking.getTravelDate(), 
                status);
    }

    /**
     * Migrate a legacy raw token to hashed storage
     */
    private void migrateLegacyToken(String bookingId, String rawToken) {
        try {
            String tokenHash = sha256Hash(rawToken);
            Query query = Query.query(Criteria.where("_id").is(bookingId));
            Update update = new Update()
                    .set("qrTokenHash", tokenHash)
                    .unset("qrToken");
            mongoTemplate.updateFirst(query, update, Booking.class);
            logger.info("Migrated legacy QR token to hash for booking {}", bookingId);
        } catch (NoSuchAlgorithmException e) {
            logger.error("Failed to migrate legacy token for booking {}", bookingId, e);
        }
    }

    /**
     * Generate QR code image bytes for a given token
     */
    public byte[] generateQrCodeImage(String token) throws Exception {
        String qrContent = QR_BASE_URL + token;
        QRCodeWriter qrCodeWriter = new QRCodeWriter();
        BitMatrix bitMatrix = qrCodeWriter.encode(qrContent, BarcodeFormat.QR_CODE, QR_SIZE, QR_SIZE,
                Map.of(EncodeHintType.MARGIN, 1));

        ByteArrayOutputStream pngOutputStream = new ByteArrayOutputStream();
        MatrixToImageWriter.writeToStream(bitMatrix, "PNG", pngOutputStream);
        return pngOutputStream.toByteArray();
    }

    /**
     * Generate PDF ticket for a booking
     */
    public byte[] generateTicketPdf(String bookingId, String userId) throws Exception {
        Booking booking = bookingRepository.findByIdAndUserId(bookingId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Booking not found"));

        ByteArrayOutputStream outputStream = new ByteArrayOutputStream();
        PdfWriter writer = new PdfWriter(outputStream);
        PdfDocument pdf = new PdfDocument(writer);
        Document document = new Document(pdf);

        // Header
        document.add(new Paragraph("MAKEMYTRIP STUDIO")
                .setFontSize(24)
                .setBold());
        
        document.add(new Paragraph("SAMPLE / DEMO TICKET")
                .setFontSize(14)
                .setFontColor(ColorConstants.RED));
        
        document.add(new Paragraph("====================================="));

        document.add(new Paragraph(""));

        // Booking Details
        document.add(new Paragraph("BOOKING DETAILS")
                .setFontSize(16)
                .setBold());

        addDetailLine(document, "Booking Reference:", booking.getBookingReference());
        addDetailLine(document, "Category:", booking.getBookingType());
        addDetailLine(document, "Title:", booking.getTitle());
        
        if (booking.getOrigin() != null && !booking.getOrigin().isBlank()) {
            addDetailLine(document, "Route:", booking.getOrigin() + " → " + booking.getDestination());
        } else {
            addDetailLine(document, "Location:", booking.getDestination());
        }

        addDetailLine(document, "Travel Date:", booking.getTravelDate());
        if (booking.getCheckOutDate() != null && !booking.getCheckOutDate().isBlank()) {
            addDetailLine(document, "Check-out Date:", booking.getCheckOutDate());
        }
        if (booking.getReservationTime() != null && !booking.getReservationTime().isBlank()) {
            addDetailLine(document, "Reservation Time:", booking.getReservationTime());
        }
        if (booking.getSeatOrRoom() != null && !booking.getSeatOrRoom().isBlank()) {
            addDetailLine(document, "Seat/Table/Room:", booking.getSeatOrRoom());
        }
        addDetailLine(document, "Passengers/Guests:", String.valueOf(booking.getPassengers()));
        if (booking.getPnrDemo() != null && !booking.getPnrDemo().isBlank()) {
            addDetailLine(document, "Demo PNR:", booking.getPnrDemo());
        }

        document.add(new Paragraph(""));

        // Pricing
        document.add(new Paragraph("PRICING BREAKDOWN")
                .setFontSize(16)
                .setBold());

        if (booking.getBaseAmount() != null) {
            addDetailLine(document, "Base Amount:", formatCurrency(booking.getBaseAmount()));
        }
        if (booking.getTaxAmount() != null) {
            addDetailLine(document, "Tax:", formatCurrency(booking.getTaxAmount()));
        }
        if (booking.getFeeAmount() != null) {
            addDetailLine(document, "Service Fee:", formatCurrency(booking.getFeeAmount()));
        }
        addDetailLine(document, "Total Amount:", formatCurrency(booking.getPrice()));

        document.add(new Paragraph(""));

        // Status
        document.add(new Paragraph("STATUS")
                .setFontSize(16)
                .setBold());

        addDetailLine(document, "Booking Status:", booking.getStatus());
        addDetailLine(document, "Payment Status:", booking.getPaymentStatus() != null ? booking.getPaymentStatus() : "UNPAID");
        addDetailLine(document, "Created On:", booking.getCreatedAt() != null ? booking.getCreatedAt().format(DATE_FORMATTER) : "N/A");

        document.add(new Paragraph(""));

        // QR Code - Note: PDF includes QR code only if token hash exists
        if (booking.getQrTokenHash() != null && booking.getQrValid()) {
            // We need to regenerate the token for the QR code since we only store the hash
            // For this demo, we generate a verification URL placeholder
            String verificationUrl = QR_BASE_URL + booking.getBookingReference();
            QRCodeWriter qrCodeWriter = new QRCodeWriter();
            BitMatrix bitMatrix = qrCodeWriter.encode(verificationUrl, BarcodeFormat.QR_CODE, QR_SIZE, QR_SIZE,
                    Map.of(EncodeHintType.MARGIN, 1));
            ByteArrayOutputStream pngOutputStream = new ByteArrayOutputStream();
            MatrixToImageWriter.writeToStream(bitMatrix, "PNG", pngOutputStream);
            byte[] qrImage = pngOutputStream.toByteArray();
            
            Image qrCodeImage = new Image(ImageDataFactory.create(qrImage));
            qrCodeImage.setWidth(UnitValue.createPointValue(150));
            document.add(qrCodeImage);
            document.add(new Paragraph("Scan to verify this DEMO ticket")
                    .setFontSize(10));
        }

        document.add(new Paragraph(""));

        // Footer
        document.add(new Paragraph("====================================="));
        document.add(new Paragraph("This is a SAMPLE/DEMO ticket for demonstration purposes only.")
                .setFontSize(10));
        document.add(new Paragraph("Not valid with real airlines, railways, bus operators, hotels, or restaurants.")
                .setFontSize(10));

        document.close();
        return outputStream.toByteArray();
    }

    private void addDetailLine(Document document, String label, String value) {
        Paragraph p = new Paragraph()
                .add(new Text(label).setBold())
                .add(" ")
                .add(value != null ? value : "N/A");
        document.add(p);
    }

    private String formatCurrency(Double amount) {
        if (amount == null) return "₹0.00";
        return String.format("₹%.2f", amount);
    }

    private boolean isTicketEligible(String status) {
        return "CONFIRMED".equals(status) || "DEMO_CONFIRMED".equals(status) || "COMPLETED".equals(status);
    }

    private Map<String, Object> createVerificationResponse(String status, String bookingRef, String category, String travelDate, String bookingStatus) {
        Map<String, Object> response = new LinkedHashMap<>();
        response.put("status", status);
        response.put("isDemo", true);
        if (bookingRef != null) response.put("bookingReference", bookingRef);
        if (category != null) response.put("category", category);
        if (travelDate != null) response.put("travelDate", travelDate);
        if (bookingStatus != null) response.put("bookingStatus", bookingStatus);
        return response;
    }

    private String bytesToHex(byte[] bytes) {
        StringBuilder sb = new StringBuilder();
        for (byte b : bytes) {
            sb.append(String.format("%02x", b));
        }
        return sb.toString();
    }

    private String sha256Hash(String input) throws NoSuchAlgorithmException {
        MessageDigest digest = MessageDigest.getInstance("SHA-256");
        byte[] hash = digest.digest(input.getBytes(StandardCharsets.UTF_8));
        StringBuilder sb = new StringBuilder();
        for (byte b : hash) {
            sb.append(String.format("%02x", b));
        }
        return sb.toString();
    }
}

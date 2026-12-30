package com.makemytrip.makemytrip.controllers;

import com.makemytrip.makemytrip.exception.ResourceNotFoundException;
import com.makemytrip.makemytrip.services.TicketService;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/tickets")
public class TicketController {

    private final TicketService ticketService;

    public TicketController(TicketService ticketService) {
        this.ticketService = ticketService;
    }

    /**
     * Verify a QR token publicly (for venue/operator verification)
     * Returns minimal information without exposing personal data
     */
    @GetMapping("/verify/{token}")
    public ResponseEntity<Map<String, Object>> verifyTicket(@PathVariable String token) {
        return ResponseEntity.ok(ticketService.verifyQrToken(token));
    }

    /**
     * Generate QR code for a booking (authenticated user only)
     */
    @PreAuthorize("isAuthenticated()")
    @PostMapping("/bookings/{id}/qr")
    public ResponseEntity<Map<String, Object>> generateQrCode(
            @PathVariable String id,
            Authentication authentication
    ) {
        String token = ticketService.generateQrToken(id, authentication.getName());
        return ResponseEntity.ok(Map.of(
                "token", token,
                "qrUrl", "https://demo.makemytrip.studio/verify/" + token
        ));
    }

    /**
     * Get QR code image for a booking (authenticated user only)
     */
    @PreAuthorize("isAuthenticated()")
    @GetMapping("/bookings/{id}/qr-image")
    public ResponseEntity<byte[]> getQrCodeImage(
            @PathVariable String id,
            Authentication authentication
    ) throws Exception {
        // Get the booking to retrieve the token
        // For simplicity, we generate a new token each time; in production, you'd check if one exists
        String token = ticketService.generateQrToken(id, authentication.getName());
        byte[] image = ticketService.generateQrCodeImage(token);

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.IMAGE_PNG);
        headers.setContentLength(image.length);
        return new ResponseEntity<>(image, headers, HttpStatus.OK);
    }

    /**
     * Download PDF ticket for a booking (authenticated user only)
     * Note: TicketService performs ownership validation internally
     */
    @PreAuthorize("isAuthenticated()")
    @GetMapping("/bookings/{id}/pdf")
    public ResponseEntity<byte[]> downloadTicketPdf(
            @PathVariable String id,
            Authentication authentication
    ) throws Exception {
        byte[] pdf = ticketService.generateTicketPdf(id, authentication.getName());

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_PDF);
        headers.setContentDispositionFormData("attachment", "ticket_" + id + ".pdf");
        headers.setContentLength(pdf.length);
        return new ResponseEntity<>(pdf, headers, HttpStatus.OK);
    }
}

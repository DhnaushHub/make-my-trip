package com.makemytrip.makemytrip.controllers;

import com.makemytrip.makemytrip.models.RefundRecord;
import com.makemytrip.makemytrip.repositories.RefundRecordRepository;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/refunds")
@PreAuthorize("isAuthenticated()")
public class RefundController {

    private final RefundRecordRepository refundRecordRepository;

    public RefundController(RefundRecordRepository refundRecordRepository) {
        this.refundRecordRepository = refundRecordRepository;
    }

    /**
     * Get all refunds for the authenticated user
     */
    @GetMapping
    public ResponseEntity<List<RefundRecord>> getUserRefunds(
            Authentication authentication,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "50") int size
    ) {
        List<RefundRecord> refunds = refundRecordRepository.findByUserIdOrderByCreatedAtDesc(
                authentication.getName()
        );
        return ResponseEntity.ok(refunds);
    }

    /**
     * Get a specific refund by ID
     */
    @GetMapping("/{id}")
    public ResponseEntity<RefundRecord> getRefundById(@PathVariable String id, Authentication authentication) {
        return refundRecordRepository.findById(id)
                .filter(refund -> refund.getUserId().equals(authentication.getName()))
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    /**
     * Get refund for a specific booking
     */
    @GetMapping("/booking/{bookingId}")
    public ResponseEntity<RefundRecord> getRefundByBookingId(@PathVariable String bookingId, Authentication authentication) {
        return refundRecordRepository.findByBookingIdAndUserId(bookingId, authentication.getName())
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    /**
     * Get refund status with timeline and expected completion details
     */
    @GetMapping("/{id}/status-tracker")
    public ResponseEntity<Map<String, Object>> getRefundStatusTracker(
            @PathVariable String id,
            Authentication authentication
    ) {
        Optional<RefundRecord> refundOpt = refundRecordRepository.findById(id);
        if (refundOpt.isEmpty()) {
            return ResponseEntity.notFound().build();
        }

        RefundRecord refund = refundOpt.get();
        if (!refund.getUserId().equals(authentication.getName())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("refundId", refund.getId());
        response.put("bookingId", refund.getBookingId());
        response.put("bookingReference", refund.getBookingReference());
        response.put("refundAmount", refund.getRefundAmount());
        response.put("currency", refund.getCurrency());
        response.put("currentStatus", refund.getRefundStatus());
        response.put("statusDescription", getStatusDescription(refund.getRefundStatus()));
        response.put("requestedAt", refund.getCreatedAt());
        response.put("processedAt", refund.getProcessedAt());
        response.put("expectedCompletionDate", refund.getExpectedCompletionDate());
        response.put("processingDays", refund.getProcessingDays());
        response.put("policyApplied", refund.getPolicyApplied());
        response.put("transactionId", refund.getTransactionId());
        response.put("failureReason", refund.getFailureReason());

        // Calculate progress percentage
        if (refund.getExpectedCompletionDate() != null && refund.getCreatedAt() != null) {
            long totalHours = java.time.temporal.ChronoUnit.HOURS.between(
                    refund.getCreatedAt(), refund.getExpectedCompletionDate());
            long elapsedHours = java.time.temporal.ChronoUnit.HOURS.between(
                    refund.getCreatedAt(), LocalDateTime.now());
            int progress = totalHours > 0 ? (int) Math.min(100, (elapsedHours * 100 / totalHours)) : 0;
            response.put("progressPercentage", progress);
        }

        // Timeline milestones
        List<Map<String, Object>> timeline = new ArrayList<>();
        timeline.add(Map.of(
                "stage", "INITIATED",
                "status", "completed",
                "timestamp", refund.getCreatedAt(),
                "description", "Refund request initiated"
        ));

        if ("PROCESSING".equalsIgnoreCase(refund.getRefundStatus()) ||
                "COMPLETED".equalsIgnoreCase(refund.getRefundStatus()) ||
                "FAILED".equalsIgnoreCase(refund.getRefundStatus())) {
            timeline.add(Map.of(
                    "stage", "PROCESSING",
                    "status", "completed",
                    "timestamp", refund.getProcessedAt() != null ? refund.getProcessedAt() : refund.getExpectedCompletionDate(),
                    "description", "Refund under processing by payment gateway"
            ));
        } else {
            timeline.add(Map.of(
                    "stage", "PROCESSING",
                    "status", "pending",
                    "timestamp", refund.getExpectedCompletionDate(),
                    "description", "Refund will be processed by payment gateway"
            ));
        }

        if ("COMPLETED".equalsIgnoreCase(refund.getRefundStatus())) {
            timeline.add(Map.of(
                    "stage", "COMPLETED",
                    "status", "completed",
                    "timestamp", refund.getProcessedAt(),
                    "description", "Refund successfully credited to your account"
            ));
        } else if ("FAILED".equalsIgnoreCase(refund.getRefundStatus())) {
            timeline.add(Map.of(
                    "stage", "FAILED",
                    "status", "failed",
                    "timestamp", refund.getProcessedAt(),
                    "description", "Refund processing failed: " + (refund.getFailureReason() != null ? refund.getFailureReason() : "Unknown error")
            ));
        }

        response.put("timeline", timeline);

        return ResponseEntity.ok(response);
    }

    /**
     * Admin endpoint: Update refund status
     */
    @PutMapping("/{id}/status")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<RefundRecord> updateRefundStatus(
            @PathVariable String id,
            @RequestBody Map<String, String> request,
            Authentication authentication
    ) {
        Optional<RefundRecord> refundOpt = refundRecordRepository.findById(id);
        if (refundOpt.isEmpty()) {
            return ResponseEntity.notFound().build();
        }

        RefundRecord refund = refundOpt.get();
        String newStatus = request.get("status");
        String transactionId = request.get("transactionId");
        String failureReason = request.get("failureReason");

        // Validate status transition
        if (!isValidStatusTransition(refund.getRefundStatus(), newStatus)) {
            return ResponseEntity.badRequest().build();
        }

        refund.setRefundStatus(newStatus);
        refund.setProcessedAt(LocalDateTime.now());
        
        if (transactionId != null && !transactionId.isBlank()) {
            refund.setTransactionId(transactionId);
        }
        
        if (failureReason != null && !failureReason.isBlank()) {
            refund.setFailureReason(failureReason);
        }

        RefundRecord updated = refundRecordRepository.save(refund);
        return ResponseEntity.ok(updated);
    }

    /**
     * Admin endpoint: Get all refunds (paginated)
     */
    @GetMapping("/admin/all")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<RefundRecord>> getAllRefunds(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "100") int size
    ) {
        List<RefundRecord> refunds = refundRecordRepository.findAll(
                PageRequest.of(page, Math.min(size, 100))
        ).getContent();
        return ResponseEntity.ok(refunds);
    }

    /**
     * Admin endpoint: Get refunds by status
     */
    @GetMapping("/admin/status/{status}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<RefundRecord>> getRefundsByStatus(@PathVariable String status) {
        List<RefundRecord> refunds = refundRecordRepository.findByRefundStatusOrderByCreatedAtDesc(status);
        return ResponseEntity.ok(refunds);
    }

    private boolean isValidStatusTransition(String currentStatus, String newStatus) {
        if (currentStatus == null) return false;
        
        // Define valid transitions
        return switch (currentStatus.toUpperCase()) {
            case "NOT_APPLICABLE" -> false; // Cannot transition from NOT_APPLICABLE
            case "REFUND_INITIATED" -> "PROCESSING".equalsIgnoreCase(newStatus) 
                    || "FAILED".equalsIgnoreCase(newStatus)
                    || "COMPLETED".equalsIgnoreCase(newStatus);
            case "PROCESSING" -> "COMPLETED".equalsIgnoreCase(newStatus) 
                    || "FAILED".equalsIgnoreCase(newStatus);
            case "COMPLETED" -> false; // Cannot transition from COMPLETED
            case "FAILED" -> false; // Cannot transition from FAILED
            default -> false;
        };
    }

    private String getStatusDescription(String status) {
        if (status == null) return "Unknown status";
        return switch (status.toUpperCase()) {
            case "NOT_APPLICABLE" -> "No refund applicable for this booking";
            case "REFUND_INITIATED" -> "Refund request initiated and awaiting processing";
            case "PROCESSING" -> "Refund is being processed by the payment gateway";
            case "COMPLETED" -> "Refund has been successfully processed and credited";
            case "FAILED" -> "Refund processing failed. Please contact support";
            default -> "Unknown status";
        };
    }
}

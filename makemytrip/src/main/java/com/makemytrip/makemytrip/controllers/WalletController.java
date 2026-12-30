package com.makemytrip.makemytrip.controllers;

import com.makemytrip.makemytrip.models.WalletTransaction;
import com.makemytrip.makemytrip.services.WalletService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.LinkedHashMap;
import java.util.Map;

/**
 * REST Controller for customer wallet operations.
 * All endpoints require authentication.
 * User identity is derived from the security context, not from request parameters.
 */
@RestController
@RequestMapping("/api/wallet")
public class WalletController {

    private static Map<String, Object> errorBody(String error, String message) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("error", error);
        body.put("message", message != null && !message.isBlank() ? message : error);
        return body;
    }

    @Autowired
    private WalletService walletService;

    /**
     * Get wallet summary for the authenticated user.
     * GET /api/wallet/me
     * Automatically creates wallet if it doesn't exist.
     */
    @GetMapping("/me")
    public ResponseEntity<?> getWalletSummary(Authentication authentication) {
        try {
            String userId = authentication.getName();
            // Use getOrCreateWallet to auto-create wallet if it doesn't exist
            walletService.getOrCreateWallet(userId);
            Map<String, Object> summary = walletService.getWalletSummary(userId);
            return ResponseEntity.ok(summary);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(errorBody("Wallet operation failed", e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body(errorBody("Failed to retrieve wallet", e.getMessage()));
        }
    }

    /**
     * Get transaction history for the authenticated user.
     * GET /api/wallet/me/transactions?page=0&size=20
     */
    @GetMapping("/me/transactions")
    public ResponseEntity<?> getTransactionHistory(
            Authentication authentication,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        try {
            String userId = authentication.getName();
            Pageable pageable = PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt"));
            Page<WalletTransaction> transactions = walletService.getTransactionHistory(userId, pageable);
            return ResponseEntity.ok(transactions);
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body(errorBody("Failed to retrieve transactions", e.getMessage()));
        }
    }

    /**
     * Check bonus eligibility for the authenticated user.
     * GET /api/wallet/me/rewards
     */
    @GetMapping("/me/rewards")
    public ResponseEntity<?> checkBonusEligibility(Authentication authentication) {
        try {
            String userId = authentication.getName();
            Map<String, Object> eligibility = walletService.checkBonusEligibility(userId);
            return ResponseEntity.ok(eligibility);
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body(errorBody("Failed to check bonus eligibility", e.getMessage()));
        }
    }

    /**
     * Claim welcome bonus (first reward).
     * POST /api/wallet/me/claim-bonus?type=WELCOME_FIRST
     */
    @PostMapping("/me/claim-bonus")
    public ResponseEntity<?> claimBonus(
            Authentication authentication,
            @RequestParam String type
    ) {
        try {
            String userId = authentication.getName();

            WalletTransaction transaction;
            if ("WELCOME_FIRST".equals(type)) {
                transaction = walletService.claimWelcomeBonus(userId);
            } else if ("WELCOME_SEVEN_DAY".equals(type)) {
                transaction = walletService.claimSevenDayBonus(userId);
            } else {
                return ResponseEntity.badRequest().body(Map.of(
                        "error", "Invalid bonus type",
                        "message", "Bonus type must be WELCOME_FIRST or WELCOME_SEVEN_DAY"
                ));
            }

            return ResponseEntity.ok(Map.of(
                    "success", true,
                    "message", "Bonus claimed successfully",
                    "transaction", transaction,
                    "newBalance", walletService.getWalletSummary(userId)
            ));
        } catch (IllegalStateException e) {
            return ResponseEntity.badRequest().body(errorBody("Cannot claim bonus", e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body(errorBody("Failed to claim bonus", e.getMessage()));
        }
    }

    /**
     * Get refund history for the authenticated user.
     * GET /api/wallet/me/refunds?page=0&size=20
     */
    @GetMapping("/me/refunds")
    public ResponseEntity<?> getRefundHistory(
            Authentication authentication,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        try {
            String userId = authentication.getName();
            Pageable pageable = PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt"));
            Page<WalletTransaction> transactions = walletService.getTransactionHistory(userId, pageable);

            // Filter for refund transactions only
            Page<WalletTransaction> refunds = transactions.map(tx ->
                    "CANCELLATION_REFUND".equals(tx.getTransactionType()) ? tx : null
            );

            return ResponseEntity.ok(refunds);
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body(errorBody("Failed to retrieve refund history", e.getMessage()));
        }
    }
}

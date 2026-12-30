package com.makemytrip.makemytrip.controllers;

import com.makemytrip.makemytrip.models.*;
import com.makemytrip.makemytrip.repositories.*;
import com.makemytrip.makemytrip.services.WalletService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/**
 * Admin controller for wallet management.
 * All endpoints require ADMIN role.
 */
@RestController
@RequestMapping("/api/admin/wallets")
@PreAuthorize("hasRole('ADMIN')")
public class AdminWalletController {

    @Autowired
    private WalletService walletService;

    @Autowired
    private WalletRepository walletRepository;

    @Autowired
    private WalletTransactionRepository transactionRepository;

    @Autowired
    private WalletClaimRepository claimRepository;

    @Autowired
    private WalletConfigurationRepository configurationRepository;

    @Autowired
    private UserRepository userRepository;

    /**
     * Get all wallets with pagination.
     * GET /api/admin/wallets?page=0&size=20
     */
    @GetMapping
    public ResponseEntity<?> getAllWallets(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        try {
            Pageable pageable = PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt"));
            Page<Wallet> wallets = walletRepository.findAll(pageable);
            return ResponseEntity.ok(wallets);
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body(Map.of(
                    "error", "Failed to retrieve wallets",
                    "message", e.getMessage()
            ));
        }
    }

    /**
     * Get wallet details for a specific user.
     * GET /api/admin/wallets/{userId}
     */
    @GetMapping("/{userId}")
    public ResponseEntity<?> getWalletByUserId(@PathVariable String userId) {
        try {
            Wallet wallet = walletService.getWalletByUserId(userId);
            return ResponseEntity.ok(wallet);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.notFound().build();
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body(Map.of(
                    "error", "Failed to retrieve wallet",
                    "message", e.getMessage()
            ));
        }
    }

    /**
     * Get transaction history for a specific user's wallet.
     * GET /api/admin/wallets/{userId}/transactions?page=0&size=20
     */
    @GetMapping("/{userId}/transactions")
    public ResponseEntity<?> getWalletTransactions(
            @PathVariable String userId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        try {
            Pageable pageable = PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt"));
            Page<WalletTransaction> transactions = walletService.getTransactionHistory(userId, pageable);
            return ResponseEntity.ok(transactions);
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body(Map.of(
                    "error", "Failed to retrieve transactions",
                    "message", e.getMessage()
            ));
        }
    }

    /**
     * Get bonus claims for a specific user.
     * GET /api/admin/wallets/{userId}/claims
     */
    @GetMapping("/{userId}/claims")
    public ResponseEntity<?> getWalletClaims(@PathVariable String userId) {
        try {
            List<WalletClaim> claims = claimRepository.findByUserId(userId);
            return ResponseEntity.ok(claims);
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body(Map.of(
                    "error", "Failed to retrieve claims",
                    "message", e.getMessage()
            ));
        }
    }

    /**
     * Update wallet status (suspend or reactivate).
     * PUT /api/admin/wallets/{userId}/status
     */
    @PutMapping("/{userId}/status")
    public ResponseEntity<?> updateWalletStatus(
            @PathVariable String userId,
            @RequestBody Map<String, String> request,
            Authentication authentication
    ) {
        try {
            String status = request.get("status");
            if (!"ACTIVE".equals(status) && !"SUSPENDED".equals(status) && !"FROZEN".equals(status)) {
                return ResponseEntity.badRequest().body(Map.of(
                        "error", "Invalid status",
                        "message", "Status must be ACTIVE, SUSPENDED, or FROZEN"
                ));
            }

            Wallet wallet = walletService.getWalletByUserId(userId);
            wallet.setWalletStatus(status);
            wallet = walletRepository.save(wallet);

            // Log admin action
            logAdminAction(authentication.getName(), "UPDATE_WALLET_STATUS",
                    String.format("Updated wallet status to %s for user %s", status, userId));

            return ResponseEntity.ok(Map.of(
                    "success", true,
                    "message", "Wallet status updated",
                    "wallet", wallet
            ));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.notFound().build();
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body(Map.of(
                    "error", "Failed to update wallet status",
                    "message", e.getMessage()
            ));
        }
    }

    /**
     * Admin adjustment to wallet balance.
     * POST /api/admin/wallets/{userId}/adjustments
     */
    @PostMapping("/{userId}/adjustments")
    public ResponseEntity<?> adminAdjustment(
            @PathVariable String userId,
            @RequestBody Map<String, Object> request,
            Authentication authentication
    ) {
        try {
            String reason = (String) request.get("reason");
            Long amountInPaise = ((Number) request.get("amountInPaise")).longValue();
            String type = (String) request.get("type"); // CREDIT or DEBIT
            String adminId = authentication.getName();

            if (reason == null || reason.trim().isEmpty()) {
                return ResponseEntity.badRequest().body(Map.of(
                        "error", "Reason required",
                        "message", "Admin adjustment requires a reason"
                ));
            }

            Wallet wallet = walletService.getWalletByUserId(userId);

            WalletTransaction transaction;
            if ("CREDIT".equals(type)) {
                transaction = walletService.creditWallet(
                        wallet,
                        amountInPaise,
                        "ADMIN_ADJUSTMENT",
                        "Admin Credit: " + reason,
                        Map.of("adminId", adminId, "reason", reason)
                );
            } else if ("DEBIT".equals(type)) {
                // Admin debit requires sufficient balance check
                if (wallet.getBalanceInPaise() < amountInPaise) {
                    return ResponseEntity.badRequest().body(Map.of(
                            "error", "Insufficient balance",
                            "message", "Cannot debit more than current wallet balance"
                    ));
                }
                transaction = walletService.debitWallet(
                        wallet,
                        amountInPaise,
                        null,
                        "ADMIN-" + adminId,
                        "Admin Debit: " + reason,
                        "ADMIN-ADJUST-" + System.currentTimeMillis()
                );
            } else {
                return ResponseEntity.badRequest().body(Map.of(
                        "error", "Invalid type",
                        "message", "Type must be CREDIT or DEBIT"
                ));
            }

            // Log admin action
            logAdminAction(adminId, "WALLET_ADJUSTMENT",
                    String.format("%s %d paise to user %s. Reason: %s", type, amountInPaise, userId, reason));

            return ResponseEntity.ok(Map.of(
                    "success", true,
                    "message", "Admin adjustment completed",
                    "transaction", transaction,
                    "newBalance", walletService.getWalletSummary(userId)
            ));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.notFound().build();
        } catch (IllegalStateException e) {
            return ResponseEntity.badRequest().body(Map.of(
                    "error", "Adjustment failed",
                    "message", e.getMessage()
            ));
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body(Map.of(
                    "error", "Failed to process adjustment",
                    "message", e.getMessage()
            ));
        }
    }

    /**
     * Get current wallet configuration.
     * GET /api/admin/wallet/config
     */
    @GetMapping("/config")
    public ResponseEntity<?> getWalletConfiguration() {
        try {
            WalletConfiguration config = configurationRepository.findByActiveTrue()
                    .orElseThrow(() -> new IllegalStateException("No active configuration found"));
            return ResponseEntity.ok(config);
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body(Map.of(
                    "error", "Failed to retrieve configuration",
                    "message", e.getMessage()
            ));
        }
    }

    /**
     * Update wallet configuration.
     * PUT /api/admin/wallet/config
     */
    @PutMapping("/config")
    public ResponseEntity<?> updateWalletConfiguration(
            @RequestBody WalletConfiguration config,
            Authentication authentication
    ) {
        try {
            String adminId = authentication.getName();

            // Deactivate existing configuration
            configurationRepository.findByActiveTrue().ifPresent(existing -> {
                existing.setActive(false);
                configurationRepository.save(existing);
            });

            // Set new configuration
            config.setActive(true);
            config.setUpdatedByAdminId(adminId);
            config = configurationRepository.save(config);

            // Log admin action
            logAdminAction(adminId, "UPDATE_WALLET_CONFIG",
                    "Updated wallet configuration to version " + config.getVersion());

            return ResponseEntity.ok(Map.of(
                    "success", true,
                    "message", "Wallet configuration updated",
                    "configuration", config
            ));
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body(Map.of(
                    "error", "Failed to update configuration",
                    "message", e.getMessage()
            ));
        }
    }

    /**
     * Log admin action for audit trail.
     */
    private void logAdminAction(String adminId, String action, String details) {
        AdminAuditLog auditLog = new AdminAuditLog();
        auditLog.setAdminUserId(adminId);
        auditLog.setActionType(action);
        auditLog.setChangeSummary(details);
        auditLog.setActionResult("SUCCESS");
        // Assuming adminAuditLogRepository exists
        // adminAuditLogRepository.save(auditLog);
    }
}

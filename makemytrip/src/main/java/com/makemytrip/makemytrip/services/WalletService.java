package com.makemytrip.makemytrip.services;

import com.makemytrip.makemytrip.models.*;
import com.makemytrip.makemytrip.repositories.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.*;
import java.util.concurrent.ThreadLocalRandom;

/**
 * Service for managing demo wallet operations.
 * All amounts are in paise (1 INR = 100 paise).
 * ₹1,00,000 = 10,000,000 paise
 */
@Service
public class WalletService {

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

    @Autowired
    private NotificationRepository notificationRepository;

    /**
     * Get or create wallet for a user.
     */
    public Wallet getOrCreateWallet(String userId) {
        Optional<Wallet> existingWallet = walletRepository.findByUserId(userId);
        if (existingWallet.isPresent()) {
            return existingWallet.get();
        }

        // Check if auto-creation is enabled
        Optional<WalletConfiguration> configOpt = configurationRepository.findByActiveTrue();
        if (configOpt.isPresent() && !configOpt.get().getAutoCreateWallet()) {
            throw new IllegalStateException("Wallet auto-creation is disabled");
        }

        // Create new wallet
        Wallet wallet = new Wallet(userId);
        wallet = walletRepository.save(wallet);
        return wallet;
    }

    /**
     * Get wallet by user ID.
     * Throws exception if wallet doesn't exist.
     */
    public Wallet getWalletByUserId(String userId) {
        return walletRepository.findByUserId(userId)
                .orElseThrow(() -> new IllegalArgumentException("Wallet not found for user"));
    }

    /**
     * Check bonus eligibility for a user.
     */
    public Map<String, Object> checkBonusEligibility(String userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));

        WalletConfiguration config = configurationRepository.findByActiveTrue()
                .orElseThrow(() -> new IllegalStateException("Wallet configuration not found"));

        Map<String, Object> eligibility = new HashMap<>();

        // Check first bonus eligibility
        Optional<WalletClaim> firstClaim = claimRepository.findByUserIdAndRewardType(userId, "WELCOME_FIRST");
        long firstAmount = config.getWelcomeFirstBonusInPaise() != null ? config.getWelcomeFirstBonusInPaise() : 0L;
        Map<String, Object> firstBonus = new LinkedHashMap<>();
        firstBonus.put("eligible", firstClaim.isEmpty());
        firstBonus.put("amountInPaise", firstAmount);
        firstBonus.put("amountInRupees", paiseToRupees(firstAmount));
        firstBonus.put("status", firstClaim.map(WalletClaim::getClaimStatus).orElse("NOT_CLAIMED"));
        eligibility.put("firstBonus", firstBonus);

        // Check seven-day bonus eligibility
        Optional<WalletClaim> sevenDayClaim = claimRepository.findByUserIdAndRewardType(userId, "WELCOME_SEVEN_DAY");
        long sevenDayAmount = config.getWelcomeSevenDayBonusInPaise() != null ? config.getWelcomeSevenDayBonusInPaise() : 0L;
        boolean useCalendarDays = Boolean.TRUE.equals(config.getUseCalendarDays());
        int eligibilityDays = config.getSevenDayEligibilityDays() != null ? config.getSevenDayEligibilityDays() : 7;
        boolean sevenDayEligible = false;
        Instant eligibilityDate = null;

        if (sevenDayClaim.isEmpty() && user.getCreatedAt() != null) {
            Instant createdAt = user.getCreatedAt();
            if (useCalendarDays) {
                // Calendar days: count full days
                eligibilityDate = createdAt.plus(eligibilityDays, ChronoUnit.DAYS);
            } else {
                // Rolling hours: 168 hours = 7 days
                eligibilityDate = createdAt.plus(eligibilityDays * 24L, ChronoUnit.HOURS);
            }
            sevenDayEligible = Instant.now().isAfter(eligibilityDate) || Instant.now().equals(eligibilityDate);
        }

        // Use LinkedHashMap instead of Map.of so nullable eligibilityDate never throws NullPointerException.
        Map<String, Object> sevenDayBonus = new LinkedHashMap<>();
        sevenDayBonus.put("eligible", sevenDayEligible && sevenDayClaim.isEmpty());
        sevenDayBonus.put("amountInPaise", sevenDayAmount);
        sevenDayBonus.put("amountInRupees", paiseToRupees(sevenDayAmount));
        sevenDayBonus.put("status", sevenDayClaim.map(WalletClaim::getClaimStatus).orElse("NOT_CLAIMED"));
        sevenDayBonus.put("eligibilityDate", eligibilityDate);
        sevenDayBonus.put("useCalendarDays", useCalendarDays);
        eligibility.put("sevenDayBonus", sevenDayBonus);

        // Calculate total claimed
        long totalClaimed = claimRepository.findByUserId(userId).stream()
                .filter(claim -> "CLAIMED".equals(claim.getClaimStatus()))
                .mapToLong(WalletClaim::getAmountInPaise)
                .sum();

        eligibility.put("totalClaimedInPaise", totalClaimed);
        eligibility.put("totalClaimedInRupees", paiseToRupees(totalClaimed));
        eligibility.put("maxWelcomeBonusInPaise", config.getMaxWelcomeBonusInPaise());
        eligibility.put("maxWelcomeBonusInRupees", paiseToRupees(config.getMaxWelcomeBonusInPaise()));
        eligibility.put("canClaimMore", totalClaimed < config.getMaxWelcomeBonusInPaise());

        return eligibility;
    }

    /**
     * Claim welcome bonus (first reward).
     */
    @Transactional
    public WalletTransaction claimWelcomeBonus(String userId) {
        return claimBonus(userId, "WELCOME_FIRST", "Welcome Bonus");
    }

    /**
     * Claim seven-day milestone bonus.
     */
    @Transactional
    public WalletTransaction claimSevenDayBonus(String userId) {
        return claimBonus(userId, "WELCOME_SEVEN_DAY", "Seven-Day Milestone Bonus");
    }

    /**
     * Generic bonus claim method.
     */
    private WalletTransaction claimBonus(String userId, String rewardType, String description) {
        // Validate user exists
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));

        // Get or create wallet
        Wallet wallet = getOrCreateWallet(userId);

        // Check if already claimed
        Optional<WalletClaim> existingClaim = claimRepository.findByUserIdAndRewardType(userId, rewardType);
        if (existingClaim.isPresent() && existingClaim.get().isClaimed()) {
            throw new IllegalStateException("This bonus has already been claimed");
        }

        // Get configuration
        WalletConfiguration config = configurationRepository.findByActiveTrue()
                .orElseThrow(() -> new IllegalStateException("Wallet configuration not found"));

        // Determine bonus amount
        long bonusAmount;
        if ("WELCOME_FIRST".equals(rewardType)) {
            bonusAmount = config.getWelcomeFirstBonusInPaise();
        } else if ("WELCOME_SEVEN_DAY".equals(rewardType)) {
            bonusAmount = config.getWelcomeSevenDayBonusInPaise();

            // Check seven-day eligibility
            if (user.getCreatedAt() == null) {
                throw new IllegalStateException("Account creation date not available");
            }

            Instant eligibilityDate;
            if (config.getUseCalendarDays()) {
                eligibilityDate = user.getCreatedAt().plus(config.getSevenDayEligibilityDays(), ChronoUnit.DAYS);
            } else {
                eligibilityDate = user.getCreatedAt().plus(config.getSevenDayEligibilityDays() * 24L, ChronoUnit.HOURS);
            }

            if (Instant.now().isBefore(eligibilityDate)) {
                throw new IllegalStateException("Seven-day bonus is not yet eligible");
            }
        } else {
            throw new IllegalArgumentException("Unknown reward type: " + rewardType);
        }

        // Check total bonus cap
        long totalClaimed = claimRepository.findByUserId(userId).stream()
                .filter(claim -> "CLAIMED".equals(claim.getClaimStatus()))
                .mapToLong(WalletClaim::getAmountInPaise)
                .sum();

        if (totalClaimed + bonusAmount > config.getMaxWelcomeBonusInPaise()) {
            throw new IllegalStateException("Total bonus would exceed maximum welcome bonus");
        }

        // Create or update claim record
        WalletClaim claim = existingClaim.orElse(new WalletClaim(userId, rewardType, bonusAmount));
        claim.setWalletId(wallet.getId());
        claim.setClaimStatus("CLAIMED");
        claim.setEligibilityTimestamp(Instant.now());
        claim = claimRepository.save(claim);

        // Credit wallet
        WalletTransaction transaction = creditWallet(
                wallet,
                bonusAmount,
                rewardType,
                description + " – Demo Rupees",
                Map.of("claimId", claim.getId(), "rewardType", rewardType)
        );

        // Update claim with transaction reference
        claim.setTransactionId(transaction.getId());
        claim.setTransactionReference(transaction.getTransactionReference());
        claimRepository.save(claim);

        // Create notification
        createNotification(
                userId,
                "Demo Bonus Claimed!",
                String.format("Congratulations! ₹%,.2f Demo Rupees have been credited to your account.", paiseToRupees(bonusAmount))
        );

        return transaction;
    }

    /**
     * Credit wallet with bonus amount.
     * Uses optimistic locking for concurrency control.
     */
    @Transactional
    public WalletTransaction creditWallet(Wallet wallet, long amountInPaise, String transactionType,
                                         String description, Map<String, Object> metadata) {
        if (amountInPaise <= 0) {
            throw new IllegalArgumentException("Credit amount must be positive");
        }

        if (!wallet.isActive()) {
            throw new IllegalStateException("Wallet is not active");
        }

        // Check max balance cap
        Optional<WalletConfiguration> configOpt = configurationRepository.findByActiveTrue();
        if (configOpt.isPresent()) {
            Long maxCap = configOpt.get().getMaximumBalanceCap();
            if (maxCap != null && wallet.getBalanceInPaise() + amountInPaise > maxCap) {
                throw new IllegalStateException("Would exceed maximum wallet balance");
            }
        }

        // Record balance before
        long balanceBefore = wallet.getBalanceInPaise();

        // Update wallet (optimistic locking will handle concurrent updates)
        wallet.setBalanceInPaise(balanceBefore + amountInPaise);
        wallet.setTotalCreditedInPaise(wallet.getTotalCreditedInPaise() + amountInPaise);
        wallet = walletRepository.save(wallet);

        // Create transaction record
        WalletTransaction transaction = new WalletTransaction();
        transaction.setTransactionReference(generateTransactionReference());
        transaction.setUserId(wallet.getUserId());
        transaction.setWalletId(wallet.getId());
        transaction.setTransactionType(transactionType);
        transaction.setAmountInPaise(amountInPaise);
        transaction.setBalanceBeforeInPaise(balanceBefore);
        transaction.setBalanceAfterInPaise(wallet.getBalanceInPaise());
        transaction.setTransactionStatus("COMPLETED");
        transaction.setDescription(description);
        transaction.setMetadata(metadata);
        transaction = transactionRepository.save(transaction);

        return transaction;
    }

    /**
     * Debit wallet for booking payment.
     * Uses optimistic locking for concurrency control.
     */
    @Transactional
    public WalletTransaction debitWallet(Wallet wallet, long amountInPaise, String bookingId,
                                         String bookingReference, String description, String idempotencyKey) {
        if (amountInPaise <= 0) {
            throw new IllegalArgumentException("Debit amount must be positive");
        }

        if (!wallet.isActive()) {
            throw new IllegalStateException("Wallet is not active");
        }

        // Check sufficient balance
        if (wallet.getBalanceInPaise() < amountInPaise) {
            throw new IllegalStateException("Insufficient wallet balance");
        }

        // Check idempotency
        if (idempotencyKey != null) {
            Optional<WalletTransaction> existing = transactionRepository.findByIdempotencyKey(idempotencyKey);
            if (existing.isPresent()) {
                WalletTransaction existingTx = existing.get();
                if (existingTx.isCompleted()) {
                    return existingTx; // Return existing transaction
                }
                throw new IllegalStateException("Transaction with this idempotency key already exists but is not completed");
            }
        }

        // Record balance before
        long balanceBefore = wallet.getBalanceInPaise();

        // Update wallet (optimistic locking will handle concurrent updates)
        wallet.setBalanceInPaise(balanceBefore - amountInPaise);
        wallet.setTotalDebitedInPaise(wallet.getTotalDebitedInPaise() + amountInPaise);
        wallet = walletRepository.save(wallet);

        // Create transaction record
        WalletTransaction transaction = new WalletTransaction();
        transaction.setTransactionReference(generateTransactionReference());
        transaction.setUserId(wallet.getUserId());
        transaction.setWalletId(wallet.getId());
        transaction.setBookingId(bookingId);
        transaction.setBookingReference(bookingReference);
        transaction.setTransactionType("BOOKING_DEBIT");
        transaction.setAmountInPaise(-amountInPaise); // Negative for debit
        transaction.setBalanceBeforeInPaise(balanceBefore);
        transaction.setBalanceAfterInPaise(wallet.getBalanceInPaise());
        transaction.setTransactionStatus("COMPLETED");
        transaction.setDescription(description);
        transaction.setIdempotencyKey(idempotencyKey);
        transaction.setMetadata(Map.of("bookingId", bookingId, "bookingReference", bookingReference));
        transaction = transactionRepository.save(transaction);

        return transaction;
    }

    /**
     * Refund wallet after cancellation.
     */
    @Transactional
    public WalletTransaction refundWallet(Wallet wallet, long refundAmountInPaise, String bookingId,
                                          String bookingReference, String description, Map<String, Object> metadata) {
        if (refundAmountInPaise <= 0) {
            throw new IllegalArgumentException("Refund amount must be positive");
        }

        if (!wallet.isActive()) {
            throw new IllegalStateException("Wallet is not active");
        }

        // Record balance before
        long balanceBefore = wallet.getBalanceInPaise();

        // Update wallet
        wallet.setBalanceInPaise(balanceBefore + refundAmountInPaise);
        wallet.setTotalCreditedInPaise(wallet.getTotalCreditedInPaise() + refundAmountInPaise);
        wallet.setTotalRefundedInPaise(wallet.getTotalRefundedInPaise() + refundAmountInPaise);
        wallet = walletRepository.save(wallet);

        // Create transaction record
        WalletTransaction transaction = new WalletTransaction();
        transaction.setTransactionReference(generateTransactionReference());
        transaction.setUserId(wallet.getUserId());
        transaction.setWalletId(wallet.getId());
        transaction.setBookingId(bookingId);
        transaction.setBookingReference(bookingReference);
        transaction.setTransactionType("CANCELLATION_REFUND");
        transaction.setAmountInPaise(refundAmountInPaise);
        transaction.setBalanceBeforeInPaise(balanceBefore);
        transaction.setBalanceAfterInPaise(wallet.getBalanceInPaise());
        transaction.setTransactionStatus("COMPLETED");
        transaction.setDescription(description);
        transaction.setMetadata(metadata);
        transaction = transactionRepository.save(transaction);

        // Create notification
        createNotification(
                wallet.getUserId(),
                "Demo Refund Successful",
                String.format("₹%,.2f Demo Rupees have been refunded to your wallet.", paiseToRupees(refundAmountInPaise))
        );

        return transaction;
    }

    /**
     * Get wallet summary for a user.
     * Automatically creates wallet if it doesn't exist.
     */
    public Map<String, Object> getWalletSummary(String userId) {
        Wallet wallet = getOrCreateWallet(userId);

        Map<String, Object> summary = new HashMap<>();
        summary.put("walletId", wallet.getId());
        summary.put("userId", wallet.getUserId());
        summary.put("currency", wallet.getCurrency());
        summary.put("balanceInPaise", wallet.getBalanceInPaise());
        summary.put("balanceInRupees", paiseToRupees(wallet.getBalanceInPaise()));
        summary.put("totalCreditedInPaise", wallet.getTotalCreditedInPaise());
        summary.put("totalCreditedInRupees", paiseToRupees(wallet.getTotalCreditedInPaise()));
        summary.put("totalDebitedInPaise", wallet.getTotalDebitedInPaise());
        summary.put("totalDebitedInRupees", paiseToRupees(wallet.getTotalDebitedInPaise()));
        summary.put("totalRefundedInPaise", wallet.getTotalRefundedInPaise());
        summary.put("totalRefundedInRupees", paiseToRupees(wallet.getTotalRefundedInPaise()));
        summary.put("walletStatus", wallet.getWalletStatus());
        summary.put("isActive", wallet.isActive());

        return summary;
    }

    /**
     * Get transaction history for a user.
     */
    public Page<WalletTransaction> getTransactionHistory(String userId, Pageable pageable) {
        return transactionRepository.findByUserIdOrderByCreatedAtDesc(userId, pageable);
    }

    /**
     * Calculate refund amount based on cancellation policy.
     */
    public long calculateRefundAmount(long originalAmountInPaise, String serviceType,
                                     Instant bookingTime, Instant departureTime) {
        WalletConfiguration config = configurationRepository.findByActiveTrue()
                .orElseThrow(() -> new IllegalStateException("Wallet configuration not found"));

        if (departureTime == null) {
            return 0;
        }

        long hoursBeforeDeparture = ChronoUnit.HOURS.between(Instant.now(), departureTime);

        String timeRange;
        if (hoursBeforeDeparture > 168) { // More than 7 days (168 hours)
            timeRange = "MORE_THAN_7_DAYS";
        } else if (hoursBeforeDeparture >= 72) { // 3-7 days
            timeRange = "3_TO_7_DAYS";
        } else if (hoursBeforeDeparture >= 24) { // 24-72 hours
            timeRange = "24_TO_72_HOURS";
        } else if (hoursBeforeDeparture >= 6) { // 6-24 hours
            timeRange = "6_TO_24_HOURS";
        } else { // Less than 6 hours
            timeRange = "LESS_THAN_6_HOURS";
        }

        int refundPercentage = config.getRefundPercentage(serviceType, timeRange);
        return (originalAmountInPaise * refundPercentage) / 100;
    }

    /**
     * Generate unique transaction reference.
     */
    private String generateTransactionReference() {
        return "WTX-" + Instant.now().toEpochMilli() + "-" +
               ThreadLocalRandom.current().nextInt(1000, 9999);
    }

    /**
     * Convert paise to rupees.
     */
    private double paiseToRupees(long paise) {
        return BigDecimal.valueOf(paise)
                .divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP)
                .doubleValue();
    }

    /**
     * Create notification for wallet activity.
     */
    public void createNotification(String userId, String title, String message) {
        Notification notification = new Notification();
        notification.setUserId(userId);
        notification.setTitle(title);
        notification.setMessage(message);
        notification.setType("WALLET");
        notification.setRead(false);
        notificationRepository.save(notification);
    }
}

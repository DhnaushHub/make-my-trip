package com.makemytrip.makemytrip.config;

import com.makemytrip.makemytrip.models.WalletConfiguration;
import com.makemytrip.makemytrip.repositories.WalletConfigurationRepository;
import jakarta.annotation.PostConstruct;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;

/**
 * Initializes wallet configuration on application startup.
 * This ensures the wallet system has default configuration even if
 * the dataset import is disabled or fails.
 */
@Component
public class WalletInitializer {

    private static final Logger log = LoggerFactory.getLogger(WalletInitializer.class);

    @Autowired
    private WalletConfigurationRepository walletConfigurationRepository;

    @PostConstruct
    public void initializeWalletConfiguration() {
        try {
            if (walletConfigurationRepository.findByActiveTrue().isEmpty()) {
                WalletConfiguration config = new WalletConfiguration();
                config.setVersion(1);
                config.setActive(true);
                config.setWelcomeFirstBonusInPaise(5_000_000L); // ₹50,000
                config.setWelcomeSevenDayBonusInPaise(5_000_000L); // ₹50,000
                config.setMaxWelcomeBonusInPaise(10_000_000L); // ₹1,00,000
                config.setSevenDayEligibilityDays(7);
                config.setUseCalendarDays(true);
                config.setAutoCreateWallet(true);
                config.setMinimumBalanceForBooking(0L);
                config.setMaximumBalanceCap(null);
                walletConfigurationRepository.save(config);
                log.info("Wallet configuration initialized with default values");
            } else {
                log.info("Wallet configuration already exists, skipping initialization");
            }
        } catch (Exception e) {
            log.warn("Failed to initialize wallet configuration: {}", e.getMessage());
        }
    }
}

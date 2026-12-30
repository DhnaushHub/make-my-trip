package com.makemytrip.makemytrip.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.math.BigDecimal;
import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.Map;

/**
 * Centralized, configurable SAMPLE/DEMO pricing and charge rules.
 * Keeps all tax percentages and fixed fees in configuration rather than
 * hardcoded across controllers or React components.
 */
@ConfigurationProperties(prefix = "app.pricing.demo")
public class DemoPricingProperties {

    private String currency = "INR";
    private int scale = 2;
    private String disclaimer = "SAMPLE/DEMO estimate in INR. Not a live provider quote, actual GST, airline tax, or railway fee.";
    private Map<String, ServiceChargeRule> services = createDefaultServices();
    private Map<String, BigDecimal> cabPerKmRates = createDefaultCabPerKmRates();
    private BigDecimal cabDefaultPerKmRate = new BigDecimal("15.00");

    public String getCurrency() {
        return currency;
    }

    public void setCurrency(String currency) {
        if (currency != null && !currency.isBlank()) {
            this.currency = currency.trim().toUpperCase(Locale.ROOT);
        }
    }

    public int getScale() {
        return scale;
    }

    public void setScale(int scale) {
        this.scale = Math.max(0, Math.min(scale, 4));
    }

    public String getDisclaimer() {
        return disclaimer;
    }

    public void setDisclaimer(String disclaimer) {
        if (disclaimer != null && !disclaimer.isBlank()) {
            this.disclaimer = disclaimer.trim();
        }
    }

    public Map<String, ServiceChargeRule> getServices() {
        return services;
    }

    public void setServices(Map<String, ServiceChargeRule> services) {
        if (services != null && !services.isEmpty()) {
            Map<String, ServiceChargeRule> normalized = new LinkedHashMap<>(createDefaultServices());
            services.forEach((key, value) -> {
                if (key != null && value != null) {
                    normalized.put(key.trim().toLowerCase(Locale.ROOT), value);
                }
            });
            this.services = normalized;
        }
    }

    public Map<String, BigDecimal> getCabPerKmRates() {
        return cabPerKmRates;
    }

    public void setCabPerKmRates(Map<String, BigDecimal> cabPerKmRates) {
        if (cabPerKmRates != null && !cabPerKmRates.isEmpty()) {
            Map<String, BigDecimal> normalized = new LinkedHashMap<>(createDefaultCabPerKmRates());
            cabPerKmRates.forEach((key, value) -> {
                if (key != null && value != null) {
                    normalized.put(key.trim().toLowerCase(Locale.ROOT), value);
                }
            });
            this.cabPerKmRates = normalized;
        }
    }

    public BigDecimal getCabDefaultPerKmRate() {
        return cabDefaultPerKmRate;
    }

    public void setCabDefaultPerKmRate(BigDecimal cabDefaultPerKmRate) {
        if (cabDefaultPerKmRate != null) {
            this.cabDefaultPerKmRate = cabDefaultPerKmRate;
        }
    }

    public ServiceChargeRule ruleFor(String serviceType) {
        String key = serviceType == null ? "" : serviceType.trim().toLowerCase(Locale.ROOT);
        return services.getOrDefault(key, new ServiceChargeRule());
    }

    public BigDecimal cabPerKmRateFor(String category) {
        if (category == null || category.isBlank()) {
            return cabDefaultPerKmRate;
        }
        String key = category.trim().toLowerCase(Locale.ROOT);
        return cabPerKmRates.getOrDefault(key, cabDefaultPerKmRate);
    }

    public BigDecimal cancellationPercentFor(String serviceType) {
        String key = serviceType == null ? "" : serviceType.trim().toLowerCase(Locale.ROOT);
        ServiceChargeRule rule = ruleFor(key);
        if (rule.getCancellationPercent() != null) {
            return rule.getCancellationPercent();
        }
        return switch (key) {
            case "flight" -> new BigDecimal("15.00");
            case "train" -> new BigDecimal("10.00");
            case "bus" -> new BigDecimal("12.00");
            case "cab" -> new BigDecimal("8.00");
            case "hotel" -> new BigDecimal("10.00");
            case "restaurant" -> BigDecimal.ZERO;
            default -> new BigDecimal("10.00");
        };
    }

    private static Map<String, ServiceChargeRule> createDefaultServices() {
        Map<String, ServiceChargeRule> defaults = new LinkedHashMap<>();
        defaults.put("flight", ServiceChargeRule.of("5.00", "DEMO_FLIGHT_SAMPLE_TAX", "DEMO sample air tax (5%)",
                "150.00", "DEMO_FLIGHT_SERVICE_FEE", "DEMO sample convenience charge"));
        defaults.put("train", ServiceChargeRule.of("0.00", "DEMO_TRAIN_SAMPLE_TAX", "DEMO sample rail tax (0%)",
                "40.00", "DEMO_TRAIN_SERVICE_FEE", "DEMO sample rail booking charge"));
        defaults.put("bus", ServiceChargeRule.of("5.00", "DEMO_BUS_SAMPLE_TAX", "DEMO sample coach tax (5%)",
                "25.00", "DEMO_BUS_SERVICE_FEE", "DEMO sample bus booking charge"));
        defaults.put("cab", ServiceChargeRule.of("5.00", "DEMO_CAB_SAMPLE_TAX", "DEMO sample ride tax (5%)",
                "30.00", "DEMO_CAB_SERVICE_FEE", "DEMO sample dispatch charge"));
        defaults.put("hotel", ServiceChargeRule.of("10.00", "DEMO_HOTEL_SAMPLE_TAX", "DEMO sample hospitality tax (10%)",
                "100.00", "DEMO_HOTEL_SERVICE_FEE", "DEMO sample stay service charge"));
        defaults.put("restaurant", ServiceChargeRule.of("0.00", "DEMO_RESTAURANT_SAMPLE_TAX", "DEMO sample dining tax (0%)",
                "0.00", "DEMO_RESTAURANT_RESERVATION_FEE", "Reservation charge (not applicable unless configured in DB)"));
        return defaults;
    }

    private static Map<String, BigDecimal> createDefaultCabPerKmRates() {
        Map<String, BigDecimal> rates = new LinkedHashMap<>();
        rates.put("hatchback", new BigDecimal("12.00"));
        rates.put("sedan", new BigDecimal("15.00"));
        rates.put("suv", new BigDecimal("20.00"));
        rates.put("electric", new BigDecimal("14.00"));
        rates.put("traveller", new BigDecimal("24.00"));
        return rates;
    }

    public static class ServiceChargeRule {
        private BigDecimal percentageRate = BigDecimal.ZERO;
        private String percentageCode = "DEMO_PERCENT_TAX";
        private String percentageLabel = "DEMO sample tax";
        private BigDecimal fixedFee = BigDecimal.ZERO;
        private String fixedCode = "DEMO_FIXED_FEE";
        private String fixedLabel = "DEMO sample service charge";
        private BigDecimal cancellationPercent;

        public static ServiceChargeRule of(
                String percentageRate,
                String percentageCode,
                String percentageLabel,
                String fixedFee,
                String fixedCode,
                String fixedLabel
        ) {
            ServiceChargeRule rule = new ServiceChargeRule();
            rule.setPercentageRate(new BigDecimal(percentageRate));
            rule.setPercentageCode(percentageCode);
            rule.setPercentageLabel(percentageLabel);
            rule.setFixedFee(new BigDecimal(fixedFee));
            rule.setFixedCode(fixedCode);
            rule.setFixedLabel(fixedLabel);
            return rule;
        }

        public BigDecimal getPercentageRate() {
            return percentageRate;
        }

        public void setPercentageRate(BigDecimal percentageRate) {
            this.percentageRate = percentageRate == null ? BigDecimal.ZERO : percentageRate;
        }

        public String getPercentageCode() {
            return percentageCode;
        }

        public void setPercentageCode(String percentageCode) {
            this.percentageCode = percentageCode;
        }

        public String getPercentageLabel() {
            return percentageLabel;
        }

        public void setPercentageLabel(String percentageLabel) {
            this.percentageLabel = percentageLabel;
        }

        public BigDecimal getFixedFee() {
            return fixedFee;
        }

        public void setFixedFee(BigDecimal fixedFee) {
            this.fixedFee = fixedFee == null ? BigDecimal.ZERO : fixedFee;
        }

        public String getFixedCode() {
            return fixedCode;
        }

        public void setFixedCode(String fixedCode) {
            this.fixedCode = fixedCode;
        }

        public String getFixedLabel() {
            return fixedLabel;
        }

        public void setFixedLabel(String fixedLabel) {
            this.fixedLabel = fixedLabel;
        }

        public BigDecimal getCancellationPercent() {
            return cancellationPercent;
        }

        public void setCancellationPercent(BigDecimal cancellationPercent) {
            this.cancellationPercent = cancellationPercent;
        }
    }
}

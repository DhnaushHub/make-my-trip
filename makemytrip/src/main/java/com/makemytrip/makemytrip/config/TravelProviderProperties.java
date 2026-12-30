package com.makemytrip.makemytrip.config;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.context.annotation.Configuration;

/**
 * Provider credentials stay in environment variables. This class is never
 * serialized or returned from an API response.
 */
@Configuration
@ConfigurationProperties(prefix = "app.travel.providers")
public class TravelProviderProperties {

    private ProviderSettings flight = new ProviderSettings();
    private ProviderSettings bus = new ProviderSettings();
    private ProviderSettings train = new ProviderSettings();
    private ProviderSettings hotel = new ProviderSettings();
    private ProviderSettings cab = new ProviderSettings();

    public ProviderSettings getFlight() { return flight; }
    public void setFlight(ProviderSettings flight) { this.flight = flight; }
    public ProviderSettings getBus() { return bus; }
    public void setBus(ProviderSettings bus) { this.bus = bus; }
    public ProviderSettings getTrain() { return train; }
    public void setTrain(ProviderSettings train) { this.train = train; }
    public ProviderSettings getHotel() { return hotel; }
    public void setHotel(ProviderSettings hotel) { this.hotel = hotel; }
    public ProviderSettings getCab() { return cab; }
    public void setCab(ProviderSettings cab) { this.cab = cab; }

    public ProviderSettings forCategory(String category) {
        return switch (category.toUpperCase()) {
            case "FLIGHT" -> flight;
            case "BUS" -> bus;
            case "TRAIN" -> train;
            case "HOTEL" -> hotel;
            case "CAB" -> cab;
            default -> new ProviderSettings();
        };
    }

    public static class ProviderSettings {
        private boolean enabled;
        private String name = "";
        private String baseUrl = "";
        private String apiKey = "";

        public boolean isEnabled() { return enabled; }
        public void setEnabled(boolean enabled) { this.enabled = enabled; }
        public String getName() { return name; }
        public void setName(String name) { this.name = name; }
        public String getBaseUrl() { return baseUrl; }
        public void setBaseUrl(String baseUrl) { this.baseUrl = baseUrl; }
        public String getApiKey() { return apiKey; }
        public void setApiKey(String apiKey) { this.apiKey = apiKey; }
    }
}

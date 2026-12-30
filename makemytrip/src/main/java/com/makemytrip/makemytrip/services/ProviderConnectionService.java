package com.makemytrip.makemytrip.services;

import com.makemytrip.makemytrip.config.TravelProviderProperties;
import com.makemytrip.makemytrip.search.ProviderConnection;
import org.springframework.stereotype.Service;

@Service
public class ProviderConnectionService {

    private final TravelProviderProperties properties;

    public ProviderConnectionService(TravelProviderProperties properties) {
        this.properties = properties;
    }

    public ProviderConnection statusFor(String category) {
        TravelProviderProperties.ProviderSettings settings = properties.forCategory(category);
        String label = category.toLowerCase();
        if (!settings.isEnabled()) {
            return new ProviderConnection(false, false, null,
                    "No live " + label + " provider is configured. Stored listings can still be searched.");
        }
        if (blank(settings.getName()) || blank(settings.getBaseUrl()) || blank(settings.getApiKey())) {
            return new ProviderConnection(false, false, null,
                    "The " + label + " provider configuration is incomplete. Add its name, base URL, and API key.");
        }
        return new ProviderConnection(true, false, settings.getName().trim(),
                "Provider credentials are configured, but no approved adapter is enabled for this provider.");
    }

    private boolean blank(String value) {
        return value == null || value.isBlank();
    }
}

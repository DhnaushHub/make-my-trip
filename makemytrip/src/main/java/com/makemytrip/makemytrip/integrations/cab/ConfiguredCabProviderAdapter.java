package com.makemytrip.makemytrip.integrations.cab;

import com.makemytrip.makemytrip.search.ProviderConnection;
import com.makemytrip.makemytrip.services.ProviderConnectionService;
import org.springframework.stereotype.Component;

@Component
public class ConfiguredCabProviderAdapter implements CabProviderAdapter {

    private final ProviderConnectionService providerConnectionService;

    public ConfiguredCabProviderAdapter(ProviderConnectionService providerConnectionService) {
        this.providerConnectionService = providerConnectionService;
    }

    @Override
    public ProviderConnection connectionStatus() {
        return providerConnectionService.statusFor("CAB");
    }
}

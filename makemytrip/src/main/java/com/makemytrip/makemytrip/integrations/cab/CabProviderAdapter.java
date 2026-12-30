package com.makemytrip.makemytrip.integrations.cab;

import com.makemytrip.makemytrip.search.ProviderConnection;

/**
 * Boundary for a contracted cab-provider SDK/API. A concrete adapter is added
 * only after the provider and its API contract have been authorized.
 */
public interface CabProviderAdapter {
    ProviderConnection connectionStatus();
}

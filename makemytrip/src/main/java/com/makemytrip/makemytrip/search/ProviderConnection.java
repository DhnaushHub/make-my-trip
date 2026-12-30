package com.makemytrip.makemytrip.search;

/**
 * Safe provider status sent to clients. It intentionally never exposes a
 * provider URL, credential, or any other secret.
 */
public record ProviderConnection(
        boolean configured,
        boolean available,
        String provider,
        String message
) {
}

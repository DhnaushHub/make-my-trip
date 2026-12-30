package com.makemytrip.makemytrip.search;

import java.util.List;

public record TravelSearchResponse<T>(
        TravelSearchStatus status,
        List<T> items,
        String message,
        ProviderConnection provider,
        int page,
        int size,
        long total,
        List<AlternativeModeHint> alternatives
) {
    public static <T> TravelSearchResponse<T> of(
            TravelSearchStatus status,
            List<T> items,
            String message,
            ProviderConnection provider,
            int page,
            int size
    ) {
        return of(status, items, message, provider, page, size, items.size(), List.of());
    }

    public static <T> TravelSearchResponse<T> of(
            TravelSearchStatus status,
            List<T> items,
            String message,
            ProviderConnection provider,
            int page,
            int size,
            long total,
            List<AlternativeModeHint> alternatives
    ) {
        return new TravelSearchResponse<>(
                status,
                List.copyOf(items),
                message,
                provider,
                page,
                size,
                total,
                alternatives == null ? List.of() : List.copyOf(alternatives)
        );
    }
}

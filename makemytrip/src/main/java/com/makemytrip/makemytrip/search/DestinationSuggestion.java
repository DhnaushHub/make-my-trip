package com.makemytrip.makemytrip.search;

public record DestinationSuggestion(
        String id,
        String name,
        String city,
        String state,
        String country,
        String category
) {
}

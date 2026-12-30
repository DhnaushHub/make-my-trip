package com.makemytrip.makemytrip.search;

public record AlternativeModeHint(
        String category,
        String label,
        long matchingListings,
        Double sampleMinFareInr,
        String path
) {
}

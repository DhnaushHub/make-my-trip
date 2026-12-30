package com.makemytrip.makemytrip.search;

public record CatalogSearchFilters(
        Double minPrice,
        Double maxPrice,
        String travelClass,
        String busType,
        String vehicleCategory,
        String cuisine,
        Double minRating,
        String amenities,
        Integer rooms,
        String sort
) {
    public static CatalogSearchFilters of(
            Double minPrice,
            Double maxPrice,
            String travelClass,
            String busType,
            String vehicleCategory,
            String cuisine,
            Double minRating,
            String amenities,
            Integer rooms,
            String sort
    ) {
        return new CatalogSearchFilters(
                minPrice,
                maxPrice,
                blankToNull(travelClass),
                blankToNull(busType),
                blankToNull(vehicleCategory),
                blankToNull(cuisine),
                minRating,
                blankToNull(amenities),
                rooms == null || rooms < 1 ? 1 : rooms,
                sort == null || sort.isBlank() ? "priceAsc" : sort
        );
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}

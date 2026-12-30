package com.makemytrip.makemytrip.search;

public final class SearchFilterFactory {

    private SearchFilterFactory() {
    }

    public static CatalogSearchFilters from(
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
        return CatalogSearchFilters.of(
                minPrice,
                maxPrice,
                travelClass,
                busType,
                vehicleCategory,
                cuisine,
                minRating,
                amenities,
                rooms,
                sort
        );
    }
}

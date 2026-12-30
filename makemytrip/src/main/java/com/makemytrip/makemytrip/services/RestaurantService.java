package com.makemytrip.makemytrip.services;

import com.makemytrip.makemytrip.models.Restaurant;
import com.makemytrip.makemytrip.repositories.RestaurantRepository;
import com.makemytrip.makemytrip.search.AlternativeModeHint;
import com.makemytrip.makemytrip.search.CatalogSearchFilters;
import com.makemytrip.makemytrip.search.ProviderConnection;
import com.makemytrip.makemytrip.search.SearchInputValidator;
import com.makemytrip.makemytrip.search.TravelSearchResponse;
import com.makemytrip.makemytrip.search.TravelSearchStatus;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
public class RestaurantService {

    private final RestaurantRepository restaurantRepository;
    private final TravelCatalogSearchService travelCatalogSearchService;
    private final ProviderConnectionService providerConnectionService;

    public RestaurantService(
            RestaurantRepository restaurantRepository,
            TravelCatalogSearchService travelCatalogSearchService,
            ProviderConnectionService providerConnectionService
    ) {
        this.restaurantRepository = restaurantRepository;
        this.travelCatalogSearchService = travelCatalogSearchService;
        this.providerConnectionService = providerConnectionService;
    }

    public TravelSearchResponse<Restaurant> search(
            String location,
            String cuisine,
            String reservationDate,
            int guests,
            CatalogSearchFilters filters,
            Pageable pageable
    ) {
        ProviderConnection provider = providerConnectionService.statusFor("RESTAURANT");
        var destinationProblem = SearchInputValidator.destinationProblem(location);
        if (destinationProblem.isPresent()) {
            return TravelSearchResponse.of(TravelSearchStatus.INVALID_ROUTE, List.of(), destinationProblem.get(), provider, pageable.getPageNumber(), pageable.getPageSize(), 0, List.of());
        }
        if (reservationDate != null && !reservationDate.isBlank()) {
            var dateProblem = SearchInputValidator.futureOrTodayDateProblem(reservationDate, "Reservation date");
            if (dateProblem.isPresent()) {
                return TravelSearchResponse.of(TravelSearchStatus.INVALID_TRAVEL_DATE, List.of(), dateProblem.get(), provider, pageable.getPageNumber(), pageable.getPageSize(), 0, List.of());
            }
        }
        var priceProblem = SearchInputValidator.priceRangeProblem(filters.minPrice(), filters.maxPrice());
        if (priceProblem.isPresent()) {
            return TravelSearchResponse.of(TravelSearchStatus.INVALID_ROUTE, List.of(), priceProblem.get(), provider, pageable.getPageNumber(), pageable.getPageSize(), 0, List.of());
        }

        List<Restaurant> restaurants = travelCatalogSearchService.findRestaurants(location, cuisine, reservationDate, guests, filters, pageable);
        long total = travelCatalogSearchService.countRestaurants(location, cuisine, reservationDate, guests, filters);
        List<AlternativeModeHint> alternatives = List.of();
        if (restaurants.isEmpty()) {
            long hotels = travelCatalogSearchService.countHotels(
                    location,
                    java.time.LocalDate.now().plusDays(1),
                    java.time.LocalDate.now().plusDays(2),
                    guests,
                    CatalogSearchFilters.of(null, null, null, null, null, null, null, null, 1, "priceAsc")
            );
            if (hotels > 0) {
                alternatives = List.of(new AlternativeModeHint(
                        "HOTEL",
                        "Hotels · SAMPLE / DEMO listings only.",
                        hotels,
                        null,
                        "/hotels"
                ));
            }
        }
        return TravelSearchResponse.of(
                restaurants.isEmpty() ? TravelSearchStatus.NO_RESULTS : TravelSearchStatus.RESULTS,
                restaurants,
                restaurants.isEmpty()
                        ? "Not Available"
                        : "Showing stored SAMPLE / DEMO restaurants. Opening hours and ratings are sample data. No food bill is generated until an order exists.",
                provider,
                pageable.getPageNumber(),
                pageable.getPageSize(),
                total,
                alternatives
        );
    }

    public Optional<Restaurant> getById(String id) {
        return restaurantRepository.findById(id);
    }
}

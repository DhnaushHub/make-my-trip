package com.makemytrip.makemytrip.services;

import com.makemytrip.makemytrip.models.Hotel;
import com.makemytrip.makemytrip.repositories.HotelRepository;
import com.makemytrip.makemytrip.search.AlternativeModeHint;
import com.makemytrip.makemytrip.search.CatalogSearchFilters;
import com.makemytrip.makemytrip.search.ProviderConnection;
import com.makemytrip.makemytrip.search.SearchInputValidator;
import com.makemytrip.makemytrip.search.TravelSearchResponse;
import com.makemytrip.makemytrip.search.TravelSearchStatus;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Service
public class HotelService {

    private final HotelRepository hotelRepository;
    private final TravelCatalogSearchService travelCatalogSearchService;
    private final ProviderConnectionService providerConnectionService;

    public HotelService(
            HotelRepository hotelRepository,
            TravelCatalogSearchService travelCatalogSearchService,
            ProviderConnectionService providerConnectionService
    ) {
        this.hotelRepository = hotelRepository;
        this.travelCatalogSearchService = travelCatalogSearchService;
        this.providerConnectionService = providerConnectionService;
    }

    public TravelSearchResponse<Hotel> search(
            String location,
            String checkIn,
            String checkOut,
            int guests,
            CatalogSearchFilters filters,
            Pageable pageable
    ) {
        ProviderConnection provider = providerConnectionService.statusFor("HOTEL");
        var destinationProblem = SearchInputValidator.destinationProblem(location);
        if (destinationProblem.isPresent()) {
            return response(TravelSearchStatus.INVALID_ROUTE, List.of(), destinationProblem.get(), provider, pageable, 0, List.of());
        }
        var dateProblem = SearchInputValidator.hotelDateProblem(checkIn, checkOut);
        if (dateProblem.isPresent()) {
            return response(TravelSearchStatus.INVALID_TRAVEL_DATE, List.of(), dateProblem.get(), provider, pageable, 0, List.of());
        }
        var priceProblem = SearchInputValidator.priceRangeProblem(filters.minPrice(), filters.maxPrice());
        if (priceProblem.isPresent()) {
            return response(TravelSearchStatus.INVALID_ROUTE, List.of(), priceProblem.get(), provider, pageable, 0, List.of());
        }

        LocalDate in = LocalDate.parse(checkIn);
        LocalDate out = LocalDate.parse(checkOut);
        List<Hotel> hotels = travelCatalogSearchService.findHotels(location, in, out, guests, filters, pageable);
        long total = travelCatalogSearchService.countHotels(location, in, out, guests, filters);
        List<AlternativeModeHint> alternatives = List.of();
        if (hotels.isEmpty()) {
            long restaurants = travelCatalogSearchService.countRestaurants(location, "", guests, CatalogSearchFilters.of(null, null, null, null, null, null, null, null, 1, "priceAsc"));
            if (restaurants > 0) {
                alternatives = List.of(new AlternativeModeHint(
                        "RESTAURANT",
                        "Restaurants · SAMPLE / DEMO listings only.",
                        restaurants,
                        null,
                        "/restaurants"
                ));
            }
        }
        return response(
                hotels.isEmpty() ? TravelSearchStatus.NO_RESULTS : TravelSearchStatus.RESULTS,
                hotels,
                hotels.isEmpty()
                        ? "Not Available"
                        : "Showing stored SAMPLE / DEMO hotel listings. Nightly rates are demo estimates in INR.",
                provider,
                pageable,
                total,
                alternatives
        );
    }

    private TravelSearchResponse<Hotel> response(
            TravelSearchStatus status,
            List<Hotel> items,
            String message,
            ProviderConnection provider,
            Pageable pageable,
            long total,
            List<AlternativeModeHint> alternatives
    ) {
        return TravelSearchResponse.of(status, items, message, provider, pageable.getPageNumber(), pageable.getPageSize(), total, alternatives);
    }

    public Optional<Hotel> getHotelById(String id) {
        return hotelRepository.findById(id);
    }
}

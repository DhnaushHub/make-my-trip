package com.makemytrip.makemytrip.services;

import com.makemytrip.makemytrip.models.Bus;
import com.makemytrip.makemytrip.repositories.BusRepository;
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
public class BusService {

    private final BusRepository busRepository;
    private final TravelCatalogSearchService travelCatalogSearchService;
    private final ProviderConnectionService providerConnectionService;

    public BusService(
            BusRepository busRepository,
            TravelCatalogSearchService travelCatalogSearchService,
            ProviderConnectionService providerConnectionService
    ) {
        this.busRepository = busRepository;
        this.travelCatalogSearchService = travelCatalogSearchService;
        this.providerConnectionService = providerConnectionService;
    }

    public TravelSearchResponse<Bus> search(
            String source,
            String destination,
            String travelDate,
            int passengers,
            CatalogSearchFilters filters,
            Pageable pageable
    ) {
        ProviderConnection provider = providerConnectionService.statusFor("BUS");
        var routeProblem = SearchInputValidator.routeProblem(source, destination);
        if (routeProblem.isPresent()) {
            return response(TravelSearchStatus.INVALID_ROUTE, List.of(), routeProblem.get(), provider, pageable, 0, List.of());
        }
        var dateProblem = SearchInputValidator.futureOrTodayDateProblem(travelDate, "Travel date");
        if (dateProblem.isPresent()) {
            return response(TravelSearchStatus.INVALID_TRAVEL_DATE, List.of(), dateProblem.get(), provider, pageable, 0, List.of());
        }
        var priceProblem = SearchInputValidator.priceRangeProblem(filters.minPrice(), filters.maxPrice());
        if (priceProblem.isPresent()) {
            return response(TravelSearchStatus.INVALID_ROUTE, List.of(), priceProblem.get(), provider, pageable, 0, List.of());
        }

        LocalDate date = LocalDate.parse(travelDate);
        List<Bus> buses = travelCatalogSearchService.findBuses(source, destination, date, passengers, filters, pageable);
        long total = travelCatalogSearchService.countBuses(source, destination, date, passengers, filters);
        List<AlternativeModeHint> alternatives = buses.isEmpty()
                ? travelCatalogSearchService.routeAlternatives(source, destination, date, passengers, "BUS")
                : List.of();
        return response(
                buses.isEmpty() ? TravelSearchStatus.NO_RESULTS : TravelSearchStatus.RESULTS,
                buses,
                buses.isEmpty()
                        ? "No buses available for this route."
                        : "Showing stored SAMPLE / DEMO bus listings. Prices are demo estimates in INR.",
                provider,
                pageable,
                total,
                alternatives
        );
    }

    private TravelSearchResponse<Bus> response(
            TravelSearchStatus status,
            List<Bus> items,
            String message,
            ProviderConnection provider,
            Pageable pageable,
            long total,
            List<AlternativeModeHint> alternatives
    ) {
        return TravelSearchResponse.of(status, items, message, provider, pageable.getPageNumber(), pageable.getPageSize(), total, alternatives);
    }

    public Optional<Bus> getBusById(String id) {
        return busRepository.findById(id);
    }
}

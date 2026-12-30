package com.makemytrip.makemytrip.services;

import com.makemytrip.makemytrip.integrations.cab.CabProviderAdapter;
import com.makemytrip.makemytrip.models.Cab;
import com.makemytrip.makemytrip.repositories.CabRepository;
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
public class CabService {

    private final CabProviderAdapter cabProviderAdapter;
    private final TravelCatalogSearchService travelCatalogSearchService;
    private final CabRepository cabRepository;

    public CabService(
            CabProviderAdapter cabProviderAdapter,
            TravelCatalogSearchService travelCatalogSearchService,
            CabRepository cabRepository
    ) {
        this.cabProviderAdapter = cabProviderAdapter;
        this.travelCatalogSearchService = travelCatalogSearchService;
        this.cabRepository = cabRepository;
    }

    public TravelSearchResponse<Cab> search(
            String source,
            String destination,
            String travelDate,
            int passengers,
            CatalogSearchFilters filters,
            Pageable pageable
    ) {
        ProviderConnection provider = cabProviderAdapter.connectionStatus();
        var routeProblem = SearchInputValidator.routeProblem(source, destination);
        if (routeProblem.isPresent()) {
            return response(TravelSearchStatus.INVALID_ROUTE, List.of(), routeProblem.get(), provider, pageable, 0, List.of());
        }
        var dateProblem = SearchInputValidator.futureOrTodayDateProblem(travelDate, "Pick-up date");
        if (dateProblem.isPresent()) {
            return response(TravelSearchStatus.INVALID_TRAVEL_DATE, List.of(), dateProblem.get(), provider, pageable, 0, List.of());
        }
        var priceProblem = SearchInputValidator.priceRangeProblem(filters.minPrice(), filters.maxPrice());
        if (priceProblem.isPresent()) {
            return response(TravelSearchStatus.INVALID_ROUTE, List.of(), priceProblem.get(), provider, pageable, 0, List.of());
        }

        LocalDate date = LocalDate.parse(travelDate);
        List<Cab> stored = travelCatalogSearchService.findCabs(source, destination, date, passengers, filters, pageable);
        long total = travelCatalogSearchService.countCabs(source, destination, date, passengers, filters);
        List<AlternativeModeHint> alternatives = stored.isEmpty()
                ? travelCatalogSearchService.routeAlternatives(source, destination, date, passengers, "CAB")
                : List.of();

        if (!stored.isEmpty()) {
            return response(TravelSearchStatus.RESULTS, stored,
                    "Showing stored SAMPLE / DEMO cab listings. Prices are demo estimates in INR.",
                    provider, pageable, total, alternatives);
        }
        if (!provider.configured()) {
            return response(TravelSearchStatus.NO_RESULTS, List.of(),
                    "No cabs available for this route.",
                    provider, pageable, 0, alternatives);
        }
        return response(TravelSearchStatus.PROVIDER_UNAVAILABLE, List.of(), provider.message(), provider, pageable, 0, alternatives);
    }

    private TravelSearchResponse<Cab> response(
            TravelSearchStatus status,
            List<Cab> items,
            String message,
            ProviderConnection provider,
            Pageable pageable,
            long total,
            List<AlternativeModeHint> alternatives
    ) {
        return TravelSearchResponse.of(status, items, message, provider, pageable.getPageNumber(), pageable.getPageSize(), total, alternatives);
    }

    public Optional<Cab> getCabById(String id) {
        return cabRepository.findById(id);
    }
}

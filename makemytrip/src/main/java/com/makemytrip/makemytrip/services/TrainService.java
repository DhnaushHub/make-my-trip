package com.makemytrip.makemytrip.services;

import com.makemytrip.makemytrip.models.Train;
import com.makemytrip.makemytrip.repositories.TrainRepository;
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
public class TrainService {

    private final TrainRepository trainRepository;
    private final TravelCatalogSearchService travelCatalogSearchService;
    private final ProviderConnectionService providerConnectionService;

    public TrainService(
            TrainRepository trainRepository,
            TravelCatalogSearchService travelCatalogSearchService,
            ProviderConnectionService providerConnectionService
    ) {
        this.trainRepository = trainRepository;
        this.travelCatalogSearchService = travelCatalogSearchService;
        this.providerConnectionService = providerConnectionService;
    }

    public TravelSearchResponse<Train> search(
            String source,
            String destination,
            String travelDate,
            int passengers,
            CatalogSearchFilters filters,
            Pageable pageable
    ) {
        ProviderConnection provider = providerConnectionService.statusFor("TRAIN");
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
        List<Train> trains = travelCatalogSearchService.findTrains(source, destination, date, passengers, filters, pageable);
        long total = travelCatalogSearchService.countTrains(source, destination, date, passengers, filters);
        List<AlternativeModeHint> alternatives = trains.isEmpty()
                ? travelCatalogSearchService.routeAlternatives(source, destination, date, passengers, "TRAIN")
                : List.of();
        return response(
                trains.isEmpty() ? TravelSearchStatus.NO_RESULTS : TravelSearchStatus.RESULTS,
                trains,
                trains.isEmpty()
                        ? "No trains available for this route."
                        : "Showing stored SAMPLE / DEMO train listings. Prices are demo estimates in INR.",
                provider,
                pageable,
                total,
                alternatives
        );
    }

    private TravelSearchResponse<Train> response(
            TravelSearchStatus status,
            List<Train> items,
            String message,
            ProviderConnection provider,
            Pageable pageable,
            long total,
            List<AlternativeModeHint> alternatives
    ) {
        return TravelSearchResponse.of(status, items, message, provider, pageable.getPageNumber(), pageable.getPageSize(), total, alternatives);
    }

    public Optional<Train> getTrainById(String id) {
        return trainRepository.findById(id);
    }
}

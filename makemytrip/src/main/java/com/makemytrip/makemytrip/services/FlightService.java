package com.makemytrip.makemytrip.services;

import com.makemytrip.makemytrip.models.Flight;
import com.makemytrip.makemytrip.repositories.FlightRepository;
import com.makemytrip.makemytrip.search.AlternativeModeHint;
import com.makemytrip.makemytrip.search.CatalogSearchFilters;
import com.makemytrip.makemytrip.search.ProviderConnection;
import com.makemytrip.makemytrip.search.SearchInputValidator;
import com.makemytrip.makemytrip.search.TravelSearchResponse;
import com.makemytrip.makemytrip.search.TravelSearchStatus;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

@Service
public class FlightService {

    private final FlightRepository flightRepository;
    private final TravelCatalogSearchService travelCatalogSearchService;
    private final ProviderConnectionService providerConnectionService;

    public FlightService(
            FlightRepository flightRepository,
            TravelCatalogSearchService travelCatalogSearchService,
            ProviderConnectionService providerConnectionService
    ) {
        this.flightRepository = flightRepository;
        this.travelCatalogSearchService = travelCatalogSearchService;
        this.providerConnectionService = providerConnectionService;
    }

    public TravelSearchResponse<Flight> search(
            String from,
            String to,
            String travelDate,
            String returnDate,
            int passengers,
            CatalogSearchFilters filters,
            Pageable pageable
    ) {
        ProviderConnection provider = providerConnectionService.statusFor("FLIGHT");
        var routeProblem = SearchInputValidator.routeProblem(from, to);
        if (routeProblem.isPresent()) {
            return response(TravelSearchStatus.INVALID_ROUTE, List.of(), routeProblem.get(), provider, pageable, 0, List.of());
        }
        var dateProblem = SearchInputValidator.futureOrTodayDateProblem(travelDate, "Departure date");
        if (dateProblem.isPresent()) {
            return response(TravelSearchStatus.INVALID_TRAVEL_DATE, List.of(), dateProblem.get(), provider, pageable, 0, List.of());
        }
        var priceProblem = SearchInputValidator.priceRangeProblem(filters.minPrice(), filters.maxPrice());
        if (priceProblem.isPresent()) {
            return response(TravelSearchStatus.INVALID_ROUTE, List.of(), priceProblem.get(), provider, pageable, 0, List.of());
        }
        if (returnDate != null && !returnDate.isBlank()) {
            var returnProblem = SearchInputValidator.futureOrTodayDateProblem(returnDate, "Return date");
            if (returnProblem.isPresent()) {
                return response(TravelSearchStatus.INVALID_TRAVEL_DATE, List.of(), returnProblem.get(), provider, pageable, 0, List.of());
            }
            if (LocalDate.parse(returnDate).isBefore(LocalDate.parse(travelDate))) {
                return response(TravelSearchStatus.INVALID_TRAVEL_DATE, List.of(), "Return date cannot be before departure date.", provider, pageable, 0, List.of());
            }
        }

        LocalDate date = LocalDate.parse(travelDate);
        List<Flight> flights = new ArrayList<>(travelCatalogSearchService.findFlights(from, to, date, passengers, filters, pageable));
        long total = travelCatalogSearchService.countFlights(from, to, date, passengers, filters);
        if (returnDate != null && !returnDate.isBlank()) {
            LocalDate inbound = LocalDate.parse(returnDate);
            flights.addAll(travelCatalogSearchService.findFlights(to, from, inbound, passengers, filters, pageable));
            total += travelCatalogSearchService.countFlights(to, from, inbound, passengers, filters);
        }

        List<AlternativeModeHint> alternatives = flights.isEmpty()
                ? travelCatalogSearchService.routeAlternatives(from, to, date, passengers, "FLIGHT")
                : List.of();
        String message = flights.isEmpty()
                ? "No flights available for this route."
                : "Showing stored SAMPLE / DEMO flight listings. Prices are demo estimates in INR.";
        return response(
                flights.isEmpty() ? TravelSearchStatus.NO_RESULTS : TravelSearchStatus.RESULTS,
                flights,
                message,
                provider,
                pageable,
                total,
                alternatives
        );
    }

    private TravelSearchResponse<Flight> response(
            TravelSearchStatus status,
            List<Flight> items,
            String message,
            ProviderConnection provider,
            Pageable pageable,
            long total,
            List<AlternativeModeHint> alternatives
    ) {
        return TravelSearchResponse.of(status, items, message, provider, pageable.getPageNumber(), pageable.getPageSize(), total, alternatives);
    }

    public Optional<Flight> getFlightById(String id) {
        return flightRepository.findById(id);
    }
}

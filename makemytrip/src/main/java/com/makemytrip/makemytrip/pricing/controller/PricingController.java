package com.makemytrip.makemytrip.pricing.controller;

import com.makemytrip.makemytrip.pricing.dto.BusQuoteRequest;
import com.makemytrip.makemytrip.pricing.dto.CabQuoteRequest;
import com.makemytrip.makemytrip.pricing.dto.DemoPricingConfigResponse;
import com.makemytrip.makemytrip.pricing.dto.FlightQuoteRequest;
import com.makemytrip.makemytrip.pricing.dto.HotelQuoteRequest;
import com.makemytrip.makemytrip.pricing.dto.PricingQuoteResponse;
import com.makemytrip.makemytrip.pricing.dto.RestaurantQuoteRequest;
import com.makemytrip.makemytrip.pricing.dto.TrainQuoteRequest;
import com.makemytrip.makemytrip.pricing.service.PricingEngineService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@Validated
@RequestMapping("/api/pricing")
public class PricingController {

    private final PricingEngineService pricingEngineService;

    public PricingController(PricingEngineService pricingEngineService) {
        this.pricingEngineService = pricingEngineService;
    }

    @GetMapping("/config")
    public ResponseEntity<DemoPricingConfigResponse> getConfig() {
        return ResponseEntity.ok(pricingEngineService.getConfigSummary());
    }

    @PostMapping("/flights/quote")
    public ResponseEntity<PricingQuoteResponse> quoteFlight(@Valid @RequestBody FlightQuoteRequest request) {
        return ResponseEntity.ok(pricingEngineService.quoteFlight(request));
    }

    @PostMapping("/trains/quote")
    public ResponseEntity<PricingQuoteResponse> quoteTrain(@Valid @RequestBody TrainQuoteRequest request) {
        return ResponseEntity.ok(pricingEngineService.quoteTrain(request));
    }

    @PostMapping("/buses/quote")
    public ResponseEntity<PricingQuoteResponse> quoteBus(@Valid @RequestBody BusQuoteRequest request) {
        return ResponseEntity.ok(pricingEngineService.quoteBus(request));
    }

    @PostMapping("/cabs/quote")
    public ResponseEntity<PricingQuoteResponse> quoteCab(@Valid @RequestBody CabQuoteRequest request) {
        return ResponseEntity.ok(pricingEngineService.quoteCab(request));
    }

    @PostMapping("/hotels/quote")
    public ResponseEntity<PricingQuoteResponse> quoteHotel(@Valid @RequestBody HotelQuoteRequest request) {
        return ResponseEntity.ok(pricingEngineService.quoteHotel(request));
    }

    @PostMapping("/restaurants/quote")
    public ResponseEntity<PricingQuoteResponse> quoteRestaurant(@Valid @RequestBody RestaurantQuoteRequest request) {
        return ResponseEntity.ok(pricingEngineService.quoteRestaurant(request));
    }
}

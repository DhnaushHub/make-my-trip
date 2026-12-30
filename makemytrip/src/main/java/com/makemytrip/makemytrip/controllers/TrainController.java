package com.makemytrip.makemytrip.controllers;

import com.makemytrip.makemytrip.models.Train;
import com.makemytrip.makemytrip.search.SearchFilterFactory;
import com.makemytrip.makemytrip.search.TravelSearchResponse;
import com.makemytrip.makemytrip.services.TrainService;
import jakarta.validation.constraints.Min;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@Validated
@RequestMapping("/api/trains")
public class TrainController {

    private final TrainService trainService;

    public TrainController(TrainService trainService) {
        this.trainService = trainService;
    }

    @GetMapping({"", "/search"})
    public ResponseEntity<TravelSearchResponse<Train>> searchTrains(
            @RequestParam(required = false, defaultValue = "") String source,
            @RequestParam(required = false, defaultValue = "") String destination,
            @RequestParam(required = false, defaultValue = "") String travelDate,
            @Min(1) @RequestParam(defaultValue = "1") int passengers,
            @RequestParam(required = false) Double minPrice,
            @RequestParam(required = false) Double maxPrice,
            @RequestParam(required = false, defaultValue = "") String travelClass,
            @RequestParam(required = false, defaultValue = "priceAsc") String sort,
            @Min(0) @RequestParam(defaultValue = "0") int page,
            @Min(1) @RequestParam(defaultValue = "25") int size
    ) {
        return ResponseEntity.ok(trainService.search(
                source,
                destination,
                travelDate,
                passengers,
                SearchFilterFactory.from(minPrice, maxPrice, travelClass, null, null, null, null, null, 1, sort),
                PageRequest.of(page, Math.min(size, 100))
        ));
    }

    @GetMapping("/{id}")
    public ResponseEntity<Train> getTrainById(@PathVariable String id) {
        return trainService.getTrainById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }
}

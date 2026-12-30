package com.makemytrip.makemytrip.controllers;

import com.makemytrip.makemytrip.controllers.dto.PublicCabListing;
import com.makemytrip.makemytrip.models.Cab;
import com.makemytrip.makemytrip.search.SearchFilterFactory;
import com.makemytrip.makemytrip.search.TravelSearchResponse;
import com.makemytrip.makemytrip.services.CabService;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import java.util.Optional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@Validated
@RequestMapping("/api/cabs")
public class CabController {

    private final CabService cabService;

    public CabController(CabService cabService) {
        this.cabService = cabService;
    }

    @GetMapping({"", "/search"})
    public ResponseEntity<TravelSearchResponse<PublicCabListing>> search(
            @RequestParam(required = false, defaultValue = "") String source,
            @RequestParam(required = false, defaultValue = "") String destination,
            @RequestParam(required = false, defaultValue = "") String travelDate,
            @Min(1) @Max(9) @RequestParam(defaultValue = "1") int passengers,
            @RequestParam(required = false) Double minPrice,
            @RequestParam(required = false) Double maxPrice,
            @RequestParam(required = false, defaultValue = "") String vehicleCategory,
            @RequestParam(required = false, defaultValue = "priceAsc") String sort,
            @Min(0) @RequestParam(defaultValue = "0") int page,
            @Min(1) @RequestParam(defaultValue = "25") int size
    ) {
        TravelSearchResponse<Cab> result = cabService.search(
                source,
                destination,
                travelDate,
                passengers,
                SearchFilterFactory.from(minPrice, maxPrice, null, null, vehicleCategory, null, null, null, 1, sort),
                PageRequest.of(page, Math.min(size, 100))
        );
        var publicItems = result.items().stream().map(PublicCabListing::from).toList();
        return ResponseEntity.ok(TravelSearchResponse.of(
                result.status(), publicItems, result.message(), result.provider(),
                result.page(), result.size(), result.total(), result.alternatives()
        ));
    }

    @GetMapping("/{id}")
    public ResponseEntity<Cab> getCabById(@PathVariable String id) {
        return cabService.getCabById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }
}

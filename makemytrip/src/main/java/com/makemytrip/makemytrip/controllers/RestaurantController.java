package com.makemytrip.makemytrip.controllers;

import com.makemytrip.makemytrip.models.Restaurant;
import com.makemytrip.makemytrip.search.SearchFilterFactory;
import com.makemytrip.makemytrip.search.TravelSearchResponse;
import com.makemytrip.makemytrip.services.RestaurantService;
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
@RequestMapping("/api/restaurants")
public class RestaurantController {

    private final RestaurantService restaurantService;

    public RestaurantController(RestaurantService restaurantService) {
        this.restaurantService = restaurantService;
    }

    @GetMapping("/search")
    public ResponseEntity<TravelSearchResponse<Restaurant>> search(
            @RequestParam(required = false, defaultValue = "") String location,
            @RequestParam(required = false, defaultValue = "") String cuisine,
            @RequestParam(required = false, defaultValue = "") String name,
            @RequestParam(required = false, defaultValue = "") String reservationDate,
            @Min(1) @RequestParam(defaultValue = "2") int guests,
            @RequestParam(required = false) Double minPrice,
            @RequestParam(required = false) Double maxPrice,
            @RequestParam(required = false) Double minRating,
            @RequestParam(required = false, defaultValue = "priceAsc") String sort,
            @Min(0) @RequestParam(defaultValue = "0") int page,
            @Min(1) @RequestParam(defaultValue = "25") int size
    ) {
        String cuisineOrName = cuisine.isBlank() ? name : cuisine;
        return ResponseEntity.ok(restaurantService.search(
                location,
                cuisineOrName,
                reservationDate,
                guests,
                SearchFilterFactory.from(minPrice, maxPrice, null, null, null, cuisineOrName, minRating, null, 1, sort),
                PageRequest.of(page, Math.min(size, 100))
        ));
    }

    @GetMapping("/{id}")
    public ResponseEntity<Restaurant> getById(@PathVariable String id) {
        return restaurantService.getById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }
}

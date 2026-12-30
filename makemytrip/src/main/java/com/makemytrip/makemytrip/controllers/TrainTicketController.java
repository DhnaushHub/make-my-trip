package com.makemytrip.makemytrip.controllers;

import com.makemytrip.makemytrip.models.TrainTicket;
import com.makemytrip.makemytrip.services.TrainTicketService;
import jakarta.validation.constraints.Min;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.validation.annotation.Validated;

import java.util.List;

@RestController
@Validated
@RequestMapping("/api/train-tickets")
@PreAuthorize("isAuthenticated()")
public class TrainTicketController {

    private final TrainTicketService trainTicketService;

    public TrainTicketController(TrainTicketService trainTicketService) {
        this.trainTicketService = trainTicketService;
    }

    @GetMapping
    public ResponseEntity<List<TrainTicket>> list(
            Authentication authentication,
            @Min(0) @RequestParam(defaultValue = "0") int page,
            @Min(1) @RequestParam(defaultValue = "25") int size
    ) {
        return ResponseEntity.ok(trainTicketService.findForUser(
                authentication.getName(),
                PageRequest.of(page, Math.min(size, 100))
        ));
    }

    @GetMapping("/{id}")
    public ResponseEntity<TrainTicket> get(@PathVariable String id, Authentication authentication) {
        return trainTicketService.findForUserById(id, authentication.getName())
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }
}

package com.makemytrip.makemytrip.controllers;

import org.bson.Document;
import org.springframework.dao.DataAccessException;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.http.ResponseEntity;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.LinkedHashMap;
import java.util.Map;

@RestController
public class RootController {

    private final MongoTemplate mongoTemplate;

    public RootController(MongoTemplate mongoTemplate) {
        this.mongoTemplate = mongoTemplate;
    }

    @GetMapping("/")
    public Map<String, String> home() {
        Map<String, String> response = new LinkedHashMap<>();
        response.put("application", "MakeMyTrip Backend");
        response.put("status", "running");
        response.put("login", "POST /user/login");
        response.put("signup", "POST /user/signup");
        return response;
    }

    @GetMapping("/api/health")
    public ResponseEntity<Map<String, Object>> health() {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("application", "MakeMyTrip Backend");
        body.put("status", "UP");
        return ResponseEntity.ok(body);
    }

    @GetMapping("/api/health/readiness")
    public ResponseEntity<Map<String, Object>> readiness() {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("application", "MakeMyTrip Backend");
        try {
            Document ping = mongoTemplate.executeCommand(new Document("ping", 1));
            Object result = ping == null ? null : ping.get("ok");
            boolean connected = result instanceof Number number && number.doubleValue() == 1.0;
            body.put("mongodb", connected ? "connected" : "unavailable");
            body.put("status", connected ? "UP" : "DOWN");
            return ResponseEntity.status(connected ? 200 : 503).body(body);
        } catch (DataAccessException exception) {
            body.put("mongodb", "unavailable");
            body.put("status", "DOWN");
            body.put("error", "Database connection is unavailable.");
            return ResponseEntity.status(503).body(body);
        }
    }
}

package com.makemytrip.makemytrip.models;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;

@Document(collection = "api_error_logs")
public class ApiErrorLog {

    @Id
    private String id;
    private String endpoint;
    private String method;
    private int statusCode;
    private String message;
    private String userId;
    private Instant createdAt;

    public ApiErrorLog() {
        this.createdAt = Instant.now();
    }

    public ApiErrorLog(String endpoint, String method, int statusCode, String message, String userId) {
        this.endpoint = endpoint;
        this.method = method;
        this.statusCode = statusCode;
        this.message = message;
        this.userId = userId;
        this.createdAt = Instant.now();
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getEndpoint() { return endpoint; }
    public void setEndpoint(String endpoint) { this.endpoint = endpoint; }
    public String getMethod() { return method; }
    public void setMethod(String method) { this.method = method; }
    public int getStatusCode() { return statusCode; }
    public void setStatusCode(int statusCode) { this.statusCode = statusCode; }
    public String getMessage() { return message; }
    public void setMessage(String message) { this.message = message; }
    public String getUserId() { return userId; }
    public void setUserId(String userId) { this.userId = userId; }
    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
}

package com.makemytrip.makemytrip.models;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDateTime;

@Document(collection = "rate_limits")
public class RateLimitEntry {

    @Id
    private String id;

    @Indexed(unique = true)
    private String key; // userId or clientIp + endpoint combination

    private int count;
    private long windowStartMillis;
    private int limit;
    private int windowSeconds;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    public RateLimitEntry() {
        this.createdAt = LocalDateTime.now();
        this.updatedAt = this.createdAt;
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getKey() { return key; }
    public void setKey(String key) { this.key = key; }
    public int getCount() { return count; }
    public void setCount(int count) { this.count = count; }
    public long getWindowStartMillis() { return windowStartMillis; }
    public void setWindowStartMillis(long windowStartMillis) { this.windowStartMillis = windowStartMillis; }
    public int getLimit() { return limit; }
    public void setLimit(int limit) { this.limit = limit; }
    public int getWindowSeconds() { return windowSeconds; }
    public void setWindowSeconds(int windowSeconds) { this.windowSeconds = windowSeconds; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
}

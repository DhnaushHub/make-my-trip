package com.makemytrip.makemytrip.models;

import org.springframework.data.annotation.Id;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.mongodb.core.index.CompoundIndex;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

import java.time.Instant;

@Document(collection = "flight")
@CompoundIndex(name = "flight_route_date_capacity", def = "{'from': 1, 'to': 1, 'scheduledDate': 1, 'availableSeats': 1}")
@CompoundIndex(name = "flight_active", def = "{'active': 1}")

public class Flight {
    @Id
    private String id;
    @Indexed(unique = true, sparse = true)
    private String demoRecordId;
    private String destinationId;
    @NotBlank @Size(max = 32) private String flightNo;
    @NotBlank @Size(max = 100)
    private String from;
    @NotBlank @Size(max = 100)
    private String to;
    @NotBlank @Size(max = 16)
    private String departureTime;
    @NotBlank @Size(max = 16)
    private String arrivalTime;
    @NotBlank @Size(max = 32)
    private String duration;
    @NotBlank @Size(max = 100)
    private String airline;
    // Date is required for an accurate inventory search. A flight with no
    // scheduled date is intentionally not returned for a dated search.
    @NotBlank @Size(max = 10)
    private String scheduledDate;
    @Positive private double price;
    @PositiveOrZero private int availableSeats;
    @Size(max = 32) private String cabinClass = "Economy";
    @Size(max = 40) private String stops = "Non-stop";
    @Size(max = 120) private String baggageInfo = "15 kg check-in · 7 kg cabin";
    private Integer baggageAllowanceKg;
    private boolean active = true;
    @Size(max = 32) private String dataSource = "DEMO_DATA";
    @CreatedDate private Instant createdAt;
    @LastModifiedDate private Instant updatedAt;

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getDemoRecordId() { return demoRecordId; }
    public void setDemoRecordId(String demoRecordId) { this.demoRecordId = demoRecordId; }
    public String getDestinationId() { return destinationId; }
    public void setDestinationId(String destinationId) { this.destinationId = destinationId; }
    public Integer getBaggageAllowanceKg() { return baggageAllowanceKg; }
    public void setBaggageAllowanceKg(Integer baggageAllowanceKg) { this.baggageAllowanceKg = baggageAllowanceKg; }

    public String getFlightNo() {
        return flightNo;
    }

    public void setFlightNo(String flightNo) {
        this.flightNo = flightNo;
    }

    public String getFrom() {
        return from;
    }

    public void setFrom(String from) {
        this.from = from;
    }

    public String getTo() {
        return to;
    }

    public void setTo(String to) {
        this.to = to;
    }

    public String getDepartureTime() {
        return departureTime;
    }

    public void setDepartureTime(String departureTime) {
        this.departureTime = departureTime;
    }

    public String getArrivalTime() {
        return arrivalTime;
    }

    public void setArrivalTime(String arrivalTime) {
        this.arrivalTime = arrivalTime;
    }

    public String getDuration() {
        return duration;
    }

    public void setDuration(String duration) {
        this.duration = duration;
    }

    public String getAirline() {
        return airline;
    }

    public void setAirline(String airline) {
        this.airline = airline;
    }

    public String getScheduledDate() {
        return scheduledDate;
    }

    public void setScheduledDate(String scheduledDate) {
        this.scheduledDate = scheduledDate;
    }

    public double getPrice() {
        return price;
    }

    public void setPrice(double price) {
        this.price = price;
    }

    public int getAvailableSeats() {
        return availableSeats;
    }

    public void setAvailableSeats(int availableSeats) {
        this.availableSeats = availableSeats;
    }

    public String getCabinClass() { return cabinClass; }
    public void setCabinClass(String cabinClass) { this.cabinClass = cabinClass; }
    public String getStops() { return stops; }
    public void setStops(String stops) { this.stops = stops; }
    public String getBaggageInfo() { return baggageInfo; }
    public void setBaggageInfo(String baggageInfo) { this.baggageInfo = baggageInfo; }
    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }
    public String getDataSource() { return dataSource; }
    public void setDataSource(String dataSource) { this.dataSource = dataSource; }

    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
}

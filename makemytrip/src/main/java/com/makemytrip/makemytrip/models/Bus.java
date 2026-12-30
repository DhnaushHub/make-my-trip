package com.makemytrip.makemytrip.models;

import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.mongodb.core.index.CompoundIndex;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;
import java.time.LocalDateTime;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

@Document(collection = "buses")
@CompoundIndex(name = "bus_route_departure_capacity", def = "{'source': 1, 'destination': 1, 'departureTime': 1, 'availableSeats': 1}")
@CompoundIndex(name = "bus_active", def = "{'active': 1}")
public class Bus {

    @Id
    private String id;
    @Indexed(unique = true, sparse = true)
    private String demoRecordId;
    private String destinationId;
    @NotBlank @Size(max = 100) private String operatorName;
    @Size(max = 40) private String busNumber;
    @NotBlank @Size(max = 100)
    private String source;
    @NotBlank @Size(max = 100)
    private String destination;
    @NotNull
    private LocalDateTime departureTime;
    private LocalDateTime arrivalTime;
    @NotBlank @Size(max = 100) private String busType; // AC Sleeper, Non-AC Sleeper, AC Seater, Volvo Multi-Axle
    @Positive private double price;
    @PositiveOrZero private int availableSeats;
    private int totalSeats = 36;
    private List<String> bookedSeats = new ArrayList<>();
    @Size(max = 120) private String boardingLocation;
    @Size(max = 120) private String droppingLocation;
    @Size(max = 32) private String duration;
    private String departureDateStr;
    private boolean active = true;
    @Size(max = 32) private String dataSource = "DEMO_DATA";
    @CreatedDate private Instant createdAt;
    @LastModifiedDate private Instant updatedAt;

    public Bus() {}

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getDemoRecordId() { return demoRecordId; }
    public void setDemoRecordId(String demoRecordId) { this.demoRecordId = demoRecordId; }
    public String getDestinationId() { return destinationId; }
    public void setDestinationId(String destinationId) { this.destinationId = destinationId; }
    public String getOperatorName() { return operatorName; }
    public void setOperatorName(String operatorName) { this.operatorName = operatorName; }
    public String getBusNumber() { return busNumber; }
    public void setBusNumber(String busNumber) { this.busNumber = busNumber; }
    public String getSource() { return source; }
    public void setSource(String source) { this.source = source; }
    public String getDestination() { return destination; }
    public void setDestination(String destination) { this.destination = destination; }
    public LocalDateTime getDepartureTime() { return departureTime; }
    public void setDepartureTime(LocalDateTime departureTime) { this.departureTime = departureTime; }
    public LocalDateTime getArrivalTime() { return arrivalTime; }
    public void setArrivalTime(LocalDateTime arrivalTime) { this.arrivalTime = arrivalTime; }
    public String getBusType() { return busType; }
    public void setBusType(String busType) { this.busType = busType; }
    public double getPrice() { return price; }
    public void setPrice(double price) { this.price = price; }
    public int getAvailableSeats() { return availableSeats; }
    public void setAvailableSeats(int availableSeats) { this.availableSeats = availableSeats; }
    public int getTotalSeats() { return totalSeats; }
    public void setTotalSeats(int totalSeats) { this.totalSeats = totalSeats; }
    public List<String> getBookedSeats() { return bookedSeats; }
    public void setBookedSeats(List<String> bookedSeats) { this.bookedSeats = bookedSeats; }
    public String getBoardingLocation() { return boardingLocation; }
    public void setBoardingLocation(String boardingLocation) { this.boardingLocation = boardingLocation; }
    public String getDroppingLocation() { return droppingLocation; }
    public void setDroppingLocation(String droppingLocation) { this.droppingLocation = droppingLocation; }
    public String getDuration() { return duration; }
    public void setDuration(String duration) { this.duration = duration; }
    public String getDepartureDateStr() { return departureDateStr; }
    public void setDepartureDateStr(String departureDateStr) { this.departureDateStr = departureDateStr; }
    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }
    public String getDataSource() { return dataSource; }
    public void setDataSource(String dataSource) { this.dataSource = dataSource; }
    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
}

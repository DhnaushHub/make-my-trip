package com.makemytrip.makemytrip.models;

import org.springframework.data.annotation.Id;
import org.springframework.data.annotation.CreatedDate;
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
import java.util.List;

@Document(collection = "trains")
@CompoundIndex(name = "train_route_departure_capacity", def = "{'source': 1, 'destination': 1, 'departureTime': 1, 'availableSeats': 1}")
@CompoundIndex(name = "train_active", def = "{'active': 1}")
public class Train {

    @Id
    private String id;
    @Indexed(unique = true, sparse = true)
    private String demoRecordId;
    private String destinationId;
    @NotBlank @Size(max = 32) private String trainNumber;
    @NotBlank @Size(max = 100) private String trainName;
    @NotBlank @Size(max = 100)
    private String source;
    @NotBlank @Size(max = 100)
    private String destination;
    @NotNull
    private LocalDateTime departureTime;
    @NotNull
    private LocalDateTime arrivalTime;
    @NotBlank @Size(max = 16) private String trainClass; // 1A, 2A, 3A, SL, CC
    @Positive private double price;
    @PositiveOrZero private int availableSeats;
    private String duration;
    private List<String> runningDays;
    private List<String> availableClasses;
    private Integer distanceKm;
    private String runningStatus;
    private String coach;
    private String departureDateStr;
    private boolean active = true;
    private String dataSource = "DEMO_DATA";
    @CreatedDate private Instant createdAt;
    @LastModifiedDate private Instant updatedAt;

    public Train() {}

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getDemoRecordId() { return demoRecordId; }
    public void setDemoRecordId(String demoRecordId) { this.demoRecordId = demoRecordId; }
    public String getDestinationId() { return destinationId; }
    public void setDestinationId(String destinationId) { this.destinationId = destinationId; }
    public String getCoach() { return coach; }
    public void setCoach(String coach) { this.coach = coach; }
    public String getDepartureDateStr() { return departureDateStr; }
    public void setDepartureDateStr(String departureDateStr) { this.departureDateStr = departureDateStr; }
    public String getTrainNumber() { return trainNumber; }
    public void setTrainNumber(String trainNumber) { this.trainNumber = trainNumber; }
    public String getTrainName() { return trainName; }
    public void setTrainName(String trainName) { this.trainName = trainName; }
    public String getSource() { return source; }
    public void setSource(String source) { this.source = source; }
    public String getDestination() { return destination; }
    public void setDestination(String destination) { this.destination = destination; }
    public LocalDateTime getDepartureTime() { return departureTime; }
    public void setDepartureTime(LocalDateTime departureTime) { this.departureTime = departureTime; }
    public LocalDateTime getArrivalTime() { return arrivalTime; }
    public void setArrivalTime(LocalDateTime arrivalTime) { this.arrivalTime = arrivalTime; }
    public String getTrainClass() { return trainClass; }
    public void setTrainClass(String trainClass) { this.trainClass = trainClass; }
    public double getPrice() { return price; }
    public void setPrice(double price) { this.price = price; }
    public int getAvailableSeats() { return availableSeats; }
    public void setAvailableSeats(int availableSeats) { this.availableSeats = availableSeats; }
    public String getDuration() { return duration; }
    public void setDuration(String duration) { this.duration = duration; }
    public List<String> getRunningDays() { return runningDays; }
    public void setRunningDays(List<String> runningDays) { this.runningDays = runningDays; }
    public List<String> getAvailableClasses() { return availableClasses; }
    public void setAvailableClasses(List<String> availableClasses) { this.availableClasses = availableClasses; }
    public Integer getDistanceKm() { return distanceKm; }
    public void setDistanceKm(Integer distanceKm) { this.distanceKm = distanceKm; }
    public String getRunningStatus() { return runningStatus; }
    public void setRunningStatus(String runningStatus) { this.runningStatus = runningStatus; }
    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }
    public String getDataSource() { return dataSource; }
    public void setDataSource(String dataSource) { this.dataSource = dataSource; }
    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
}

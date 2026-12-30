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

@Document(collection = "cabs")
@CompoundIndex(name = "cab_route_date_capacity", def = "{'source': 1, 'destination': 1, 'availableDate': 1, 'active': 1, 'availableSeats': 1}")
public class Cab {

    @Id
    private String id;
    @Indexed(unique = true, sparse = true)
    private String demoRecordId;
    private String destinationId;
    @NotBlank @Size(max = 100) private String providerName;
    @NotBlank @Size(max = 100)
    private String source;
    @NotBlank @Size(max = 100)
    private String destination;
    @NotBlank @Size(max = 100) private String vehicleType;
    @Size(max = 40) private String vehicleNumber;
    @Size(max = 100) private String driverName;
    @Size(max = 24) private String driverPhone;
    @NotBlank @Size(max = 10) private String availableDate;
    @Size(max = 16) private String pickupTime;
    @Positive private double price;
    private Double baseFare;
    private Double perKmRate;
    private Double waitingChargePerHour;
    @PositiveOrZero private int availableSeats;
    private boolean active;
    @Size(max = 40) private String category = "Sedan"; // Mini | Sedan | SUV | Premium | Electric
    private Integer etaMinutes;
    private Double distanceKm;
    private Integer estimatedDurationMinutes;
    @Size(max = 32) private String dataSource = "DEMO_DATA";
    @CreatedDate private Instant createdAt;
    @LastModifiedDate private Instant updatedAt;

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getDemoRecordId() { return demoRecordId; }
    public void setDemoRecordId(String demoRecordId) { this.demoRecordId = demoRecordId; }
    public String getDestinationId() { return destinationId; }
    public void setDestinationId(String destinationId) { this.destinationId = destinationId; }
    public String getProviderName() { return providerName; }
    public void setProviderName(String providerName) { this.providerName = providerName; }
    public String getSource() { return source; }
    public void setSource(String source) { this.source = source; }
    public String getDestination() { return destination; }
    public void setDestination(String destination) { this.destination = destination; }
    public String getVehicleType() { return vehicleType; }
    public void setVehicleType(String vehicleType) { this.vehicleType = vehicleType; }
    public String getVehicleNumber() { return vehicleNumber; }
    public void setVehicleNumber(String vehicleNumber) { this.vehicleNumber = vehicleNumber; }
    public String getDriverName() { return driverName; }
    public void setDriverName(String driverName) { this.driverName = driverName; }
    public String getDriverPhone() { return driverPhone; }
    public void setDriverPhone(String driverPhone) { this.driverPhone = driverPhone; }
    public String getAvailableDate() { return availableDate; }
    public void setAvailableDate(String availableDate) { this.availableDate = availableDate; }
    public String getPickupTime() { return pickupTime; }
    public void setPickupTime(String pickupTime) { this.pickupTime = pickupTime; }
    public double getPrice() { return price; }
    public void setPrice(double price) { this.price = price; }
    public Double getBaseFare() { return baseFare; }
    public void setBaseFare(Double baseFare) { this.baseFare = baseFare; }
    public Double getPerKmRate() { return perKmRate; }
    public void setPerKmRate(Double perKmRate) { this.perKmRate = perKmRate; }
    public Double getWaitingChargePerHour() { return waitingChargePerHour; }
    public void setWaitingChargePerHour(Double waitingChargePerHour) { this.waitingChargePerHour = waitingChargePerHour; }
    public int getAvailableSeats() { return availableSeats; }
    public void setAvailableSeats(int availableSeats) { this.availableSeats = availableSeats; }
    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }
    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }
    public Integer getEtaMinutes() { return etaMinutes; }
    public void setEtaMinutes(Integer etaMinutes) { this.etaMinutes = etaMinutes; }
    public Double getDistanceKm() { return distanceKm; }
    public void setDistanceKm(Double distanceKm) { this.distanceKm = distanceKm; }
    public Integer getEstimatedDurationMinutes() { return estimatedDurationMinutes; }
    public void setEstimatedDurationMinutes(Integer estimatedDurationMinutes) { this.estimatedDurationMinutes = estimatedDurationMinutes; }
    public String getDataSource() { return dataSource; }
    public void setDataSource(String dataSource) { this.dataSource = dataSource; }
    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
}

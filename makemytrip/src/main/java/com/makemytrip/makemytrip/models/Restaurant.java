package com.makemytrip.makemytrip.models;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.mongodb.core.index.CompoundIndex;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

@Document(collection = "restaurants")
@CompoundIndex(name = "restaurant_city_date", def = "{'city': 1, 'reservationDate': 1, 'restaurantName': 1}")
public class Restaurant {

    @Id
    private String id;
    @Indexed(unique = true, sparse = true)
    private String demoRecordId;
    private String destinationId;
    @NotBlank @Size(max = 140) private String restaurantName;
    @NotBlank @Size(max = 100) private String city;
    @Size(max = 200) private String address;
    @Size(max = 80) private String cuisine;
    @Size(max = 80) private String openingHours;
    @Size(max = 32) private String priceCategory;
    private Double sampleRating;
    @Size(max = 16) private String reservationDate;
    @Size(max = 16) private String reservationTime;
    private List<String> availableTimeSlots = new ArrayList<>();
    private List<String> tableNumbers = new ArrayList<>();
    private List<String> reservedSlots = new ArrayList<>(); // "YYYY-MM-DD|HH:mm|T1"
    @Positive private int maxGuests = 8;
    private Double reservationFee; // null unless explicitly configured in dataset
    private String reservationChargeRule;
    @Size(max = 80) private String occasion;
    @Size(max = 500) private String imageUrl;
    @Size(max = 200) private String imageSource;
    private boolean active = true;
    @Size(max = 32) private String dataSource = "DEMO_DATA";
    private Integer availableTables;
    private Double priceRangeMin;
    private Double priceRangeMax;
    @CreatedDate private Instant createdAt;
    @LastModifiedDate private Instant updatedAt;

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getDemoRecordId() { return demoRecordId; }
    public void setDemoRecordId(String demoRecordId) { this.demoRecordId = demoRecordId; }
    public String getDestinationId() { return destinationId; }
    public void setDestinationId(String destinationId) { this.destinationId = destinationId; }
    public String getRestaurantName() { return restaurantName; }
    public void setRestaurantName(String restaurantName) { this.restaurantName = restaurantName; }
    public String getCity() { return city; }
    public void setCity(String city) { this.city = city; }
    public String getAddress() { return address; }
    public void setAddress(String address) { this.address = address; }
    public String getCuisine() { return cuisine; }
    public void setCuisine(String cuisine) { this.cuisine = cuisine; }
    public String getOpeningHours() { return openingHours; }
    public void setOpeningHours(String openingHours) { this.openingHours = openingHours; }
    public String getPriceCategory() { return priceCategory; }
    public void setPriceCategory(String priceCategory) { this.priceCategory = priceCategory; }
    public Double getSampleRating() { return sampleRating; }
    public void setSampleRating(Double sampleRating) { this.sampleRating = sampleRating; }
    public String getReservationDate() { return reservationDate; }
    public void setReservationDate(String reservationDate) { this.reservationDate = reservationDate; }
    public String getReservationTime() { return reservationTime; }
    public void setReservationTime(String reservationTime) { this.reservationTime = reservationTime; }
    public List<String> getAvailableTimeSlots() { return availableTimeSlots; }
    public void setAvailableTimeSlots(List<String> availableTimeSlots) { this.availableTimeSlots = availableTimeSlots; }
    public List<String> getTableNumbers() { return tableNumbers; }
    public void setTableNumbers(List<String> tableNumbers) { this.tableNumbers = tableNumbers; }
    public List<String> getReservedSlots() { return reservedSlots; }
    public void setReservedSlots(List<String> reservedSlots) { this.reservedSlots = reservedSlots; }
    public int getMaxGuests() { return maxGuests; }
    public void setMaxGuests(int maxGuests) { this.maxGuests = maxGuests; }
    public Double getReservationFee() { return reservationFee; }
    public void setReservationFee(Double reservationFee) { this.reservationFee = reservationFee; }
    public Double getReservationCharge() { return reservationFee; }
    public void setReservationCharge(Double reservationCharge) { this.reservationFee = reservationCharge; }
    public String getReservationChargeRule() { return reservationChargeRule; }
    public void setReservationChargeRule(String reservationChargeRule) { this.reservationChargeRule = reservationChargeRule; }
    public String getOccasion() { return occasion; }
    public void setOccasion(String occasion) { this.occasion = occasion; }
    public String getImageUrl() { return imageUrl; }
    public void setImageUrl(String imageUrl) { this.imageUrl = imageUrl; }
    public String getImageSource() { return imageSource; }
    public void setImageSource(String imageSource) { this.imageSource = imageSource; }
    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }
    public String getName() { return restaurantName; }
    public void setName(String name) { this.restaurantName = name; }
    public String getLocation() { return city; }
    public void setLocation(String location) { this.city = location; }
    public int getGuestCapacity() { return maxGuests; }
    public void setGuestCapacity(int guestCapacity) { this.maxGuests = guestCapacity; }
    public Double getRating() { return sampleRating; }
    public void setRating(Double rating) { this.sampleRating = rating; }
    public List<String> getReservationTimes() { return availableTimeSlots; }
    public void setReservationTimes(List<String> reservationTimes) {
        this.availableTimeSlots = reservationTimes != null ? reservationTimes : new ArrayList<>();
    }
    public Integer getAvailableTables() { return availableTables; }
    public void setAvailableTables(Integer availableTables) { this.availableTables = availableTables; }
    public Double getPriceRangeMin() { return priceRangeMin; }
    public void setPriceRangeMin(Double priceRangeMin) { this.priceRangeMin = priceRangeMin; }
    public Double getPriceRangeMax() { return priceRangeMax; }
    public void setPriceRangeMax(Double priceRangeMax) { this.priceRangeMax = priceRangeMax; }
    public String getDataSource() { return dataSource; }
    public void setDataSource(String dataSource) { this.dataSource = dataSource; }
    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
}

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
import java.util.List;

@Document(collection = "hotels")
@CompoundIndex(name = "hotel_location_stay_capacity", def = "{'location': 1, 'checkInDate': 1, 'checkOutDate': 1, 'maxGuests': 1, 'availableRooms': 1}")
@CompoundIndex(name = "hotel_active", def = "{'active': 1}")
public class Hotel {
    @Id
    private String id;
    @Indexed(unique = true, sparse = true)
    private String demoRecordId;
    private String destinationId;
    @NotBlank @Size(max = 160) private String hotelName;
    @NotBlank @Size(max = 100)
    private String location;
    @Size(max = 240) private String address;
    @Size(max = 80) private String propertyType;
    @Size(max = 600) private String description;
    @NotBlank @Size(max = 10)
    private String checkInDate;
    @NotBlank @Size(max = 10)
    private String checkOutDate;
    private String checkInTime;
    private String checkOutTime;

    @Positive private double pricePerNight;
    @PositiveOrZero private int availableRooms;
    @PositiveOrZero private int maxGuests;
    @Size(max = 2_000) private String amenities;
    private Integer starRating;
    private Double rating;
    private Integer reviewCount;
    @Size(max = 80) private String district;
    @Size(max = 80) private String state;
    private Double latitude;
    private Double longitude;
    @Size(max = 500) private String imageUrl;
    @Size(max = 240) private String imageSource;
    private List<RoomTypeOption> roomTypes;
    private List<ExtraOption> supportedExtras;
    private boolean active = true;
    @Size(max = 32) private String dataSource = "DEMO_DATA";
    @CreatedDate private Instant createdAt;
    @LastModifiedDate private Instant updatedAt;

    public static class ExtraOption {
        private String code;
        private String label;
        private double price;
        private boolean perNight;

        public String getCode() { return code; }
        public void setCode(String code) { this.code = code; }
        public String getLabel() { return label; }
        public void setLabel(String label) { this.label = label; }
        public double getPrice() { return price; }
        public void setPrice(double price) { this.price = price; }
        public boolean isPerNight() { return perNight; }
        public void setPerNight(boolean perNight) { this.perNight = perNight; }
    }

    public static class RoomTypeOption {
        private String roomTypeId;
        private String roomType;
        private double pricePerNightINR;
        private Integer maxGuests;
        private int totalRooms;
        private int availableRoomsDemo;
        private String bedType;
        private String view;
        private String mealPlan;

        public String getRoomTypeId() { return roomTypeId; }
        public void setRoomTypeId(String roomTypeId) { this.roomTypeId = roomTypeId; }
        public String getRoomType() { return roomType; }
        public void setRoomType(String roomType) { this.roomType = roomType; }
        public double getPricePerNightINR() { return pricePerNightINR; }
        public double getPricePerNight() { return pricePerNightINR; }
        public void setPricePerNightINR(double pricePerNightINR) { this.pricePerNightINR = pricePerNightINR; }
        public void setPricePerNight(double pricePerNight) { this.pricePerNightINR = pricePerNight; }
        public Integer getMaxGuests() { return maxGuests; }
        public void setMaxGuests(Integer maxGuests) { this.maxGuests = maxGuests; }
        public int getTotalRooms() { return totalRooms; }
        public void setTotalRooms(int totalRooms) { this.totalRooms = totalRooms; }
        public int getAvailableRoomsDemo() { return availableRoomsDemo; }
        public int getAvailableRooms() { return availableRoomsDemo; }
        public void setAvailableRoomsDemo(int availableRoomsDemo) { this.availableRoomsDemo = availableRoomsDemo; }
        public void setAvailableRooms(int availableRooms) { this.availableRoomsDemo = availableRooms; }
        public String getBedType() { return bedType; }
        public void setBedType(String bedType) { this.bedType = bedType; }
        public String getView() { return view; }
        public void setView(String view) { this.view = view; }
        public String getMealPlan() { return mealPlan; }
        public void setMealPlan(String mealPlan) { this.mealPlan = mealPlan; }
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getDemoRecordId() { return demoRecordId; }
    public void setDemoRecordId(String demoRecordId) { this.demoRecordId = demoRecordId; }
    public String getDestinationId() { return destinationId; }
    public void setDestinationId(String destinationId) { this.destinationId = destinationId; }
    public String getHotelName() { return hotelName; }
    public void setHotelName(String hotelName) { this.hotelName = hotelName; }
    public String getLocation() { return location; }
    public void setLocation(String location) { this.location = location; }
    public String getAddress() { return address; }
    public void setAddress(String address) { this.address = address; }
    public String getPropertyType() { return propertyType; }
    public void setPropertyType(String propertyType) { this.propertyType = propertyType; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public String getCheckInDate() { return checkInDate; }
    public void setCheckInDate(String checkInDate) { this.checkInDate = checkInDate; }
    public String getCheckOutDate() { return checkOutDate; }
    public void setCheckOutDate(String checkOutDate) { this.checkOutDate = checkOutDate; }
    public String getCheckInTime() { return checkInTime; }
    public void setCheckInTime(String checkInTime) { this.checkInTime = checkInTime; }
    public String getCheckOutTime() { return checkOutTime; }
    public void setCheckOutTime(String checkOutTime) { this.checkOutTime = checkOutTime; }
    public double getPricePerNight() { return pricePerNight; }
    public void setPricePerNight(double pricePerNight) { this.pricePerNight = pricePerNight; }
    public int getAvailableRooms() { return availableRooms; }
    public void setAvailableRooms(int availableRooms) { this.availableRooms = availableRooms; }
    public int getMaxGuests() { return maxGuests; }
    public void setMaxGuests(int maxGuests) { this.maxGuests = maxGuests; }
    public String getAmenities() { return amenities; }
    public void setAmenities(String amenities) { this.amenities = amenities; }
    public Integer getStarRating() { return starRating; }
    public void setStarRating(Integer starRating) { this.starRating = starRating; }
    public Double getRating() { return rating; }
    public void setRating(Double rating) { this.rating = rating; }
    public Integer getReviewCount() { return reviewCount; }
    public void setReviewCount(Integer reviewCount) { this.reviewCount = reviewCount; }
    public String getDistrict() { return district; }
    public void setDistrict(String district) { this.district = district; }
    public String getState() { return state; }
    public void setState(String state) { this.state = state; }
    public Double getLatitude() { return latitude; }
    public void setLatitude(Double latitude) { this.latitude = latitude; }
    public Double getLongitude() { return longitude; }
    public void setLongitude(Double longitude) { this.longitude = longitude; }
    public String getImageUrl() { return imageUrl; }
    public void setImageUrl(String imageUrl) { this.imageUrl = imageUrl; }
    public String getImageSource() { return imageSource; }
    public void setImageSource(String imageSource) { this.imageSource = imageSource; }
    public List<RoomTypeOption> getRoomTypes() { return roomTypes; }
    public void setRoomTypes(List<RoomTypeOption> roomTypes) { this.roomTypes = roomTypes; }
    public List<ExtraOption> getSupportedExtras() { return supportedExtras; }
    public void setSupportedExtras(List<ExtraOption> supportedExtras) { this.supportedExtras = supportedExtras; }
    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }
    public String getDataSource() { return dataSource; }
    public void setDataSource(String dataSource) { this.dataSource = dataSource; }
    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
}

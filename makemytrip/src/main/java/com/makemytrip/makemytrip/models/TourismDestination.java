package com.makemytrip.makemytrip.models;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.geo.GeoJsonPoint;
import org.springframework.data.mongodb.core.index.CompoundIndex;
import org.springframework.data.mongodb.core.index.GeoSpatialIndexed;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;
import java.util.List;

@Document(collection = "destinations")
@CompoundIndex(name = "dest_state_district_cat", def = "{'state': 1, 'district': 1, 'category': 1}")
public class TourismDestination {

    @Id
    private String id;

    @Indexed(unique = true, sparse = true)
    private String destinationCode;

    @NotBlank @Size(max = 120)
    private String name;

    @Size(max = 80)
    private String country = "India";

    @Indexed
    @NotBlank @Size(max = 80)
    private String state;

    @Indexed
    @NotBlank @Size(max = 80)
    private String district;

    @Size(max = 100)
    private String townOrVillage;

    @NotBlank @Size(max = 40)
    private String category; // TEMPLE, BEACH, WATERFALL, HILL_STATION, HISTORICAL, PARK, MUSEUM, CULTURAL, FOOD, SHOPPING, HOTEL, ATTRACTION

    @Size(max = 1200)
    private String description;

    @Size(max = 120)
    private String bestSeason;

    private List<String> popularAttractions;

    private Double latitude;
    private Double longitude;

    @GeoSpatialIndexed
    private GeoJsonPoint location;

    @Size(max = 600)
    private String imageUrl;

    @Size(max = 120)
    private String imageSource;

    private boolean verified;
    private boolean popular;
    private boolean active = true;
    private String nearbyHub;
    private List<String> tags;
    private Instant createdAt;
    private Instant updatedAt;

    public TourismDestination() {
        this.createdAt = Instant.now();
        this.updatedAt = this.createdAt;
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getDestinationCode() { return destinationCode; }
    public void setDestinationCode(String destinationCode) { this.destinationCode = destinationCode; }
    public String getCountry() { return country; }
    public void setCountry(String country) { this.country = country; }
    public String getBestSeason() { return bestSeason; }
    public void setBestSeason(String bestSeason) { this.bestSeason = bestSeason; }
    public List<String> getPopularAttractions() { return popularAttractions; }
    public void setPopularAttractions(List<String> popularAttractions) { this.popularAttractions = popularAttractions; }
    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getState() { return state; }
    public void setState(String state) { this.state = state; }
    public String getDistrict() { return district; }
    public void setDistrict(String district) { this.district = district; }
    public String getTownOrVillage() { return townOrVillage; }
    public void setTownOrVillage(String townOrVillage) { this.townOrVillage = townOrVillage; }
    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public Double getLatitude() { return latitude; }
    public void setLatitude(Double latitude) { this.latitude = latitude; }
    public Double getLongitude() { return longitude; }
    public void setLongitude(Double longitude) { this.longitude = longitude; }
    public GeoJsonPoint getLocation() { return location; }
    public void setLocation(GeoJsonPoint location) { this.location = location; }
    public String getImageUrl() { return imageUrl; }
    public void setImageUrl(String imageUrl) { this.imageUrl = imageUrl; }
    public String getImageSource() { return imageSource; }
    public void setImageSource(String imageSource) { this.imageSource = imageSource; }
    public boolean isVerified() { return verified; }
    public void setVerified(boolean verified) { this.verified = verified; }
    public boolean isPopular() { return popular; }
    public void setPopular(boolean popular) { this.popular = popular; }
    public String getNearbyHub() { return nearbyHub; }
    public void setNearbyHub(String nearbyHub) { this.nearbyHub = nearbyHub; }
    public List<String> getTags() { return tags; }
    public void setTags(List<String> tags) { this.tags = tags; }
    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
}

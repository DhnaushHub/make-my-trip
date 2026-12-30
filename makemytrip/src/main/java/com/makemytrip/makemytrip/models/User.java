package com.makemytrip.makemytrip.models;

import java.time.Instant;
import java.util.List;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.fasterxml.jackson.annotation.JsonIgnore;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.annotation.Transient;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

@Document(collection = "user")
public class User {

    @Id
    private String id;

    @NotBlank(message = "Name is required")
    @Size(max = 100, message = "Name is too long")
    private String name;

    @Indexed(unique = true)
    @NotBlank(message = "Email is required")
    @Email(message = "Email is not valid")
    @Size(max = 254, message = "Email is too long")
    private String email;

    // WRITE_ONLY -> the hash is accepted on input but is never serialized
    // back out to a client, so it can never leak through any response.
    @JsonProperty(access = JsonProperty.Access.WRITE_ONLY)
    @NotBlank(message = "Password is required")
    @Size(min = 10, max = 72, message = "Password must be between 10 and 72 characters")
    private String password;

    // Client input is intentionally IGNORED for this field during signup
    // (see UserServices#signup) so a caller cannot self-grant an elevated
    // role such as ADMIN. Kept here only so it can be returned on reads.
    private String roll;

    @Size(max = 8, message = "Country code is too long")
    private String countryCode = "+91";

    @NotBlank(message = "Phone number is required")
    @Pattern(regexp = "^[0-9]{10}$", message = "Phone number must be exactly 10 digits")
    private String phone;

    @Size(max = 80)
    private String country;

    @Size(max = 80)
    private String state;

    @Size(max = 80)
    private String district;

    @Size(max = 100)
    private String cityOrVillage;

    private boolean locationConsent;
    private Double latitude;
    private Double longitude;

    @Size(max = 40)
    private String preferredLanguage = "English";

    private List<String> travelPreferences;

    private boolean emailVerified;
    private boolean mobileVerified;

    // Nullable legacy storage is treated as active for users created before this field existed.
    private Boolean active = true;

    @CreatedDate
    private Instant createdAt;

    @LastModifiedDate
    private Instant updatedAt;

    @Transient
    @JsonIgnore
    private List<Booking> bookings;

    public User() {
    }

    public User(
            String id,
            String name,
            String email,
            String password,
            String roll,
            String phone,
            List<Booking> booking
    ) {
        this.id = id;
        this.name = name;
        this.email = email;
        this.password = password;
        this.roll = roll;
        this.phone = phone;
        this.bookings = booking;
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public String getPassword() { return password; }
    public void setPassword(String password) { this.password = password; }

    public String getRoll() { return roll; }
    public void setRoll(String roll) { this.roll = roll; }

    public String getCountryCode() { return countryCode; }
    public void setCountryCode(String countryCode) { this.countryCode = countryCode; }

    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }

    public String getCountry() { return country; }
    public void setCountry(String country) { this.country = country; }

    public String getState() { return state; }
    public void setState(String state) { this.state = state; }

    public String getDistrict() { return district; }
    public void setDistrict(String district) { this.district = district; }

    public String getCityOrVillage() { return cityOrVillage; }
    public void setCityOrVillage(String cityOrVillage) { this.cityOrVillage = cityOrVillage; }

    public boolean isLocationConsent() { return locationConsent; }
    public void setLocationConsent(boolean locationConsent) { this.locationConsent = locationConsent; }

    public Double getLatitude() { return latitude; }
    public void setLatitude(Double latitude) { this.latitude = latitude; }

    public Double getLongitude() { return longitude; }
    public void setLongitude(Double longitude) { this.longitude = longitude; }

    public String getPreferredLanguage() { return preferredLanguage; }
    public void setPreferredLanguage(String preferredLanguage) { this.preferredLanguage = preferredLanguage; }

    public List<String> getTravelPreferences() { return travelPreferences; }
    public void setTravelPreferences(List<String> travelPreferences) { this.travelPreferences = travelPreferences; }

    public boolean isEmailVerified() { return emailVerified; }
    public void setEmailVerified(boolean emailVerified) { this.emailVerified = emailVerified; }

    public boolean isMobileVerified() { return mobileVerified; }
    public void setMobileVerified(boolean mobileVerified) { this.mobileVerified = mobileVerified; }

    public boolean isActive() { return active == null || active; }
    public void setActive(Boolean active) { this.active = active; }

    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }

    public Instant getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }

    public List<Booking> getBookings() { return bookings; }
    public void setBookings(List<Booking> bookings) { this.bookings = bookings; }

    @Override
    public String toString() {
        return "User{" +
                "id='" + id + '\'' +
                ", name='" + name + '\'' +
                ", email='" + email + '\'' +
                ", roll='" + roll + '\'' +
                ", phone='" + phone + '\'' +
                ", state='" + state + '\'' +
                ", district='" + district + '\'' +
                '}';
    }
}

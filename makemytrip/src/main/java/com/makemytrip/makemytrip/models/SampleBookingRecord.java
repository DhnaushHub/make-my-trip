package com.makemytrip.makemytrip.models;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;
import java.util.Map;

/**
 * Preserves raw imported historical/completed/cancelled sample booking records
 * separately from live bookable service inventory.
 */
@Document(collection = "sample_booking_records")
public class SampleBookingRecord {

    @Id
    private String id;

    @Indexed(unique = true)
    private String bookingId;

    private String serviceType; // FLIGHT, TRAIN, BUS, CAB, RESTAURANT
    private String bookingStatus;
    private String paymentStatus;
    private String serviceDate;
    private boolean eligibleForInventory;
    private Map<String, Object> payload;
    private Instant importedAt;

    public SampleBookingRecord() {
        this.importedAt = Instant.now();
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getBookingId() { return bookingId; }
    public void setBookingId(String bookingId) { this.bookingId = bookingId; }
    public String getServiceType() { return serviceType; }
    public void setServiceType(String serviceType) { this.serviceType = serviceType; }
    public String getBookingStatus() { return bookingStatus; }
    public void setBookingStatus(String bookingStatus) { this.bookingStatus = bookingStatus; }
    public String getPaymentStatus() { return paymentStatus; }
    public void setPaymentStatus(String paymentStatus) { this.paymentStatus = paymentStatus; }
    public String getServiceDate() { return serviceDate; }
    public void setServiceDate(String serviceDate) { this.serviceDate = serviceDate; }
    public boolean isEligibleForInventory() { return eligibleForInventory; }
    public void setEligibleForInventory(boolean eligibleForInventory) { this.eligibleForInventory = eligibleForInventory; }
    public Map<String, Object> getPayload() { return payload; }
    public void setPayload(Map<String, Object> payload) { this.payload = payload; }
    public Instant getImportedAt() { return importedAt; }
    public void setImportedAt(Instant importedAt) { this.importedAt = importedAt; }
}

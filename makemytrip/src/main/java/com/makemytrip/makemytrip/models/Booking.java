package com.makemytrip.makemytrip.models;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.CompoundIndex;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.LocalDateTime;
import java.util.List;

@Document(collection = "bookings")
@CompoundIndex(name = "bookings_user_created", def = "{'userId': 1, 'createdAt': -1}")
public class Booking {

    @Id
    private String id;
    @Indexed
    private String userId;
    @NotBlank
    @Pattern(regexp = "FLIGHT|HOTEL|TRAIN|BUS|CAB|RESTAURANT|HOLIDAY")
    private String bookingType; // FLIGHT, HOTEL, BUS, TRAIN, CAB, HOLIDAY
    @NotBlank
    @Size(max = 100)
    private String referenceId; // ID of the specific flight, hotel, etc.
    @Size(max = 100)
    private String origin;
    @NotBlank
    @Size(max = 100)
    private String destination;
    @NotBlank
    @Size(max = 32)
    private String travelDate;
    @Size(max = 32)
    private String checkOutDate;
    @Min(1)
    @Max(9)
    private int passengers;
    private double price;
    private String status; // REQUESTED, PENDING, CONFIRMED, DEMO_CONFIRMED, CANCELLED, COMPLETED
    @Indexed(unique = true, sparse = true)
    private String bookingReference;
    @Size(max = 100)
    private String seatOrRoom;
    @Size(max = 100)
    private String leadPassengerName;
    private List<String> passengerNames;
    @Size(max = 40)
    private String travelClass;
    @Size(max = 32)
    private String promoCode;
    @Size(max = 160)
    private String title;
    private String paymentStatus = "UNPAID"; // UNPAID | INITIATED | VERIFIED | DEMO_VERIFIED | FAILED | REFUND_PENDING | REFUNDED
    private String paymentId;
    private String cancellationReason;
    private Double cancellationCharge;
    private Double refundAmount;
    private String refundStatus;
    private LocalDateTime cancellationDate;
    private String roomTypeId;
    private String roomTypeName;
    private Integer roomsBooked;
    private Integer adults;
    private Integer children;
    private Integer infants;
    private String reservationTime;
    private String tableNumber;
    private String occasion;
    private String specialRequest;
    private String pnrDemo;
    private List<String> selectedSeats;
    private String driverName;
    private String driverPhone;
    private String vehicleNumber;
    private Double distanceKm;
    private Integer estimatedDurationMinutes;
    private Double baseAmount;
    private Double taxAmount;
    private Double feeAmount;
    private Double addonAmount;
    private String currency = "INR";
    private String dataSource = "DEMO_DATA"; // DEMO_DATA | STORED_CATALOG | LIVE_PROVIDER
    private Double chargesAmount;
    private Double extrasAmount;
    private String pricingStatus;
    private Integer rooms;
    @Indexed
    private String qrToken; // DEPRECATED: Raw token (to be removed after migration)
    @Indexed
    private String qrTokenHash; // SHA-256 hash of the verification token (secure storage)
    @Indexed
    private Boolean qrValid = true; // Whether QR token is still valid
    private LocalDateTime qrGeneratedAt;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    public Booking() {
        this.createdAt = LocalDateTime.now();
        this.updatedAt = this.createdAt;
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getUserId() { return userId; }
    public void setUserId(String userId) { this.userId = userId; }
    public String getBookingType() { return bookingType; }
    public void setBookingType(String bookingType) { this.bookingType = bookingType; }
    public String getReferenceId() { return referenceId; }
    public void setReferenceId(String referenceId) { this.referenceId = referenceId; }
    public String getDestination() { return destination; }
    public void setDestination(String destination) { this.destination = destination; }
    public String getTravelDate() { return travelDate; }
    public void setTravelDate(String travelDate) { this.travelDate = travelDate; }
    public String getCheckOutDate() { return checkOutDate; }
    public void setCheckOutDate(String checkOutDate) { this.checkOutDate = checkOutDate; }
    public int getPassengers() { return passengers; }
    public void setPassengers(int passengers) { this.passengers = passengers; }
    public double getPrice() { return price; }
    public void setPrice(double price) { this.price = price; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public String getBookingReference() { return bookingReference; }
    public void setBookingReference(String bookingReference) { this.bookingReference = bookingReference; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
    public String getOrigin() { return origin; }
    public void setOrigin(String origin) { this.origin = origin; }
    public String getSeatOrRoom() { return seatOrRoom; }
    public void setSeatOrRoom(String seatOrRoom) { this.seatOrRoom = seatOrRoom; }
    public String getLeadPassengerName() { return leadPassengerName; }
    public void setLeadPassengerName(String leadPassengerName) { this.leadPassengerName = leadPassengerName; }
    public List<String> getPassengerNames() { return passengerNames; }
    public void setPassengerNames(List<String> passengerNames) { this.passengerNames = passengerNames; }
    public String getTravelClass() { return travelClass; }
    public void setTravelClass(String travelClass) { this.travelClass = travelClass; }
    public String getPromoCode() { return promoCode; }
    public void setPromoCode(String promoCode) { this.promoCode = promoCode; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getPaymentStatus() { return paymentStatus; }
    public void setPaymentStatus(String paymentStatus) { this.paymentStatus = paymentStatus; }
    public String getPaymentId() { return paymentId; }
    public void setPaymentId(String paymentId) { this.paymentId = paymentId; }
    public String getCancellationReason() { return cancellationReason; }
    public void setCancellationReason(String cancellationReason) { this.cancellationReason = cancellationReason; }
    public Double getRefundAmount() { return refundAmount; }
    public void setRefundAmount(Double refundAmount) { this.refundAmount = refundAmount; }
    public String getRefundStatus() { return refundStatus; }
    public void setRefundStatus(String refundStatus) { this.refundStatus = refundStatus; }
    public Double getCancellationCharge() { return cancellationCharge; }
    public void setCancellationCharge(Double cancellationCharge) { this.cancellationCharge = cancellationCharge; }
    public LocalDateTime getCancellationDate() { return cancellationDate; }
    public void setCancellationDate(LocalDateTime cancellationDate) { this.cancellationDate = cancellationDate; }
    public String getRoomTypeId() { return roomTypeId; }
    public void setRoomTypeId(String roomTypeId) { this.roomTypeId = roomTypeId; }
    public String getRoomTypeName() { return roomTypeName; }
    public void setRoomTypeName(String roomTypeName) { this.roomTypeName = roomTypeName; }
    public Integer getRoomsBooked() { return roomsBooked; }
    public void setRoomsBooked(Integer roomsBooked) { this.roomsBooked = roomsBooked; }
    public Integer getAdults() { return adults; }
    public void setAdults(Integer adults) { this.adults = adults; }
    public Integer getChildren() { return children; }
    public void setChildren(Integer children) { this.children = children; }
    public Integer getInfants() { return infants; }
    public void setInfants(Integer infants) { this.infants = infants; }
    public String getReservationTime() { return reservationTime; }
    public void setReservationTime(String reservationTime) { this.reservationTime = reservationTime; }
    public String getTableNumber() { return tableNumber; }
    public void setTableNumber(String tableNumber) { this.tableNumber = tableNumber; }
    public String getOccasion() { return occasion; }
    public void setOccasion(String occasion) { this.occasion = occasion; }
    public String getSpecialRequest() { return specialRequest; }
    public void setSpecialRequest(String specialRequest) { this.specialRequest = specialRequest; }
    public String getPnrDemo() { return pnrDemo; }
    public void setPnrDemo(String pnrDemo) { this.pnrDemo = pnrDemo; }
    public List<String> getSelectedSeats() { return selectedSeats; }
    public void setSelectedSeats(List<String> selectedSeats) { this.selectedSeats = selectedSeats; }
    public String getDriverName() { return driverName; }
    public void setDriverName(String driverName) { this.driverName = driverName; }
    public String getDriverPhone() { return driverPhone; }
    public void setDriverPhone(String driverPhone) { this.driverPhone = driverPhone; }
    public String getVehicleNumber() { return vehicleNumber; }
    public void setVehicleNumber(String vehicleNumber) { this.vehicleNumber = vehicleNumber; }
    public Double getDistanceKm() { return distanceKm; }
    public void setDistanceKm(Double distanceKm) { this.distanceKm = distanceKm; }
    public Integer getEstimatedDurationMinutes() { return estimatedDurationMinutes; }
    public void setEstimatedDurationMinutes(Integer estimatedDurationMinutes) { this.estimatedDurationMinutes = estimatedDurationMinutes; }
    public Double getBaseAmount() { return baseAmount; }
    public void setBaseAmount(Double baseAmount) { this.baseAmount = baseAmount; }
    public Double getTaxAmount() { return taxAmount; }
    public void setTaxAmount(Double taxAmount) { this.taxAmount = taxAmount; }
    public Double getFeeAmount() { return feeAmount; }
    public void setFeeAmount(Double feeAmount) { this.feeAmount = feeAmount; }
    public Double getAddonAmount() { return addonAmount; }
    public void setAddonAmount(Double addonAmount) { this.addonAmount = addonAmount; }
    public String getCurrency() { return currency; }
    public void setCurrency(String currency) { this.currency = currency; }
    public String getDataSource() { return dataSource; }
    public void setDataSource(String dataSource) { this.dataSource = dataSource; }
    public Double getChargesAmount() { return chargesAmount; }
    public void setChargesAmount(Double chargesAmount) { this.chargesAmount = chargesAmount; }
    public Double getExtrasAmount() { return extrasAmount; }
    public void setExtrasAmount(Double extrasAmount) { this.extrasAmount = extrasAmount; }
    public String getPricingStatus() { return pricingStatus; }
    public void setPricingStatus(String pricingStatus) { this.pricingStatus = pricingStatus; }
    public Integer getRooms() { return rooms; }
    public void setRooms(Integer rooms) { this.rooms = rooms; }
    public String getQrToken() { return qrToken; }
    public void setQrToken(String qrToken) { this.qrToken = qrToken; }
    public String getQrTokenHash() { return qrTokenHash; }
    public void setQrTokenHash(String qrTokenHash) { this.qrTokenHash = qrTokenHash; }
    public Boolean getQrValid() { return qrValid; }
    public void setQrValid(Boolean qrValid) { this.qrValid = qrValid; }
    public LocalDateTime getQrGeneratedAt() { return qrGeneratedAt; }
    public void setQrGeneratedAt(LocalDateTime qrGeneratedAt) { this.qrGeneratedAt = qrGeneratedAt; }
}

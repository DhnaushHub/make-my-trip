package com.makemytrip.makemytrip.models;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDateTime;

@Document(collection = "webhook_events")
public class WebhookEvent {

    @Id
    private String id;

    @Indexed(unique = true, sparse = true)
    private String providerEventId; // Razorpay event ID

    @Indexed
    private String webhookType; // payment.captured, payment.failed, refund.processed, etc.

    @Indexed
    private String providerOrderId;

    @Indexed
    private String providerPaymentId;

    @Indexed
    private String bookingId;

    private String payload; // Store the raw JSON payload
    private String receivedSignature;
    private boolean signatureValid;
    private boolean processed;
    private String processingStatus; // PENDING, PROCESSED, FAILED, IGNORED
    private String processingError;
    private LocalDateTime receivedAt;
    private LocalDateTime processedAt;

    public WebhookEvent() {
        this.receivedAt = LocalDateTime.now();
        this.processingStatus = "PENDING";
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getProviderEventId() { return providerEventId; }
    public void setProviderEventId(String providerEventId) { this.providerEventId = providerEventId; }
    public String getWebhookType() { return webhookType; }
    public void setWebhookType(String webhookType) { this.webhookType = webhookType; }
    public String getProviderOrderId() { return providerOrderId; }
    public void setProviderOrderId(String providerOrderId) { this.providerOrderId = providerOrderId; }
    public String getProviderPaymentId() { return providerPaymentId; }
    public void setProviderPaymentId(String providerPaymentId) { this.providerPaymentId = providerPaymentId; }
    public String getBookingId() { return bookingId; }
    public void setBookingId(String bookingId) { this.bookingId = bookingId; }
    public String getPayload() { return payload; }
    public void setPayload(String payload) { this.payload = payload; }
    public String getReceivedSignature() { return receivedSignature; }
    public void setReceivedSignature(String receivedSignature) { this.receivedSignature = receivedSignature; }
    public boolean isSignatureValid() { return signatureValid; }
    public void setSignatureValid(boolean signatureValid) { this.signatureValid = signatureValid; }
    public boolean isProcessed() { return processed; }
    public void setProcessed(boolean processed) { this.processed = processed; }
    public String getProcessingStatus() { return processingStatus; }
    public void setProcessingStatus(String processingStatus) { this.processingStatus = processingStatus; }
    public String getProcessingError() { return processingError; }
    public void setProcessingError(String processingError) { this.processingError = processingError; }
    public LocalDateTime getReceivedAt() { return receivedAt; }
    public void setReceivedAt(LocalDateTime receivedAt) { this.receivedAt = receivedAt; }
    public LocalDateTime getProcessedAt() { return processedAt; }
    public void setProcessedAt(LocalDateTime processedAt) { this.processedAt = processedAt; }
}

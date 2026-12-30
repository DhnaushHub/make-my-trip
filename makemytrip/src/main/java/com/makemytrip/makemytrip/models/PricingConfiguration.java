package com.makemytrip.makemytrip.models;

import org.springframework.data.annotation.Id;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.Map;

@Document(collection = "pricing_configuration")
public class PricingConfiguration {

    @Id
    private String id;

    @Indexed
    private String serviceType; // flight, train, bus, cab, hotel, restaurant

    @Indexed
    private boolean active = true;

    private BigDecimal taxPercentage; // DEMO tax percentage (e.g., 5.00 for 5%)
    private String taxCode = "DEMO_TAX";
    private String taxLabel = "DEMO tax";

    private BigDecimal fixedCharge; // DEMO fixed service fee
    private String fixedCode = "DEMO_FEE";
    private String fixedLabel = "DEMO service charge";

    private BigDecimal cancellationPercentage; // Cancellation percentage

    private Map<String, String> metadata; // Additional configuration metadata

    @CreatedDate
    private Instant createdAt;

    @LastModifiedDate
    private Instant updatedAt;

    private Instant effectiveFrom;
    private Instant effectiveUntil;

    public PricingConfiguration() {
        this.createdAt = Instant.now();
        this.updatedAt = this.createdAt;
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getServiceType() { return serviceType; }
    public void setServiceType(String serviceType) { this.serviceType = serviceType; }

    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }

    public BigDecimal getTaxPercentage() { return taxPercentage; }
    public void setTaxPercentage(BigDecimal taxPercentage) { this.taxPercentage = taxPercentage; }

    public String getTaxCode() { return taxCode; }
    public void setTaxCode(String taxCode) { this.taxCode = taxCode; }

    public String getTaxLabel() { return taxLabel; }
    public void setTaxLabel(String taxLabel) { this.taxLabel = taxLabel; }

    public BigDecimal getFixedCharge() { return fixedCharge; }
    public void setFixedCharge(BigDecimal fixedCharge) { this.fixedCharge = fixedCharge; }

    public String getFixedCode() { return fixedCode; }
    public void setFixedCode(String fixedCode) { this.fixedCode = fixedCode; }

    public String getFixedLabel() { return fixedLabel; }
    public void setFixedLabel(String fixedLabel) { this.fixedLabel = fixedLabel; }

    public BigDecimal getCancellationPercentage() { return cancellationPercentage; }
    public void setCancellationPercentage(BigDecimal cancellationPercentage) { this.cancellationPercentage = cancellationPercentage; }

    public Map<String, String> getMetadata() { return metadata; }
    public void setMetadata(Map<String, String> metadata) { this.metadata = metadata; }

    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }

    public Instant getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }

    public Instant getEffectiveFrom() { return effectiveFrom; }
    public void setEffectiveFrom(Instant effectiveFrom) { this.effectiveFrom = effectiveFrom; }

    public Instant getEffectiveUntil() { return effectiveUntil; }
    public void setEffectiveUntil(Instant effectiveUntil) { this.effectiveUntil = effectiveUntil; }
}

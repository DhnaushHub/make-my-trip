package com.makemytrip.makemytrip.models;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.CompoundIndex;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;

@Document(collection = "admin_audit_logs")
@CompoundIndex(name = "audit_admin_action_time", def = "{'adminUserId': 1, 'actionType': 1, 'timestamp': -1}")
@CompoundIndex(name = "audit_entity_type_id", def = "{'entityType': 1, 'entityId': 1, 'timestamp': -1}")
public class AdminAuditLog {

    @Id
    private String id;

    @Indexed
    private String adminUserId;

    @Indexed
    private String adminUserEmail;

    @Indexed
    private String actionType;

    @Indexed
    private String entityType;

    @Indexed
    private String entityId;

    private String entityName;

    private String changeSummary;

    private String actionResult;

    private String ipAddress;

    private Instant timestamp;

    public AdminAuditLog() {
        this.timestamp = Instant.now();
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getAdminUserId() { return adminUserId; }
    public void setAdminUserId(String adminUserId) { this.adminUserId = adminUserId; }

    public String getAdminUserEmail() { return adminUserEmail; }
    public void setAdminUserEmail(String adminUserEmail) { this.adminUserEmail = adminUserEmail; }

    public String getActionType() { return actionType; }
    public void setActionType(String actionType) { this.actionType = actionType; }

    public String getEntityType() { return entityType; }
    public void setEntityType(String entityType) { this.entityType = entityType; }

    public String getEntityId() { return entityId; }
    public void setEntityId(String entityId) { this.entityId = entityId; }

    public String getEntityName() { return entityName; }
    public void setEntityName(String entityName) { this.entityName = entityName; }

    public String getChangeSummary() { return changeSummary; }
    public void setChangeSummary(String changeSummary) { this.changeSummary = changeSummary; }

    public String getActionResult() { return actionResult; }
    public void setActionResult(String actionResult) { this.actionResult = actionResult; }

    public String getIpAddress() { return ipAddress; }
    public void setIpAddress(String ipAddress) { this.ipAddress = ipAddress; }

    public Instant getTimestamp() { return timestamp; }
    public void setTimestamp(Instant timestamp) { this.timestamp = timestamp; }
}

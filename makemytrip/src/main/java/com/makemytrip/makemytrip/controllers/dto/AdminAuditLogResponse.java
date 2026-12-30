package com.makemytrip.makemytrip.controllers.dto;

import java.time.Instant;

public record AdminAuditLogResponse(
    String id,
    String adminUserId,
    String adminUserEmail,
    String actionType,
    String entityType,
    String entityId,
    String entityName,
    String changeSummary,
    String actionResult,
    Instant timestamp
) {}

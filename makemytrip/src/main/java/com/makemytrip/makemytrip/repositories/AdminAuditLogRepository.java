package com.makemytrip.makemytrip.repositories;

import com.makemytrip.makemytrip.models.AdminAuditLog;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.util.List;

@Repository
public interface AdminAuditLogRepository extends MongoRepository<AdminAuditLog, String> {

    List<AdminAuditLog> findByAdminUserIdOrderByTimestampDesc(String adminUserId);

    List<AdminAuditLog> findByEntityTypeAndEntityIdOrderByTimestampDesc(String entityType, String entityId);

    List<AdminAuditLog> findByActionTypeOrderByTimestampDesc(String actionType);

    Page<AdminAuditLog> findByTimestampBetween(Instant start, Instant end, Pageable pageable);

    List<AdminAuditLog> findTop100ByOrderByTimestampDesc();
    
    Page<AdminAuditLog> findAll(Pageable pageable);
}

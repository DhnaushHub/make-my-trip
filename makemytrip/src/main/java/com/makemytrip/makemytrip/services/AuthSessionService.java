package com.makemytrip.makemytrip.services;

import com.makemytrip.makemytrip.models.AuthSession;
import com.makemytrip.makemytrip.models.User;
import com.makemytrip.makemytrip.repositories.AuthSessionRepository;
import com.makemytrip.makemytrip.repositories.UserRepository;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class AuthSessionService {

    // Bounded in-memory fast path to avoid hitting MongoDB on every authenticated API call.
    // Immediate invalidation happens on revoke()/revokeAllForUser(), and entries expire after 30s
    // (never later than the session's actual expiresAt).
    private static final long CACHE_TTL_MS = 30_000L;
    private static final int MAX_CACHE_ENTRIES = 50_000;

    private record CachedSession(boolean active, long cacheUntilMs, long sessionExpiresAtMs) {
        boolean isValid(long nowMs) {
            return active && nowMs <= cacheUntilMs && nowMs < sessionExpiresAtMs;
        }
    }

    private final AuthSessionRepository sessionRepository;
    private final UserRepository userRepository;
    private final Map<String, CachedSession> activeCache = new ConcurrentHashMap<>();

    public AuthSessionService(AuthSessionRepository sessionRepository, UserRepository userRepository) {
        this.sessionRepository = sessionRepository;
        this.userRepository = userRepository;
    }

    private static String cacheKey(String userId, String tokenId) {
        return userId + ":" + tokenId;
    }

    private void putCache(String userId, String tokenId, long sessionExpiresAtMs) {
        long nowMs = System.currentTimeMillis();
        if (activeCache.size() >= MAX_CACHE_ENTRIES) {
            // Evict expired entries first; if still full, clear to prevent unbounded heap growth.
            activeCache.entrySet().removeIf(entry -> !entry.getValue().isValid(nowMs));
            if (activeCache.size() >= MAX_CACHE_ENTRIES) {
                activeCache.clear();
            }
        }
        activeCache.put(cacheKey(userId, tokenId), new CachedSession(true, nowMs + CACHE_TTL_MS, sessionExpiresAtMs));
    }

    public void create(String userId, String tokenId, Instant expiresAt) {
        AuthSession session = new AuthSession();
        session.setUserId(userId);
        session.setTokenId(tokenId);
        session.setExpiresAt(expiresAt);
        sessionRepository.save(session);
        if (userId != null && tokenId != null && expiresAt != null) {
            putCache(userId, tokenId, expiresAt.toEpochMilli());
        }
    }

    public boolean isActive(String tokenId, String userId) {
        if (tokenId == null || userId == null) {
            return false;
        }

        long nowMs = System.currentTimeMillis();
        String key = cacheKey(userId, tokenId);
        CachedSession cached = activeCache.get(key);
        if (cached != null) {
            if (cached.isValid(nowMs)) {
                return true;
            }
            activeCache.remove(key);
        }

        return sessionRepository.findByTokenIdAndUserIdAndRevokedFalse(tokenId, userId)
                .filter(session -> session.getExpiresAt() != null
                        && session.getExpiresAt().isAfter(Instant.now()))
                .map(session -> {
                    putCache(userId, tokenId, session.getExpiresAt().toEpochMilli());
                    return true;
                })
                .orElse(false);
    }

    /**
     * Check if session is active with role-based expiration enforcement.
     * This ensures sessions expire according to role (48h customer, 72h admin).
     */
    public boolean isActiveWithRoleCheck(String tokenId, String userId) {
        if (tokenId == null || userId == null) return false;

        return sessionRepository.findByTokenIdAndUserIdAndRevokedFalse(tokenId, userId)
                .filter(session -> {
                    if (session.getExpiresAt() == null) return false;
                    if (!session.getExpiresAt().isAfter(Instant.now())) return false;

                    User user = userRepository.findById(userId).orElse(null);
                    if (user == null) return false;

                    long sessionAgeMs = Instant.now().toEpochMilli() - session.getCreatedAt().toEpochMilli();
                    long maxAllowedMs = getMaxSessionDurationForRole(user.getRoll());

                    return sessionAgeMs <= maxAllowedMs;
                })
                .isPresent();
    }

    private long getMaxSessionDurationForRole(String role) {
        if (role == null) return 86400000L; // Default 24 hours
        return switch (role.toUpperCase()) {
            case "ADMIN" -> 259200000L; // 72 hours
            case "CUSTOMER" -> 172800000L; // 48 hours
            default -> 86400000L; // Default 24 hours
        };
    }

    public void revoke(String tokenId, String userId) {
        if (tokenId != null && userId != null) {
            activeCache.remove(cacheKey(userId, tokenId));
        }
        sessionRepository.findByTokenIdAndUserIdAndRevokedFalse(tokenId, userId)
                .ifPresent(session -> {
                    session.setRevoked(true);
                    sessionRepository.save(session);
                });
    }

    public void revokeAllForUser(String userId) {
        if (userId != null) {
            String prefix = userId + ":";
            activeCache.keySet().removeIf(k -> k.startsWith(prefix));
        }
        sessionRepository.findByUserIdAndRevokedFalse(userId).forEach(session -> {
            session.setRevoked(true);
            sessionRepository.save(session);
        });
    }
}

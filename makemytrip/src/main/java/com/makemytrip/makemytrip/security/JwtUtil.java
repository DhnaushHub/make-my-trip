package com.makemytrip.makemytrip.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.Date;

/**
 * Issues and validates signed JWTs used only in an HttpOnly authentication cookie.
 */
@Component
public class JwtUtil {

    private final SecretKey signingKey;
    private final long expirationMs;

    public JwtUtil(
            @Value("${app.jwt.secret}") String secret,
            @Value("${app.jwt.expiration-ms}") long expirationMs
    ) {
        if (secret == null || secret.getBytes(StandardCharsets.UTF_8).length < 32 || expirationMs <= 0) {
            throw new IllegalStateException(
                    "JWT_SECRET must be at least 32 bytes and JWT_EXPIRATION_MS must be positive."
            );
        }

        this.signingKey = Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
        this.expirationMs = expirationMs;
    }

    public String generateToken(String userId, String email, String roll, String tokenId) {
        long expirationMs = getExpirationMsForRole(roll);
        Date now = new Date();
        Date expiry = new Date(now.getTime() + expirationMs);

        return Jwts.builder()
                .subject(userId)
                .id(tokenId)
                .claim("email", email)
                .claim("roll", roll)
                .issuedAt(now)
                .expiration(expiry)
                .signWith(signingKey)
                .compact();
    }

    public long getExpirationMs() {
        return expirationMs;
    }

    /**
     * Get role-specific session expiration time.
     * Customer: 48 hours (172800000 ms)
     * Admin: 72 hours (259200000 ms)
     * Default: 24 hours (86400000 ms)
     */
    public long getExpirationMsForRole(String role) {
        if (role == null) return expirationMs;
        return switch (role.toUpperCase()) {
            case "ADMIN" -> 259200000L; // 72 hours
            case "CUSTOMER" -> 172800000L; // 48 hours
            default -> expirationMs; // Default 24 hours
        };
    }

    /**
     * Returns the parsed claims if the token is valid (correct signature,
     * not expired, well-formed); returns null otherwise. Never throws for
     * caller convenience - callers should treat null as "unauthenticated".
     */
    public Claims parseAndValidate(String token) {
        try {
            return Jwts.parser()
                    .verifyWith(signingKey)
                    .build()
                    .parseSignedClaims(token)
                    .getPayload();
        } catch (JwtException | IllegalArgumentException exception) {
            return null;
        }
    }
}

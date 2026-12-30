package com.makemytrip.makemytrip.security;

import com.makemytrip.makemytrip.services.RateLimitService;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.annotation.Order;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

/**
 * MongoDB-backed distributed rate limiting filter.
 * Protects sensitive endpoints from abuse using atomic rate limit operations.
 */
@Component
@Order(1)
public class RateLimitFilter extends OncePerRequestFilter {

    private static final Logger logger = LoggerFactory.getLogger(RateLimitFilter.class);

    private final RateLimitService rateLimitService;

    public RateLimitFilter(RateLimitService rateLimitService) {
        this.rateLimitService = rateLimitService;
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {

        String path = request.getRequestURI();
        String method = request.getMethod();

        String endpointGroup = getEndpointGroup(path);
        if ("OPTIONS".equalsIgnoreCase(method) || isExemptRead(method, path, endpointGroup)) {
            filterChain.doFilter(request, response);
            return;
        }

        // Determine identifier (user ID if authenticated, otherwise IP)
        String identifier = getIdentifier(request);

        // Apply rate limiting
        boolean allowed = rateLimitService.allowRequest(identifier, endpointGroup);

        if (!allowed) {
            logger.warn("Rate limit exceeded for path: {}", path);
            response.setStatus(429);
            response.setHeader("Retry-After", "60");
            response.setContentType("application/json");
            response.getWriter().write("{\"error\":\"Too many requests. Please try again later.\"}");
            return;
        }

        filterChain.doFilter(request, response);
    }

    private boolean isExemptRead(String method, String path, String endpointGroup) {
        if (!"GENERAL".equals(endpointGroup)
                || !("GET".equalsIgnoreCase(method) || "HEAD".equalsIgnoreCase(method))) {
            return false;
        }
        return path.equals("/api/health")
                || path.startsWith("/api/health/")
                || path.equals("/user/csrf-token")
                || path.equals("/api/flights/search")
                || path.equals("/api/hotels/search")
                || path.equals("/api/trains/search")
                || path.equals("/api/buses/search")
                || path.equals("/api/cabs/search")
                || path.equals("/api/restaurants/search");
    }

    /**
     * Get identifier for rate limiting (user ID or IP address).
     */
    private String getIdentifier(HttpServletRequest request) {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication != null && authentication.isAuthenticated() && !"anonymousUser".equals(authentication.getName())) {
            return authentication.getName();
        }
        return getClientIpAddress(request);
    }

    /**
     * Get client IP address, accounting for proxies.
     */
    private String getClientIpAddress(HttpServletRequest request) {
        String xForwardedFor = request.getHeader("X-Forwarded-For");
        if (xForwardedFor != null && !xForwardedFor.isEmpty() && !"unknown".equalsIgnoreCase(xForwardedFor)) {
            return xForwardedFor.split(",")[0].trim();
        }
        String xRealIp = request.getHeader("X-Real-IP");
        if (xRealIp != null && !xRealIp.isEmpty() && !"unknown".equalsIgnoreCase(xRealIp)) {
            return xRealIp;
        }
        return request.getRemoteAddr();
    }

    /**
     * Determine endpoint group based on request path.
     * Webhooks use special rate limiting with higher limits to accommodate provider retries.
     */
    private String getEndpointGroup(String path) {
        if (path.startsWith("/api/payments/razorpay/webhook")) {
            return "WEBHOOK";
        }
        if (path.startsWith("/user/login") ||
            path.startsWith("/user/signup") ||
            path.startsWith("/user/logout") ||
            path.startsWith("/user/forgot-password") ||
            path.startsWith("/user/reset-password") ||
            path.startsWith("/user/verify-email")) {
            return "AUTH";
        }
        if (path.equals("/api/destinations/suggest")) {
            return "DESTINATION_SUGGESTIONS";
        }
        if (path.startsWith("/api/pricing/")) {
            return "PRICING";
        }
        if (path.startsWith("/api/qr/verify")) {
            return "PAYMENT"; // QR verification is sensitive
        }
        if (path.startsWith("/api/payments/")) {
            return "PAYMENT";
        }
        return "GENERAL";
    }
}


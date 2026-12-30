package com.makemytrip.makemytrip.controllers;

import com.makemytrip.makemytrip.controllers.dto.ForgotPasswordRequest;
import com.makemytrip.makemytrip.controllers.dto.LoginRequest;
import com.makemytrip.makemytrip.controllers.dto.OtpVerifyRequest;
import com.makemytrip.makemytrip.controllers.dto.PasswordChangeRequest;
import com.makemytrip.makemytrip.controllers.dto.ProfileUpdateRequest;
import com.makemytrip.makemytrip.controllers.dto.ResetPasswordRequest;
import com.makemytrip.makemytrip.controllers.dto.VerifyTokenRequest;
import com.makemytrip.makemytrip.models.User;
import com.makemytrip.makemytrip.security.JwtUtil;
import com.makemytrip.makemytrip.services.AuthSessionService;
import com.makemytrip.makemytrip.services.NotificationService;
import com.makemytrip.makemytrip.services.UserServices;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.*;

import java.time.Duration;
import java.time.Instant;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

@RestController
@RequestMapping("/user")
public class UserController {

    private static final String AUTH_COOKIE = "MKT_AUTH";

    private final UserServices userServices;
    private final JwtUtil jwtUtil;
    private final AuthSessionService authSessionService;
    private final NotificationService notificationService;
    private final boolean secureCookie;

    public UserController(
            UserServices userServices,
            JwtUtil jwtUtil,
            AuthSessionService authSessionService,
            NotificationService notificationService,
            @Value("${app.auth.cookie-secure:false}") boolean secureCookie
    ) {
        this.userServices = userServices;
        this.jwtUtil = jwtUtil;
        this.authSessionService = authSessionService;
        this.notificationService = notificationService;
        this.secureCookie = secureCookie;
    }

    @GetMapping("/csrf-token")
    public ResponseEntity<Map<String, String>> csrfToken(HttpServletRequest request) {
        CsrfToken token = (CsrfToken) request.getAttribute(CsrfToken.class.getName());
        Map<String, String> body = new HashMap<>();
        body.put("token", token == null ? null : token.getToken());
        body.put("headerName", token == null ? "X-XSRF-TOKEN" : token.getHeaderName());
        return ResponseEntity.ok(body);
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@Valid @RequestBody LoginRequest request, HttpServletResponse response) {
        User authenticated = userServices.login(request.email(), request.password());
        if (authenticated == null) {
            return ResponseEntity.status(401).body(Map.of("error", "Invalid email or password."));
        }
        notificationService.createNotification(
                authenticated.getId(),
                "Welcome back",
                "Welcome back, " + authenticated.getName() + "! You have successfully logged in.",
                "SUCCESS"
        );
        return establishSession(authenticated, response, HttpStatus.OK.value());
    }

    @PostMapping("/signup")
    public ResponseEntity<?> signup(@Valid @RequestBody User user, HttpServletResponse response) {
        User createdUser = userServices.signup(user);
        notificationService.createNotification(
                createdUser.getId(),
                "Account created",
                "Welcome to MakeMyTrip, " + createdUser.getName() + "! Your traveler account has been registered.",
                "SUCCESS"
        );
        return establishSession(createdUser, response, HttpStatus.CREATED.value());
    }

    @PostMapping("/forgot-password")
    public ResponseEntity<Map<String, Object>> forgotPassword(@Valid @RequestBody ForgotPasswordRequest request) {
        Optional<String> token = userServices.issuePasswordResetToken(request.email());
        Map<String, Object> body = new HashMap<>();
        body.put("message", "If an account exists for that email, a password reset code has been generated.");
        // No SMTP provider is wired in local/demo mode; expose sandbox code clearly labeled so reset flow is testable.
        token.ifPresent(value -> {
            body.put("deliveryMode", "DEMO_SANDBOX");
            body.put("resetToken", value);
        });
        return ResponseEntity.ok(body);
    }

    @PostMapping("/reset-password")
    public ResponseEntity<Map<String, String>> resetPassword(@Valid @RequestBody ResetPasswordRequest request) {
        User user = userServices.resetPasswordWithToken(request.token(), request.newPassword());
        authSessionService.revokeAllForUser(user.getId());
        notificationService.createNotification(
                user.getId(),
                "Password reset completed",
                "Your password was reset successfully. Active sessions were signed out for security.",
                "INFO"
        );
        return ResponseEntity.ok(Map.of("message", "Password reset successful. Please sign in with your new password."));
    }

    @PostMapping("/send-verification")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<Map<String, Object>> sendEmailVerification() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        User user = userServices.findById(auth.getName());
        if (user == null) return ResponseEntity.notFound().build();
        String token = userServices.issueEmailVerificationToken(user);
        return ResponseEntity.ok(Map.of(
                "message", "Email verification code generated (SMTP not configured — sandbox code returned).",
                "deliveryMode", "DEMO_SANDBOX",
                "verificationCode", token
        ));
    }

    @PostMapping("/verify-email")
    public ResponseEntity<Map<String, Object>> verifyEmail(@Valid @RequestBody VerifyTokenRequest request) {
        User user = userServices.verifyEmailToken(request.token());
        notificationService.createNotification(
                user.getId(),
                "Email verified",
                "Your email address " + user.getEmail() + " is now verified.",
                "SUCCESS"
        );
        return ResponseEntity.ok(Map.of("message", "Email verified successfully.", "user", user));
    }

    @PostMapping("/send-otp")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<Map<String, Object>> sendMobileOtp() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        User user = userServices.findById(auth.getName());
        if (user == null) return ResponseEntity.notFound().build();
        String otp = userServices.issueMobileOtp(user);
        return ResponseEntity.ok(Map.of(
                "message", "Mobile OTP generated (SMS gateway not configured — sandbox OTP returned).",
                "deliveryMode", "DEMO_SANDBOX",
                "otp", otp
        ));
    }

    @PostMapping("/verify-otp")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<Map<String, Object>> verifyMobileOtp(@Valid @RequestBody OtpVerifyRequest request) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        User user = userServices.findById(auth.getName());
        if (user == null) return ResponseEntity.notFound().build();
        User updated = userServices.verifyMobileOtp(user, request.otp());
        notificationService.createNotification(
                updated.getId(),
                "Mobile number verified",
                "Your mobile number ending in " + updated.getPhone().substring(6) + " has been verified.",
                "SUCCESS"
        );
        return ResponseEntity.ok(Map.of("message", "Mobile number verified successfully.", "user", updated));
    }

    private ResponseEntity<?> establishSession(User user, HttpServletResponse response, int status) {
        String tokenId = UUID.randomUUID().toString();
        long expirationMs = jwtUtil.getExpirationMsForRole(user.getRoll());
        Instant expiresAt = Instant.now().plusMillis(expirationMs);
        String token = jwtUtil.generateToken(user.getId(), user.getEmail(), user.getRoll(), tokenId);
        authSessionService.create(user.getId(), tokenId, expiresAt);
        response.addHeader(HttpHeaders.SET_COOKIE, authCookie(token, expirationMs).toString());
        return ResponseEntity.status(status).body(Map.of("user", user));
    }

    @GetMapping({"", "/"})
    public ResponseEntity<Map<String, String>> root() {
        return ResponseEntity.ok(Map.of(
                "status", "User API is running",
                "login", "POST /user/login",
                "signup", "POST /user/signup"
        ));
    }

    @GetMapping("/all")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<User>> getAllUsers() {
        return ResponseEntity.ok(userServices.findAll());
    }

    @GetMapping("/{id}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<User> getUser(@PathVariable String id) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (!id.equals(auth.getName()) && !hasAdminRole(auth)) {
            return ResponseEntity.notFound().build();
        }
        User user = userServices.findById(id);
        return user == null ? ResponseEntity.notFound().build() : ResponseEntity.ok(user);
    }

    @GetMapping("/profile")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<User> getProfile() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        User user = userServices.findById(auth.getName());
        return user == null ? ResponseEntity.notFound().build() : ResponseEntity.ok(user);
    }

    @PutMapping("/profile")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<User> updateProfile(@Valid @RequestBody ProfileUpdateRequest updates) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        User user = userServices.findById(auth.getName());
        if (user == null) {
            return ResponseEntity.notFound().build();
        }
        User saved = userServices.updateProfile(user, updates);
        return ResponseEntity.ok(saved);
    }

    @PostMapping("/change-password")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<?> changePassword(
            @Valid @RequestBody PasswordChangeRequest request,
            HttpServletResponse response
    ) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        User user = userServices.findById(auth.getName());
        if (user == null) {
            return ResponseEntity.notFound().build();
        }
        userServices.changePassword(user, request.oldPassword(), request.newPassword());
        authSessionService.revokeAllForUser(user.getId());
        notificationService.createNotification(
                user.getId(),
                "Password updated",
                "Your password was changed. Please sign in again on your devices.",
                "INFO"
        );
        response.addHeader(HttpHeaders.SET_COOKIE, authCookie("", 0).toString());
        return ResponseEntity.ok(Map.of("message", "Password changed. Please sign in again."));
    }

    @PostMapping("/logout")
    public ResponseEntity<Map<String, String>> logout(
            Authentication authentication,
            HttpServletResponse response
    ) {
        if (authentication != null && authentication.isAuthenticated()
                && !"anonymousUser".equals(authentication.getPrincipal())) {
            Object tokenId = authentication.getDetails();
            if (tokenId instanceof String id) {
                authSessionService.revoke(id, authentication.getName());
            }
            notificationService.createNotification(
                    authentication.getName(),
                    "Signed out",
                    "You have successfully logged out.",
                    "INFO"
            );
        }
        response.addHeader(HttpHeaders.SET_COOKIE, authCookie("", 0).toString());
        return ResponseEntity.ok(Map.of("message", "You have successfully logged out."));
    }

    private boolean hasAdminRole(Authentication authentication) {
        return authentication.getAuthorities().stream()
                .anyMatch(authority -> "ROLE_ADMIN".equals(authority.getAuthority()));
    }

    private ResponseCookie authCookie(String token, long maxAgeMs) {
        return ResponseCookie.from(AUTH_COOKIE, token)
                .httpOnly(true)
                .secure(secureCookie)
                .sameSite("Lax")
                .path("/")
                .maxAge(Duration.ofMillis(maxAgeMs))
                .build();
    }
}

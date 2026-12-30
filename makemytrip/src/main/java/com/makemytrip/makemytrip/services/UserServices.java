package com.makemytrip.makemytrip.services;

import com.makemytrip.makemytrip.controllers.dto.ProfileUpdateRequest;
import com.makemytrip.makemytrip.models.AuthToken;
import com.makemytrip.makemytrip.models.User;
import com.makemytrip.makemytrip.repositories.AuthTokenRepository;
import com.makemytrip.makemytrip.repositories.UserRepository;
import com.makemytrip.makemytrip.exception.TooManyLoginAttemptsException;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.HexFormat;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.regex.Pattern;
import org.bson.types.ObjectId;

@Service
public class UserServices {

    private static final int MAX_FAILED_ATTEMPTS = 5;
    private static final Duration LOGIN_ATTEMPT_WINDOW = Duration.ofMinutes(15);
    private final ConcurrentHashMap<String, LoginAttemptWindow> failedLoginAttempts = new ConcurrentHashMap<>();
    private final SecureRandom secureRandom = new SecureRandom();

    private static final Pattern EMAIL_PATTERN =
            Pattern.compile("^[A-Za-z0-9+_.-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$");

    private static final Pattern PHONE_PATTERN =
            Pattern.compile("^[0-9]{10}$");

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private AuthTokenRepository authTokenRepository;

    public UserServices(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder
    ) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Autowired
    public UserServices(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            AuthTokenRepository authTokenRepository
    ) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.authTokenRepository = authTokenRepository;
    }

    // ==========================================
    // SIGNUP
    // ==========================================

    public User signup(User user) {

        if (user.getName() == null || user.getName().trim().isEmpty()) {
            throw new IllegalArgumentException("Name is required");
        }

        if (user.getEmail() == null || user.getEmail().trim().isEmpty()) {
            throw new IllegalArgumentException("Email is required");
        }

        String normalizedEmail = user.getEmail().trim().toLowerCase(Locale.ROOT);

        if (!EMAIL_PATTERN.matcher(normalizedEmail).matches()) {
            throw new IllegalArgumentException("Email is not valid");
        }

        if (user.getPassword() == null || user.getPassword().isEmpty()) {
            throw new IllegalArgumentException("Password is required");
        }

        if (user.getPassword().length() < 10 || user.getPassword().getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new IllegalArgumentException("Password must be between 10 and 72 UTF-8 bytes");
        }

        if (user.getPhone() == null || !PHONE_PATTERN.matcher(user.getPhone().trim()).matches()) {
            throw new IllegalArgumentException("Phone number must be exactly 10 digits");
        }

        if (userRepository.existsByEmail(normalizedEmail)) {
            throw new IllegalArgumentException("Email already exists");
        }

        user.setName(user.getName().trim());
        user.setEmail(normalizedEmail);
        user.setPhone(user.getPhone().trim());
        user.setCountryCode(cleanOrDefault(user.getCountryCode(), "+91"));
        user.setCountry(clean(user.getCountry()));
        user.setState(clean(user.getState()));
        user.setDistrict(clean(user.getDistrict()));
        user.setCityOrVillage(clean(user.getCityOrVillage()));
        user.setPreferredLanguage(cleanOrDefault(user.getPreferredLanguage(), "English"));
        if (!user.isLocationConsent()) {
            user.setLatitude(null);
            user.setLongitude(null);
        }
        if (user.getTravelPreferences() != null) {
            user.setTravelPreferences(
                    user.getTravelPreferences().stream()
                            .filter(p -> p != null && !p.isBlank())
                            .map(String::trim)
                            .distinct()
                            .limit(12)
                            .toList()
            );
        }
        user.setEmailVerified(false);
        user.setMobileVerified(false);
        user.setPassword(passwordEncoder.encode(user.getPassword()));
        user.setId(null);
        user.setBookings(null);
        user.setCreatedAt(Instant.now());
        user.setUpdatedAt(user.getCreatedAt());

        // SECURITY: never trust a client-supplied role. Every self-signup is forced to USER.
        user.setRoll("USER");
        user.setActive(true);

        return userRepository.save(user);
    }

    // ==========================================
    // LOGIN
    // ==========================================

    public User login(String email, String password) {

        if (email == null || password == null) {
            return null;
        }

        String normalizedEmail = email.trim().toLowerCase(Locale.ROOT);

        if (isLockedOut(normalizedEmail)) {
            throw new TooManyLoginAttemptsException();
        }

        User user = userRepository.findByEmail(normalizedEmail).orElse(null);

        if (user == null || user.getPassword() == null) {
            registerFailedAttempt(normalizedEmail);
            return null;
        }

        boolean matches = passwordEncoder.matches(password, user.getPassword());

        if (!matches) {
            registerFailedAttempt(normalizedEmail);
            return null;
        }

        failedLoginAttempts.remove(normalizedEmail);
        return user.isActive() ? user : null;
    }

    private boolean isLockedOut(String email) {
        LoginAttemptWindow attempts = failedLoginAttempts.get(email);
        if (attempts == null) {
            return false;
        }
        if (attempts.startedAt.plus(LOGIN_ATTEMPT_WINDOW).isBefore(Instant.now())) {
            failedLoginAttempts.remove(email, attempts);
            return false;
        }
        return attempts.count >= MAX_FAILED_ATTEMPTS;
    }

    private void registerFailedAttempt(String email) {
        failedLoginAttempts.compute(email, (key, attempts) -> {
            Instant now = Instant.now();
            if (attempts == null || attempts.startedAt.plus(LOGIN_ATTEMPT_WINDOW).isBefore(now)) {
                return new LoginAttemptWindow(now, 1);
            }
            attempts.count++;
            return attempts;
        });
    }

    public List<User> findAll() {
        return userRepository.findAll();
    }

    public User updateProfile(User user, String name, String phone) {
        return updateProfile(user, new ProfileUpdateRequest(name, phone));
    }

    public User updateProfile(User user, ProfileUpdateRequest updates) {
        if (updates.name() != null && !updates.name().trim().isEmpty()) {
            user.setName(updates.name().trim());
        }
        if (updates.phone() != null && !updates.phone().trim().isEmpty()) {
            String trimmedPhone = updates.phone().trim();
            if (!PHONE_PATTERN.matcher(trimmedPhone).matches()) {
                throw new IllegalArgumentException("Phone number must be exactly 10 digits");
            }
            if (!trimmedPhone.equals(user.getPhone())) {
                user.setMobileVerified(false);
            }
            user.setPhone(trimmedPhone);
        }
        if (updates.countryCode() != null && !updates.countryCode().isBlank()) {
            user.setCountryCode(updates.countryCode().trim());
        }
        if (updates.country() != null) user.setCountry(clean(updates.country()));
        if (updates.state() != null) user.setState(clean(updates.state()));
        if (updates.district() != null) user.setDistrict(clean(updates.district()));
        if (updates.cityOrVillage() != null) user.setCityOrVillage(clean(updates.cityOrVillage()));
        if (updates.locationConsent() != null) {
            user.setLocationConsent(updates.locationConsent());
            if (!updates.locationConsent()) {
                user.setLatitude(null);
                user.setLongitude(null);
            }
        }
        if (user.isLocationConsent()) {
            if (updates.latitude() != null) user.setLatitude(updates.latitude());
            if (updates.longitude() != null) user.setLongitude(updates.longitude());
        }
        if (updates.preferredLanguage() != null && !updates.preferredLanguage().isBlank()) {
            user.setPreferredLanguage(updates.preferredLanguage().trim());
        }
        if (updates.travelPreferences() != null) {
            user.setTravelPreferences(
                    updates.travelPreferences().stream()
                            .filter(p -> p != null && !p.isBlank())
                            .map(String::trim)
                            .distinct()
                            .limit(12)
                            .toList()
            );
        }
        user.setUpdatedAt(Instant.now());
        return userRepository.save(user);
    }

    public void changePassword(User user, String oldPassword, String newPassword) {
        if (oldPassword == null || !passwordEncoder.matches(oldPassword, user.getPassword())) {
            throw new IllegalArgumentException("Current password is incorrect");
        }
        if (newPassword == null || newPassword.length() < 10
                || newPassword.getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new IllegalArgumentException("New password must be between 10 and 72 UTF-8 bytes");
        }
        user.setPassword(passwordEncoder.encode(newPassword));
        user.setUpdatedAt(Instant.now());
        userRepository.save(user);
    }

    public Optional<String> issuePasswordResetToken(String email) {
        if (authTokenRepository == null || email == null || email.isBlank()) {
            return Optional.empty();
        }
        String normalized = email.trim().toLowerCase(Locale.ROOT);
        Optional<User> userOpt = userRepository.findByEmail(normalized);
        if (userOpt.isEmpty()) {
            return Optional.empty();
        }
        User user = userOpt.get();
        authTokenRepository.deleteByUserIdAndPurpose(user.getId(), "PASSWORD_RESET");
        String rawToken = UUID.randomUUID().toString().replace("-", "");
        AuthToken token = new AuthToken();
        token.setUserId(user.getId());
        token.setEmail(user.getEmail());
        token.setPurpose("PASSWORD_RESET");
        token.setTokenHash(sha256(rawToken));
        token.setExpiresAt(Instant.now().plus(Duration.ofMinutes(30)));
        token.setUsed(false);
        authTokenRepository.save(token);
        return Optional.of(rawToken);
    }

    public User resetPasswordWithToken(String rawToken, String newPassword) {
        if (authTokenRepository == null) {
            throw new IllegalStateException("Token repository unavailable");
        }
        if (newPassword == null || newPassword.length() < 10
                || newPassword.getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new IllegalArgumentException("New password must be between 10 and 72 UTF-8 bytes");
        }
        AuthToken token = authTokenRepository
                .findByTokenHashAndPurposeAndUsedFalse(sha256(rawToken.trim()), "PASSWORD_RESET")
                .orElseThrow(() -> new IllegalArgumentException("Reset token is invalid or has already been used."));
        if (token.getExpiresAt().isBefore(Instant.now())) {
            throw new IllegalArgumentException("Reset token has expired. Please request a new one.");
        }
        User user = findById(token.getUserId());
        if (user == null) {
            throw new IllegalArgumentException("Account no longer exists.");
        }
        user.setPassword(passwordEncoder.encode(newPassword));
        user.setUpdatedAt(Instant.now());
        userRepository.save(user);
        token.setUsed(true);
        authTokenRepository.save(token);
        return user;
    }

    public String issueEmailVerificationToken(User user) {
        if (authTokenRepository == null) {
            throw new IllegalStateException("Token repository unavailable");
        }
        authTokenRepository.deleteByUserIdAndPurpose(user.getId(), "EMAIL_VERIFY");
        String rawToken = UUID.randomUUID().toString().replace("-", "").substring(0, 16).toUpperCase(Locale.ROOT);
        AuthToken token = new AuthToken();
        token.setUserId(user.getId());
        token.setEmail(user.getEmail());
        token.setPurpose("EMAIL_VERIFY");
        token.setTokenHash(sha256(rawToken));
        token.setExpiresAt(Instant.now().plus(Duration.ofHours(24)));
        token.setUsed(false);
        authTokenRepository.save(token);
        return rawToken;
    }

    public User verifyEmailToken(String rawToken) {
        if (authTokenRepository == null) {
            throw new IllegalStateException("Token repository unavailable");
        }
        AuthToken token = authTokenRepository
                .findByTokenHashAndPurposeAndUsedFalse(sha256(rawToken.trim().toUpperCase(Locale.ROOT)), "EMAIL_VERIFY")
                .orElseThrow(() -> new IllegalArgumentException("Verification token is invalid or already used."));
        if (token.getExpiresAt().isBefore(Instant.now())) {
            throw new IllegalArgumentException("Verification token has expired.");
        }
        User user = findById(token.getUserId());
        if (user == null) {
            throw new IllegalArgumentException("User account was not found.");
        }
        user.setEmailVerified(true);
        user.setUpdatedAt(Instant.now());
        userRepository.save(user);
        token.setUsed(true);
        authTokenRepository.save(token);
        return user;
    }

    public String issueMobileOtp(User user) {
        if (authTokenRepository == null) {
            throw new IllegalStateException("Token repository unavailable");
        }
        authTokenRepository.deleteByUserIdAndPurpose(user.getId(), "MOBILE_OTP");
        String otp = String.format("%06d", secureRandom.nextInt(1_000_000));
        AuthToken token = new AuthToken();
        token.setUserId(user.getId());
        token.setPhone(user.getPhone());
        token.setPurpose("MOBILE_OTP");
        token.setTokenHash(sha256(user.getId() + ":" + otp));
        token.setExpiresAt(Instant.now().plus(Duration.ofMinutes(10)));
        token.setUsed(false);
        authTokenRepository.save(token);
        return otp;
    }

    public User verifyMobileOtp(User user, String otp) {
        if (authTokenRepository == null) {
            throw new IllegalStateException("Token repository unavailable");
        }
        AuthToken token = authTokenRepository
                .findByTokenHashAndPurposeAndUsedFalse(sha256(user.getId() + ":" + otp.trim()), "MOBILE_OTP")
                .orElseThrow(() -> new IllegalArgumentException("Invalid or expired OTP code."));
        if (token.getExpiresAt().isBefore(Instant.now())) {
            throw new IllegalArgumentException("OTP code has expired.");
        }
        user.setMobileVerified(true);
        user.setUpdatedAt(Instant.now());
        userRepository.save(user);
        token.setUsed(true);
        authTokenRepository.save(token);
        return user;
    }

    public User updateRole(String userId, String role) {
        User user = findById(userId);
        if (user == null) {
            throw new IllegalArgumentException("User not found.");
        }
        String normalized = role == null ? "USER" : role.trim().toUpperCase(Locale.ROOT);
        if (!"USER".equals(normalized) && !"ADMIN".equals(normalized)) {
            throw new IllegalArgumentException("Role must be USER or ADMIN.");
        }
        user.setRoll(normalized);
        user.setUpdatedAt(Instant.now());
        return userRepository.save(user);
    }

    public User findById(String id) {
        if (!ObjectId.isValid(id)) {
            return null;
        }
        return userRepository.findById(id).orElse(null);
    }

    private String clean(String value) {
        if (value == null) return null;
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private String cleanOrDefault(String value, String fallback) {
        String cleaned = clean(value);
        return cleaned == null ? fallback : cleaned;
    }

    private String sha256(String value) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest(value.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hash);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 unavailable", e);
        }
    }

    private static final class LoginAttemptWindow {
        private final Instant startedAt;
        private int count;

        private LoginAttemptWindow(Instant startedAt, int count) {
            this.startedAt = startedAt;
            this.count = count;
        }
    }
}

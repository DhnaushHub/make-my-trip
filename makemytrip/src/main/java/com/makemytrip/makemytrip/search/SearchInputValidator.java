package com.makemytrip.makemytrip.search;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.time.format.DateTimeParseException;
import java.util.Locale;
import java.util.Optional;
import java.util.regex.Pattern;

public final class SearchInputValidator {

    public static final ZoneId IST_ZONE = ZoneId.of("Asia/Kolkata");

    private SearchInputValidator() {
    }

    public static Optional<String> routeProblem(String source, String destination) {
        if (normalize(source).isEmpty() || normalize(destination).isEmpty()) {
            return Optional.of("Choose both an origin and a destination.");
        }
        if (normalize(source).equals(normalize(destination))) {
            return Optional.of("Origin and destination must be different.");
        }
        return Optional.empty();
    }

    public static Optional<String> destinationProblem(String destination) {
        return normalize(destination).isEmpty()
                ? Optional.of("Choose a destination.")
                : Optional.empty();
    }

    public static Optional<String> futureOrTodayDateProblem(String value, String label) {
        try {
            LocalDate date = LocalDate.parse(value == null ? "" : value.trim());
            if (date.isBefore(LocalDate.now(IST_ZONE))) {
                return Optional.of(label + " cannot be in the past.");
            }
            return Optional.empty();
        } catch (DateTimeParseException exception) {
            return Optional.of(label + " must use YYYY-MM-DD format.");
        }
    }

    public static Optional<String> futureDateTimeProblem(String dateValue, String timeValue, String label) {
        Optional<String> dateProblem = futureOrTodayDateProblem(dateValue, label);
        if (dateProblem.isPresent()) {
            return dateProblem;
        }
        if (timeValue == null || timeValue.isBlank()) {
            return Optional.empty();
        }
        try {
            LocalDate date = LocalDate.parse(dateValue.trim());
            LocalTime time = LocalTime.parse(timeValue.trim());
            ZonedDateTime requested = ZonedDateTime.of(LocalDateTime.of(date, time), IST_ZONE);
            if (requested.isBefore(ZonedDateTime.now(IST_ZONE))) {
                return Optional.of(label + " time has already passed in Asia/Kolkata.");
            }
            return Optional.empty();
        } catch (DateTimeParseException exception) {
            return Optional.of(label + " time must use HH:mm format.");
        }
    }

    public static Optional<String> hotelDateProblem(String checkIn, String checkOut) {
        Optional<String> checkInProblem = futureOrTodayDateProblem(checkIn, "Check-in date");
        if (checkInProblem.isPresent()) {
            return checkInProblem;
        }
        try {
            LocalDate in = LocalDate.parse(checkIn.trim());
            LocalDate out = LocalDate.parse(checkOut == null ? "" : checkOut.trim());
            return out.isAfter(in)
                    ? Optional.empty()
                    : Optional.of("Check-out date must be after check-in date.");
        } catch (DateTimeParseException exception) {
            return Optional.of("Check-out date must use YYYY-MM-DD format.");
        }
    }

    public static String normalize(String value) {
        return value == null
                ? ""
                : value.trim().replaceAll("\\s+", " ").toLowerCase(Locale.ROOT);
    }

    public static boolean samePlace(String first, String second) {
        return normalize(first).equals(normalize(second));
    }

    /**
     * Matches a persisted city/station value exactly while allowing harmless
     * differences in case and whitespace. Each requested token is escaped, so
     * user input cannot change the MongoDB regular expression.
     */
    public static Pattern locationPattern(String value) {
        String normalized = normalize(value);
        String body = java.util.Arrays.stream(normalized.split(" "))
                .map(Pattern::quote)
                .collect(java.util.stream.Collectors.joining("\\s+"));
        return Pattern.compile("^\\s*" + body + "\\s*$", Pattern.CASE_INSENSITIVE);
    }

    /**
     * Matches an exact city/station name or its standard transit hub suffix
     * (e.g., "Chennai" matches "Chennai", "Chennai Junction", "Chennai Central",
     * "Chennai Railway Station", "Chennai Airport") without matching unrelated cities.
     */
    public static Pattern stationOrHubPattern(String value) {
        String normalized = normalize(value);
        String body = java.util.Arrays.stream(normalized.split(" "))
                .map(Pattern::quote)
                .collect(java.util.stream.Collectors.joining("\\s+"));
        return Pattern.compile(
                "^\\s*" + body + "(?:\\s+(?:junction|central|railway\\s+station|airport|bus\\s+stand|terminal))?\\s*$",
                Pattern.CASE_INSENSITIVE
        );
    }

    /**
     * Case-insensitive partial match. User tokens are quoted so they cannot
     * change the MongoDB regular expression.
     */
    public static Pattern containsLocationPattern(String value) {
        String normalized = normalize(value);
        if (normalized.length() < 2) {
            return locationPattern(value);
        }
        String body = java.util.Arrays.stream(normalized.split(" "))
                .filter(token -> !token.isBlank())
                .map(Pattern::quote)
                .collect(java.util.stream.Collectors.joining("\\s+"));
        return Pattern.compile(body, Pattern.CASE_INSENSITIVE);
    }

    public static Optional<String> priceRangeProblem(Double minPrice, Double maxPrice) {
        if (minPrice != null && minPrice < 0) {
            return Optional.of("Minimum price cannot be negative.");
        }
        if (maxPrice != null && maxPrice < 0) {
            return Optional.of("Maximum price cannot be negative.");
        }
        if (minPrice != null && maxPrice != null && minPrice > maxPrice) {
            return Optional.of("Minimum price cannot be greater than maximum price.");
        }
        return Optional.empty();
    }
}

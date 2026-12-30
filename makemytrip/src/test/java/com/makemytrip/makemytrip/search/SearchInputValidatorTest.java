package com.makemytrip.makemytrip.search;

import org.junit.jupiter.api.Test;

import java.time.LocalDate;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class SearchInputValidatorTest {

    @Test
    void routeValidationRejectsMissingAndRepeatedLocations() {
        assertTrue(SearchInputValidator.routeProblem("", "Goa").isPresent());
        assertTrue(SearchInputValidator.routeProblem("  Mumbai", "mumbai ").isPresent());
        assertFalse(SearchInputValidator.routeProblem("Mumbai", "Goa").isPresent());
    }

    @Test
    void datesMustUseIsoFormatAndCannotBePast() {
        assertTrue(SearchInputValidator.futureOrTodayDateProblem("not-a-date", "Travel date").isPresent());
        assertTrue(SearchInputValidator.futureOrTodayDateProblem(LocalDate.now().minusDays(1).toString(), "Travel date").isPresent());
        assertFalse(SearchInputValidator.futureOrTodayDateProblem(LocalDate.now().plusDays(1).toString(), "Travel date").isPresent());
    }

    @Test
    void hotelCheckOutMustFollowCheckIn() {
        String date = LocalDate.now().plusDays(2).toString();
        assertTrue(SearchInputValidator.hotelDateProblem(date, date).isPresent());
        assertFalse(SearchInputValidator.hotelDateProblem(date, LocalDate.now().plusDays(3).toString()).isPresent());
    }

    @Test
    void normalizationEliminatesCaseAndWhitespaceRouteMismatches() {
        assertEquals("new delhi", SearchInputValidator.normalize("  New   Delhi  "));
        assertTrue(SearchInputValidator.samePlace("New   Delhi", " new delhi "));
    }

    @Test
    void locationPatternMatchesOnlyTheRequestedPlaceSafely() {
        assertTrue(SearchInputValidator.locationPattern("New Delhi")
                .matcher("  NEW\tDelhi  ").matches());
        assertFalse(SearchInputValidator.locationPattern("New Delhi")
                .matcher("New Delhi Airport").matches());
        assertTrue(SearchInputValidator.locationPattern("C++ City")
                .matcher("c++ city").matches());
    }

    @Test
    void containsLocationPatternSupportsPartialCaseInsensitiveMatches() {
        assertTrue(SearchInputValidator.containsLocationPattern("than")
                .matcher("Thanjavur").find());
        assertTrue(SearchInputValidator.containsLocationPattern("New Del")
                .matcher("New Delhi").find());
        assertFalse(SearchInputValidator.containsLocationPattern("xyz")
                .matcher("Mumbai").find());
    }

    @Test
    void priceRangeRejectsNegativeAndInvertedBounds() {
        assertTrue(SearchInputValidator.priceRangeProblem(-1d, 100d).isPresent());
        assertTrue(SearchInputValidator.priceRangeProblem(500d, 100d).isPresent());
        assertFalse(SearchInputValidator.priceRangeProblem(100d, 500d).isPresent());
    }
}

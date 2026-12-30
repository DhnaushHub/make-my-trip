package com.makemytrip.makemytrip.search;

/**
 * A machine-readable result state for travel search. Empty results are not an
 * error by themselves, so callers can distinguish them from configuration and
 * validation problems.
 */
public enum TravelSearchStatus {
    RESULTS,
    NO_RESULTS,
    INVALID_ROUTE,
    INVALID_TRAVEL_DATE,
    PROVIDER_NOT_CONFIGURED,
    PROVIDER_UNAVAILABLE
}

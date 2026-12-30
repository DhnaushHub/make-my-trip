package com.makemytrip.makemytrip.e2e;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfSystemProperty;
import org.openqa.selenium.By;
import org.openqa.selenium.support.ui.ExpectedConditions;

import static org.junit.jupiter.api.Assertions.assertTrue;

@EnabledIfSystemProperty(named = "selenium", matches = "true")
class ProtectedRouteSeleniumTest extends SeleniumTestSupport {

    @Test
    void unauthenticatedBookingsRedirectToSignIn() {
        driver.get(frontendUrl() + "/bookings");

        waitForPage().until(ExpectedConditions.urlContains("/auth/login"));
        assertTrue(driver.findElement(
                By.xpath("//h1[normalize-space()='Sign in to MakeMyTrip']")).isDisplayed()
        );
    }
}

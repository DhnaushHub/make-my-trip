package com.makemytrip.makemytrip.e2e;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfSystemProperty;
import org.openqa.selenium.By;
import org.openqa.selenium.support.ui.ExpectedConditions;

import static org.junit.jupiter.api.Assertions.assertEquals;

@EnabledIfSystemProperty(named = "selenium", matches = "true")
class LoginPageSeleniumTest extends SeleniumTestSupport {

    @Test
    void loginPageLoadsWithBackendOnline() {
        driver.get(frontendUrl() + "/auth/login");

        assertEquals(
                "Sign in to MakeMyTrip",
                waitForPage().until(ExpectedConditions.visibilityOfElementLocated(
                        By.xpath("//h1[normalize-space()='Sign in to MakeMyTrip']"))).getText()
        );
        assertEquals(
                "Backend authentication online",
                driver.findElement(By.className("pill-badge")).getText().trim()
        );
    }
}

package com.makemytrip.makemytrip.e2e;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfSystemProperty;
import org.openqa.selenium.By;
import org.openqa.selenium.support.ui.ExpectedConditions;

import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertFalse;

@EnabledIfSystemProperty(named = "selenium", matches = "true")
class InvalidLoginSeleniumTest extends SeleniumTestSupport {

    @Test
    void invalidCredentialsShowAnInlineError() {
        driver.get(frontendUrl() + "/auth/login");
        waitForPage().until(
                ExpectedConditions.visibilityOfElementLocated(By.id("login-email"))
        ).sendKeys(
                "selenium-" + UUID.randomUUID() + "@example.invalid"
        );
        driver.findElement(By.id("login-password")).sendKeys("InvalidPassword123!");
        driver.findElement(By.cssSelector("button[type='submit']")).click();

        String message = waitForPage().until(
                ExpectedConditions.visibilityOfElementLocated(By.cssSelector("[role='alert']"))
        ).getText();
        assertFalse(message.isBlank());
    }
}

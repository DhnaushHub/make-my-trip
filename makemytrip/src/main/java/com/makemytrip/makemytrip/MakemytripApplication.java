package com.makemytrip.makemytrip;

import com.makemytrip.makemytrip.config.DemoPricingProperties;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.autoconfigure.security.servlet.UserDetailsServiceAutoConfiguration;
import org.springframework.boot.context.properties.EnableConfigurationProperties;

/**
 * Application entry point.
 *
 * NOTE: previously this class printed the MongoDB URI / database name to
 * stdout on every boot via a CommandLineRunner. That is a credential-leak
 * risk (URIs can embed usernames/passwords and end up in log aggregators),
 * so it has been removed. Use Spring's own startup logs / actuator /health
 * endpoint if you need to confirm configuration at runtime.
 */
@SpringBootApplication(exclude = UserDetailsServiceAutoConfiguration.class)
@EnableConfigurationProperties(DemoPricingProperties.class)
public class MakemytripApplication {

    public static void main(String[] args) {
        SpringApplication.run(MakemytripApplication.class, args);
    }
}

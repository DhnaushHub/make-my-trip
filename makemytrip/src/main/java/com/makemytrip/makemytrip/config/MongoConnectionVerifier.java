package com.makemytrip.makemytrip.config;

import org.bson.Document;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

@Configuration
public class MongoConnectionVerifier {

    private static final Logger logger = LoggerFactory.getLogger(MongoConnectionVerifier.class);

    @Bean
    @Order(Ordered.HIGHEST_PRECEDENCE)
    CommandLineRunner verifyMongoConnection(MongoTemplate mongoTemplate) {
        return args -> {
            try {
                Document ping = mongoTemplate.executeCommand(new Document("ping", 1));
                Object result = ping == null ? null : ping.get("ok");
                if (!(result instanceof Number number) || number.doubleValue() != 1.0) {
                    throw new IllegalStateException();
                }
            } catch (RuntimeException exception) {
                // Keep the HTTP service running so readiness and database-backed
                // searches can report the outage instead of disguising it as a
                // generic backend startup failure.
                logger.warn("MongoDB is unavailable at startup; health and search endpoints will report the outage.");
            }
        };
    }
}

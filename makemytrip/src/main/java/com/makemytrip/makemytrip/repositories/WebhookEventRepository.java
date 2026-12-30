package com.makemytrip.makemytrip.repositories;

import com.makemytrip.makemytrip.models.WebhookEvent;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.Optional;

public interface WebhookEventRepository extends MongoRepository<WebhookEvent, String> {
    Optional<WebhookEvent> findByProviderEventId(String providerEventId);
    Optional<WebhookEvent> findByProviderOrderIdAndProviderPaymentId(String providerOrderId, String providerPaymentId);
}

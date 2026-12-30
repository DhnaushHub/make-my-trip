package com.makemytrip.makemytrip.repositories;

import com.makemytrip.makemytrip.models.PricingConfiguration;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

@Repository
public interface PricingConfigurationRepository extends MongoRepository<PricingConfiguration, String> {
    List<PricingConfiguration> findByServiceTypeIgnoreCaseAndActiveTrue(String serviceType);
    List<PricingConfiguration> findByServiceTypeIgnoreCaseAndActiveTrueOrderByEffectiveFromDesc(String serviceType);
    List<PricingConfiguration> findByActiveTrue();
    List<PricingConfiguration> findByServiceType(String serviceType);
}

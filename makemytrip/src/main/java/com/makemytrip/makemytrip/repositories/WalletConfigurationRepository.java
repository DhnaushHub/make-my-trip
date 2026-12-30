package com.makemytrip.makemytrip.repositories;

import com.makemytrip.makemytrip.models.WalletConfiguration;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface WalletConfigurationRepository extends MongoRepository<WalletConfiguration, String> {

    /**
     * Find the currently active configuration.
     */
    Optional<WalletConfiguration> findByActiveTrue();

    /**
     * Find configuration by version.
     */
    Optional<WalletConfiguration> findByVersion(Integer version);
}

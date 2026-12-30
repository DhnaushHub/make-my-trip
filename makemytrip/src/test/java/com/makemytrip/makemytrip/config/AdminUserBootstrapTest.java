package com.makemytrip.makemytrip.config;

import com.makemytrip.makemytrip.models.User;
import com.makemytrip.makemytrip.repositories.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.*;

class AdminUserBootstrapTest {

    @Test
    void requiresCredentialsWhenAdminBootstrapIsEnabled() {
        DataSeeder seeder = new DataSeeder();

        assertThrows(IllegalStateException.class, () ->
                seeder.seedAdminUser(mock(UserRepository.class), mock(PasswordEncoder.class), "", "")
        );
    }

    @Test
    void hashesAndUsesTheConfiguredAdminCredentials() throws Exception {
        UserRepository userRepository = mock(UserRepository.class);
        PasswordEncoder passwordEncoder = mock(PasswordEncoder.class);
        when(userRepository.existsByEmail("admin@example.test")).thenReturn(false);
        when(passwordEncoder.encode("safe-test-password")).thenReturn("encoded-password");

        CommandLineRunner runner = new DataSeeder().seedAdminUser(
                userRepository, passwordEncoder, " Admin@Example.Test ", "safe-test-password"
        );
        runner.run();

        org.mockito.ArgumentCaptor<User> userCaptor = org.mockito.ArgumentCaptor.forClass(User.class);
        verify(userRepository).save(userCaptor.capture());
        assertEquals("admin@example.test", userCaptor.getValue().getEmail());
        assertEquals("encoded-password", userCaptor.getValue().getPassword());
        verify(passwordEncoder).encode("safe-test-password");
    }
}

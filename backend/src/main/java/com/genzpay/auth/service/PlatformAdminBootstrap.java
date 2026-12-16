package com.genzpay.auth.service;

import com.genzpay.auth.domain.User;
import com.genzpay.auth.repository.UserRepository;
import java.util.Locale;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
public class PlatformAdminBootstrap implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(PlatformAdminBootstrap.class);
    private static final String DEFAULT_NAME = "Platform Admin";

    private final PlatformAdminProperties properties;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public PlatformAdminBootstrap(PlatformAdminProperties properties, UserRepository userRepository,
            PasswordEncoder passwordEncoder) {
        this.properties = properties;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (!properties.configured()) {
            log.info("No platform admin configured; set GENZPAY_ADMIN_EMAIL and GENZPAY_ADMIN_PASSWORD to create one");
            return;
        }
        String email = properties.email().trim().toLowerCase(Locale.ROOT);
        if (userRepository.existsByEmail(email)) {
            return;
        }
        String name = properties.fullName() == null || properties.fullName().isBlank()
                ? DEFAULT_NAME : properties.fullName().trim();
        userRepository.save(User.platformAdmin(email, passwordEncoder.encode(properties.password()), name));
        log.info("Created platform admin {}", email);
    }
}

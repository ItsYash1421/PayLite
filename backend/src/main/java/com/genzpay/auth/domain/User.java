package com.genzpay.auth.domain;

import com.genzpay.common.security.AuthenticatedUser;
import com.genzpay.common.security.Role;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;
import org.hibernate.annotations.CreationTimestamp;

@Entity
@Table(name = "users")
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false, length = 254)
    private String email;

    @Column(name = "password_hash", nullable = false, length = 100)
    private String passwordHash;

    @Column(name = "full_name", nullable = false, length = 120)
    private String fullName;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private Role role;

    @Column(name = "merchant_id")
    private UUID merchantId;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    protected User() {
    }

    private User(String email, String passwordHash, String fullName, Role role, UUID merchantId) {
        this.email = email;
        this.passwordHash = passwordHash;
        this.fullName = fullName;
        this.role = role;
        this.merchantId = merchantId;
    }

    public static User customer(String email, String passwordHash, String fullName) {
        return new User(email, passwordHash, fullName, Role.CUSTOMER, null);
    }

    public static User merchantAdmin(String email, String passwordHash, String fullName, UUID merchantId) {
        return new User(email, passwordHash, fullName, Role.MERCHANT_ADMIN, merchantId);
    }

    public static User merchantViewer(String email, String passwordHash, String fullName, UUID merchantId) {
        return new User(email, passwordHash, fullName, Role.MERCHANT_VIEWER, merchantId);
    }

    public static User platformAdmin(String email, String passwordHash, String fullName) {
        return new User(email, passwordHash, fullName, Role.PLATFORM_ADMIN, null);
    }

    public AuthenticatedUser toPrincipal() {
        return new AuthenticatedUser(id, email, role, merchantId);
    }

    public UUID getId() {
        return id;
    }

    public String getEmail() {
        return email;
    }

    public String getPasswordHash() {
        return passwordHash;
    }

    public String getFullName() {
        return fullName;
    }

    public Role getRole() {
        return role;
    }

    public UUID getMerchantId() {
        return merchantId;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}

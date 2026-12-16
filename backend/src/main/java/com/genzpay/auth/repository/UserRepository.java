package com.genzpay.auth.repository;

import com.genzpay.auth.domain.User;
import com.genzpay.common.security.Role;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface UserRepository extends JpaRepository<User, UUID> {

    Optional<User> findByEmail(String email);

    boolean existsByEmail(String email);

    List<User> findByMerchantIdInAndRole(Collection<UUID> merchantIds, Role role);

    Optional<User> findFirstByMerchantIdAndRoleOrderByCreatedAtAsc(UUID merchantId, Role role);

    List<User> findByMerchantIdOrderByCreatedAtAsc(UUID merchantId);
}

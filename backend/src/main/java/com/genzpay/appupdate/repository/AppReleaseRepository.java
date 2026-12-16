package com.genzpay.appupdate.repository;

import com.genzpay.appupdate.domain.AppPlatform;
import com.genzpay.appupdate.domain.AppRelease;
import com.genzpay.appupdate.domain.AppReleaseStatus;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface AppReleaseRepository extends JpaRepository<AppRelease, UUID> {

    @Query(value = "select 1 from (select pg_advisory_xact_lock(hashtext(:key))) as held", nativeQuery = true)
    Integer lockReleaseLine(@Param("key") String key);

    @Query("select coalesce(max(r.label), 0) from AppRelease r "
            + "where r.platform = :platform and r.runtimeVersion = :runtimeVersion")
    int highestLabel(@Param("platform") AppPlatform platform, @Param("runtimeVersion") String runtimeVersion);

    Optional<AppRelease> findFirstByPlatformAndRuntimeVersionAndStatusOrderByLabelDesc(AppPlatform platform,
            String runtimeVersion, AppReleaseStatus status);

    boolean existsByPlatformAndRuntimeVersionAndStatusAndMandatoryTrueAndLabelGreaterThan(AppPlatform platform,
            String runtimeVersion, AppReleaseStatus status, int label);

    List<AppRelease> findTop50ByOrderByCreatedAtDesc();
}

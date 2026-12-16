package com.genzpay.appupdate.repository;

import com.genzpay.appupdate.domain.UpdateBlob;
import java.util.Collection;
import java.util.Set;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface UpdateBlobRepository extends JpaRepository<UpdateBlob, String> {

    @Query("select b.sha256 from UpdateBlob b where b.sha256 in :hashes")
    Set<String> storedAmong(@Param("hashes") Collection<String> hashes);
}

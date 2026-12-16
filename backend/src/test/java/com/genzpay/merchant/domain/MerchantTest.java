package com.genzpay.merchant.domain;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.genzpay.common.error.ApiException;
import java.time.Instant;
import org.junit.jupiter.api.Test;

class MerchantTest {

    private static final Instant NOW = Instant.parse("2026-12-16T10:00:00Z");

    @Test
    void walksThroughReviewToActive() {
        Merchant merchant = new Merchant("Brew & Bytes");
        assertThat(merchant.getStatus()).isEqualTo(MerchantStatus.PENDING_KYC);

        merchant.submitKyc(NOW);
        merchant.approve("brewbytes1234", NOW);

        assertThat(merchant.isActive()).isTrue();
        assertThat(merchant.getHandle()).isEqualTo("brewbytes1234");
        assertThat(merchant.getKycSubmittedAt()).isEqualTo(NOW);
        assertThat(merchant.getActivatedAt()).isEqualTo(NOW);
    }

    @Test
    void rejectionKeepsReasonUntilResubmitted() {
        Merchant merchant = new Merchant("Brew & Bytes");
        merchant.submitKyc(NOW);
        merchant.reject("PAN does not match");
        assertThat(merchant.getStatusReason()).isEqualTo("PAN does not match");

        merchant.submitKyc(NOW.plusSeconds(60));

        assertThat(merchant.getStatus()).isEqualTo(MerchantStatus.UNDER_REVIEW);
        assertThat(merchant.getStatusReason()).isNull();
    }

    @Test
    void reinstatingKeepsTheOriginalHandle() {
        Merchant merchant = new Merchant("Brew & Bytes");
        merchant.submitKyc(NOW);
        merchant.approve("brewbytes1234", NOW);
        merchant.suspend("Risk review");
        merchant.reinstate();

        assertThat(merchant.isActive()).isTrue();
        assertThat(merchant.getHandle()).isEqualTo("brewbytes1234");
    }

    @Test
    void refusesMovesTheStateMachineDoesNotAllow() {
        Merchant merchant = new Merchant("Brew & Bytes");

        assertThatThrownBy(() -> merchant.approve("brewbytes1234", NOW)).isInstanceOf(ApiException.class);
        assertThatThrownBy(() -> merchant.suspend("No")).isInstanceOf(ApiException.class);
        assertThat(merchant.getStatus()).isEqualTo(MerchantStatus.PENDING_KYC);
    }

    @Test
    void businessTypeMatchesThePanHolderCode() {
        assertThat(BusinessType.PROPRIETORSHIP.matchesPan("ABCPM1234K")).isTrue();
        assertThat(BusinessType.PRIVATE_LIMITED.matchesPan("ABCPM1234K")).isFalse();
        assertThat(BusinessType.PRIVATE_LIMITED.matchesPan("ABCCM1234K")).isTrue();
    }
}

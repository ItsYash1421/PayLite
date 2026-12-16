package com.genzpay.appconfig.service;

import com.genzpay.appconfig.domain.BannerAudience;

public record AudienceFacts(boolean hasPayments, long coins) {

    public boolean matches(BannerAudience audience) {
        return switch (audience) {
            case EVERYONE -> true;
            case NO_PAYMENTS -> !hasPayments;
            case HAS_PAYMENTS -> hasPayments;
            case HAS_COINS -> coins > 0;
        };
    }
}

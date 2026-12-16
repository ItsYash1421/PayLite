package com.genzpay.merchant.api;

import com.genzpay.merchant.domain.MerchantEventType;
import java.time.Instant;

public record MerchantEventResponse(MerchantEventType type, String actorName, String note, Instant createdAt) {
}

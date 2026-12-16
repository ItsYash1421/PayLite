package com.genzpay.spend.api;

import java.util.UUID;

public record SpendShopResponse(UUID merchantId, String name, long totalPaise, long count) {
}

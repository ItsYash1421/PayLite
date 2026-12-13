package com.genzpay.ledger.domain;

import java.util.UUID;

public record PostingLine(UUID accountId, long amountPaise) {
}

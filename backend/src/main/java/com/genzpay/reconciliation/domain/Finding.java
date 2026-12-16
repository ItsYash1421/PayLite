package com.genzpay.reconciliation.domain;

import java.util.UUID;

public record Finding(MismatchKind kind, ReferenceType referenceType, UUID referenceId, String reference,
        Long expectedPaise, Long actualPaise, String detail) {
}

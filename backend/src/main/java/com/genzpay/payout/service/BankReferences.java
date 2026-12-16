package com.genzpay.payout.service;

import java.security.SecureRandom;
import java.time.Clock;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.Locale;
import org.springframework.stereotype.Component;

@Component
public class BankReferences {

    private static final DateTimeFormatter DAY = DateTimeFormatter.ofPattern("yyMMdd").withZone(ZoneOffset.UTC);

    private final SecureRandom random = new SecureRandom();
    private final Clock clock;

    public BankReferences(Clock clock) {
        this.clock = clock;
    }

    public String next() {
        return "GPAY" + DAY.format(clock.instant()) + String.format(Locale.ROOT, "%08d", random.nextInt(100_000_000));
    }
}

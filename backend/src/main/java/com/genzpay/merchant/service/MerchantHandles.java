package com.genzpay.merchant.service;

import com.genzpay.merchant.repository.MerchantRepository;
import java.security.SecureRandom;
import java.util.Locale;
import org.springframework.stereotype.Component;

@Component
public class MerchantHandles {

    private static final int MAX_STEM = 14;
    private static final int ATTEMPTS = 20;
    private static final String FALLBACK_STEM = "merchant";

    private final MerchantRepository merchantRepository;
    private final SecureRandom random = new SecureRandom();

    public MerchantHandles(MerchantRepository merchantRepository) {
        this.merchantRepository = merchantRepository;
    }

    public String generate(String merchantName) {
        String stem = stemOf(merchantName);
        for (int attempt = 0; attempt < ATTEMPTS; attempt++) {
            String candidate = stem + String.format(Locale.ROOT, "%04d", random.nextInt(10_000));
            if (!merchantRepository.existsByHandle(candidate)) {
                return candidate;
            }
        }
        throw new IllegalStateException("Could not find a free handle for " + merchantName);
    }

    static String stemOf(String merchantName) {
        String letters = merchantName.toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9]", "");
        if (letters.length() < 3) {
            return FALLBACK_STEM;
        }
        return letters.length() > MAX_STEM ? letters.substring(0, MAX_STEM) : letters;
    }
}

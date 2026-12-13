package com.genzpay.ledger.domain;

import com.genzpay.common.error.ApiException;
import com.genzpay.common.error.ErrorCode;
import com.genzpay.common.money.Money;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;

public final class JournalDraft {

    public static final int MAX_REFERENCE_LENGTH = 100;

    private final JournalType type;
    private final String reference;
    private final String description;
    private final List<PostingLine> lines;

    private JournalDraft(JournalType type, String reference, String description, List<PostingLine> lines) {
        this.type = type;
        this.reference = reference;
        this.description = description;
        this.lines = List.copyOf(lines);
    }

    public static Builder builder(JournalType type, String reference) {
        return new Builder(type, reference);
    }

    public JournalType type() {
        return type;
    }

    public String reference() {
        return reference;
    }

    public String description() {
        return description;
    }

    public List<PostingLine> lines() {
        return lines;
    }

    public Set<UUID> accountIds() {
        Set<UUID> ids = new HashSet<>();
        lines.forEach(line -> ids.add(line.accountId()));
        return ids;
    }

    public static final class Builder {

        private final JournalType type;
        private final String reference;
        private final List<PostingLine> lines = new ArrayList<>();
        private String description;

        private Builder(JournalType type, String reference) {
            this.type = type;
            this.reference = reference;
        }

        public Builder description(String description) {
            this.description = description;
            return this;
        }

        public Builder debit(UUID accountId, Money amount) {
            lines.add(new PostingLine(accountId, requirePositive(amount).paise()));
            return this;
        }

        public Builder credit(UUID accountId, Money amount) {
            lines.add(new PostingLine(accountId, Math.negateExact(requirePositive(amount).paise())));
            return this;
        }

        public JournalDraft build() {
            if (type == null) {
                throw invalid("Journal type is required");
            }
            if (reference == null || reference.isBlank() || reference.length() > MAX_REFERENCE_LENGTH) {
                throw invalid("Journal reference must be 1 to " + MAX_REFERENCE_LENGTH + " characters");
            }
            if (lines.size() < 2) {
                throw invalid("A journal needs at least two postings");
            }
            Set<UUID> seen = new HashSet<>();
            long sum = 0;
            for (PostingLine line : lines) {
                if (line.accountId() == null) {
                    throw invalid("Every posting needs an account");
                }
                if (!seen.add(line.accountId())) {
                    throw invalid("An account may appear only once in a journal");
                }
                sum = Math.addExact(sum, line.amountPaise());
            }
            if (sum != 0) {
                throw new ApiException(ErrorCode.UNBALANCED_JOURNAL,
                        "Journal postings sum to " + sum + " paise instead of zero");
            }
            return new JournalDraft(type, reference, description, lines);
        }

        private static Money requirePositive(Money amount) {
            if (amount == null || !amount.isPositive()) {
                throw invalid("Posting amounts must be positive");
            }
            return amount;
        }

        private static ApiException invalid(String message) {
            return new ApiException(ErrorCode.INVALID_JOURNAL, message);
        }
    }
}

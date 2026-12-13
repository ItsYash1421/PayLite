package com.genzpay.common.money;

public record Money(long paise) implements Comparable<Money> {

    public static final Money ZERO = new Money(0);
    public static final String CURRENCY = "INR";
    private static final long PAISE_PER_RUPEE = 100;

    public static Money ofPaise(long paise) {
        return new Money(paise);
    }

    public static Money ofRupees(long rupees) {
        return new Money(Math.multiplyExact(rupees, PAISE_PER_RUPEE));
    }

    public Money plus(Money other) {
        return new Money(Math.addExact(paise, other.paise));
    }

    public Money minus(Money other) {
        return new Money(Math.subtractExact(paise, other.paise));
    }

    public Money negate() {
        return new Money(Math.negateExact(paise));
    }

    public boolean isZero() {
        return paise == 0;
    }

    public boolean isPositive() {
        return paise > 0;
    }

    public boolean isNegative() {
        return paise < 0;
    }

    public boolean isLessThan(Money other) {
        return compareTo(other) < 0;
    }

    @Override
    public int compareTo(Money other) {
        return Long.compare(paise, other.paise);
    }

    public String display() {
        String sign = paise < 0 ? "-" : "";
        long absolute = Math.abs(paise);
        long rupees = absolute / PAISE_PER_RUPEE;
        long fraction = absolute % PAISE_PER_RUPEE;
        return sign + "₹" + groupIndian(Long.toString(rupees)) + "." + String.format("%02d", fraction);
    }

    private static String groupIndian(String digits) {
        if (digits.length() <= 3) {
            return digits;
        }
        String lastThree = digits.substring(digits.length() - 3);
        String head = digits.substring(0, digits.length() - 3);
        StringBuilder grouped = new StringBuilder();
        int firstGroup = head.length() % 2 == 0 ? 2 : 1;
        grouped.append(head, 0, firstGroup);
        for (int i = firstGroup; i < head.length(); i += 2) {
            grouped.append(',').append(head, i, i + 2);
        }
        return grouped.append(',').append(lastThree).toString();
    }
}

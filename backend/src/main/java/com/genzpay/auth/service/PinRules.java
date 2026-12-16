package com.genzpay.auth.service;

public final class PinRules {

    private PinRules() {
    }

    public static boolean isWeak(String pin) {
        return allSame(pin) || steps(pin, 1) || steps(pin, -1);
    }

    private static boolean allSame(String pin) {
        return pin.chars().distinct().count() == 1;
    }

    private static boolean steps(String pin, int step) {
        for (int i = 1; i < pin.length(); i++) {
            if (pin.charAt(i) - pin.charAt(i - 1) != step) {
                return false;
            }
        }
        return true;
    }
}

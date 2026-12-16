package com.genzpay.merchant.domain;

public enum BusinessType {
    PROPRIETORSHIP('P'),
    PARTNERSHIP('F'),
    LLP('F'),
    PRIVATE_LIMITED('C'),
    PUBLIC_LIMITED('C');

    private final char panHolderCode;

    BusinessType(char panHolderCode) {
        this.panHolderCode = panHolderCode;
    }

    public boolean matchesPan(String pan) {
        return pan != null && pan.length() == 10 && pan.charAt(3) == panHolderCode;
    }
}

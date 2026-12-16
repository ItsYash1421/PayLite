package com.genzpay.appconfig.service;

import com.genzpay.appconfig.domain.ImageFacts;
import com.genzpay.common.error.ApiException;
import com.genzpay.common.error.ErrorCode;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import javax.imageio.ImageIO;

public final class ImageInspector {

    public static final int MAX_BYTES = 1_048_576;
    public static final int MAX_SIDE = 4096;

    private static final byte[] PNG = {(byte) 0x89, 'P', 'N', 'G'};
    private static final byte[] JPEG = {(byte) 0xFF, (byte) 0xD8, (byte) 0xFF};

    private ImageInspector() {
    }

    public static ImageFacts inspect(byte[] bytes) {
        if (bytes == null || bytes.length == 0 || bytes.length > MAX_BYTES) {
            throw rejected();
        }
        String contentType = startsWith(bytes, PNG) ? "image/png" : startsWith(bytes, JPEG) ? "image/jpeg" : null;
        if (contentType == null) {
            throw rejected();
        }
        BufferedImage image = decode(bytes);
        if (image.getWidth() > MAX_SIDE || image.getHeight() > MAX_SIDE) {
            throw rejected();
        }
        return new ImageFacts(contentType, image.getWidth(), image.getHeight(), sha256(bytes));
    }

    private static BufferedImage decode(byte[] bytes) {
        try {
            BufferedImage image = ImageIO.read(new ByteArrayInputStream(bytes));
            if (image == null) {
                throw rejected();
            }
            return image;
        } catch (IOException exception) {
            throw rejected();
        }
    }

    private static boolean startsWith(byte[] bytes, byte[] prefix) {
        if (bytes.length < prefix.length) {
            return false;
        }
        for (int index = 0; index < prefix.length; index++) {
            if (bytes[index] != prefix[index]) {
                return false;
            }
        }
        return true;
    }

    private static String sha256(byte[] bytes) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(bytes));
        } catch (NoSuchAlgorithmException exception) {
            throw new IllegalStateException(exception);
        }
    }

    private static ApiException rejected() {
        return new ApiException(ErrorCode.IMAGE_NOT_ACCEPTED);
    }
}

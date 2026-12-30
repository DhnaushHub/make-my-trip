package com.makemytrip.makemytrip.security;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;

public final class HmacSignatureUtils {

    private HmacSignatureUtils() {
    }

    public static boolean constantTimeEquals(String expected, String provided) {
        if (expected == null || provided == null) {
            return false;
        }
        return MessageDigest.isEqual(
                expected.getBytes(StandardCharsets.UTF_8),
                provided.getBytes(StandardCharsets.UTF_8)
        );
    }
}

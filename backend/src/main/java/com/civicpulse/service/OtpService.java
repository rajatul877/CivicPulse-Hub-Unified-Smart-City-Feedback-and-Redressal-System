package com.civicpulse.service;

import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.Map;
import java.util.Random;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class OtpService {

    private static class Entry {
        String otp;
        Instant expiresAt;
    }
    private final Map<String, Entry> store = new ConcurrentHashMap<>();
    private final Random random = new Random();

    // Rate-limiting: track requests per-email
    private static class ReqInfo {
        int count;
        Instant windowStart;
    }

    private final Map<String, ReqInfo> reqs = new ConcurrentHashMap<>();
    private final int MAX_PER_WINDOW = 5; // max 5 OTP requests
    private final long WINDOW_SECONDS = 10 * 60; // 10 minutes

    public synchronized String generateOtp(String email) {
        // rate-limit per email
        ReqInfo info = reqs.get(email);
        Instant now = Instant.now();
        if (info == null) {
            info = new ReqInfo();
            info.count = 0;
            info.windowStart = now;
            reqs.put(email, info);
        }

        if (now.isAfter(info.windowStart.plusSeconds(WINDOW_SECONDS))) {
            // reset window
            info.count = 0;
            info.windowStart = now;
        }

        if (info.count >= MAX_PER_WINDOW) {
            return null; // rate limited
        }

        info.count++;

        int val = 100000 + random.nextInt(900000);
        String otp = String.valueOf(val);
        Entry e = new Entry();
        e.otp = otp;
        e.expiresAt = Instant.now().plusSeconds(5 * 60); // 5 minutes
        store.put(email, e);
        System.out.println("[OtpService] Generated OTP for " + email + " -> " + otp);
        return otp;
    }

    public boolean validateOtp(String email, String otp) {
        Entry e = store.get(email);
        if (e == null) return false;
        if (Instant.now().isAfter(e.expiresAt)) {
            store.remove(email);
            return false;
        }
        boolean ok = e.otp.equals(otp);
        if (ok) store.remove(email);
        return ok;
    }

    // Developer helper: peek the OTP for an email (returns null if not present or expired)
    public String peekOtp(String email) {
        Entry e = store.get(email);
        if (e == null) return null;
        if (Instant.now().isAfter(e.expiresAt)) {
            store.remove(email);
            return null;
        }
        return e.otp;
    }

    // For testing/debugging
    public void clearAll() {
        store.clear();
        reqs.clear();
    }
}


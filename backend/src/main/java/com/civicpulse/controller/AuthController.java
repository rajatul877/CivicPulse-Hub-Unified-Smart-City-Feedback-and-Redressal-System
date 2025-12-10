
package com.civicpulse.controller;

import com.civicpulse.dto.AuthRequest;
import com.civicpulse.dto.AuthResponse;
import com.civicpulse.service.AuthService;
import com.civicpulse.service.OtpService;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;
    private final OtpService otpService;
    private final Logger log = LoggerFactory.getLogger(AuthController.class);
    @Value("${app.demo:false}")
    private boolean appDemo;

    public AuthController(AuthService authService, OtpService otpService) {
        this.authService = authService;
        this.otpService = otpService;
    }

    @PostMapping("/register")
    public ResponseEntity<?> register(@RequestBody AuthRequest request) {
        return authService.register(request);
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody AuthRequest request) {
        return authService.login(request);
    }

    @PostMapping("/request-otp")
    public ResponseEntity<?> requestOtp(@RequestBody Map<String, String> body) {
        String email = body.get("email");
        if (email == null || email.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("message", "email is required"));
        }
        String otp = otpService.generateOtp(email);
        if (otp == null) {
            // rate limited
            return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS).body(Map.of("message", "Too many OTP requests, please try later."));
        }

        // Don't return the OTP in the API response for safety. Log it for local demo/debugging.
        log.info("[Otp] generated for {} -> {}", email, otp);
        return ResponseEntity.ok(Map.of("message", "OTP sent (demo). Check your email or server logs."));
    }

    // Dev-only: peek last OTP for an email. Only available when app.demo=true.
    @GetMapping("/dev/last-otp")
    public ResponseEntity<?> getLastOtp(@RequestParam String email) {
        if (!appDemo) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("message", "Not available"));
        }
        String otp = otpService.peekOtp(email);
        if (otp == null) return ResponseEntity.notFound().build();
        return ResponseEntity.ok(Map.of("otp", otp));
    }
}

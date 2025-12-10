package com.civicpulse.controller;

import com.civicpulse.dto.AuthResponse;
import com.civicpulse.entity.Officer;
import com.civicpulse.repository.OfficerRepository;
import com.civicpulse.security.JwtTokenProvider;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/officer")
public class OfficerAuthController {

    private final OfficerRepository officerRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider jwtTokenProvider;

    public OfficerAuthController(OfficerRepository officerRepository, PasswordEncoder passwordEncoder, JwtTokenProvider jwtTokenProvider) {
        this.officerRepository = officerRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtTokenProvider = jwtTokenProvider;
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody Map<String, String> body) {
        String email = body.get("email");
        String password = body.get("password");
        if (email == null || password == null) {
            return ResponseEntity.badRequest().body(Map.of("message", "email and password required"));
        }

        var opt = officerRepository.findByEmail(email);
        if (opt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(new AuthResponse(null, null, null, "Invalid credentials"));
        }

        Officer officer = opt.get();
        if (!passwordEncoder.matches(password, officer.getPassword())) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(new AuthResponse(null, null, null, "Invalid credentials"));
        }

        // generate token (subject = email)
        String token = jwtTokenProvider.generateTokenFromUsername(officer.getEmail());

        return ResponseEntity.ok(new AuthResponse(token, officer.getRole(), officer.getOfficerId(), "Login successful"));
    }
}

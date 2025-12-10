package com.civicpulse.service;

import com.civicpulse.dto.AuthRequest;
import com.civicpulse.dto.AuthResponse;
import com.civicpulse.entity.User;
import com.civicpulse.entity.UserRole;
import com.civicpulse.repository.UserRepository;
import com.civicpulse.security.JwtTokenProvider;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.Optional;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider jwtTokenProvider;
    private final OtpService otpService;

    public AuthService(UserRepository userRepository, PasswordEncoder passwordEncoder, JwtTokenProvider jwtTokenProvider, OtpService otpService) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtTokenProvider = jwtTokenProvider;
        this.otpService = otpService;
    }

    public ResponseEntity<?> register(AuthRequest request) {
        try {
            System.out.println("📝 Registration attempt for: " + request.getEmail());
            // If OTP provided, validate it (demo flow)
            if (request.getOtp() != null && !request.getOtp().isEmpty()) {
                boolean ok = otpService.validateOtp(request.getEmail(), request.getOtp());
                if (!ok) {
                    System.out.println("❌ Invalid or expired OTP for: " + request.getEmail());
                    return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                            .body(new AuthResponse(null, null, null, "Invalid or expired OTP"));
                }
                System.out.println("✅ OTP validated for: " + request.getEmail());
            }

            // Prevent duplicate registration
            Optional<User> existing = userRepository.findByEmail(request.getEmail());
            if (existing.isPresent()) {
                System.out.println("⚠️ Registration attempted but user already exists: " + request.getEmail());
                return ResponseEntity.status(HttpStatus.CONFLICT)
                        .body(new AuthResponse(null, null, null, "User already exists"));
            }


            // Create new user
            User user = new User();
            user.setEmail(request.getEmail());
            user.setPassword(passwordEncoder.encode(request.getPassword()));
            user.setFullName(request.getFullName());
            user.setRole(UserRole.valueOf(request.getRole().toUpperCase()));
            user.setPhone(request.getPhone());
            user.setAddress(request.getAddress());
            user.setActive(true);

            User savedUser = userRepository.save(user);
            System.out.println("✅ User registered successfully: " + request.getEmail());

            // Generate token
            String token = jwtTokenProvider.generateTokenFromUsername(user.getEmail());

            return ResponseEntity.ok(new AuthResponse(
                    token,
                    user.getRole().name(),
                    user.getId(),
                    "Registration successful"
            ));
        } catch (Exception e) {
            System.err.println("❌ Registration Error: " + e.getMessage());
            e.printStackTrace();
            return ResponseEntity.status(500).body(new AuthResponse(null, null, null, "Database connection error: " + e.getMessage()));
        }
    }

    public ResponseEntity<?> login(AuthRequest request) {
        try {
            System.out.println("🔍 Login attempt for: " + request.getEmail());
            
            Optional<User> userOpt = userRepository.findByEmail(request.getEmail());

            if (userOpt.isEmpty()) {
                System.out.println("❌ User not found: " + request.getEmail());
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                        .body(new AuthResponse(null, null, null, "Invalid credentials"));
            }

            User user = userOpt.get();

            if (!passwordEncoder.matches(request.getPassword(), user.getPassword())) {
                System.out.println("❌ Invalid password for: " + request.getEmail());
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                        .body(new AuthResponse(null, null, null, "Invalid credentials"));
            }

            if (!user.isActive()) {
                System.out.println("❌ Inactive user: " + request.getEmail());
                return ResponseEntity.status(HttpStatus.FORBIDDEN)
                        .body(new AuthResponse(null, null, null, "User account is inactive"));
            }

            // Generate token
            String token = jwtTokenProvider.generateTokenFromUsername(user.getEmail());
            System.out.println("✅ Login successful for: " + request.getEmail() + " (Role: " + user.getRole() + ")");

            return ResponseEntity.ok(new AuthResponse(
                    token,
                    user.getRole().name(),
                    user.getId(),
                    "Login successful"
            ));
        } catch (Exception e) {
            System.err.println("❌ Login Error: " + e.getMessage());
            e.printStackTrace();
            return ResponseEntity.status(500).body(new AuthResponse(null, null, null, "Database connection error: " + e.getMessage()));
        }
    }
}

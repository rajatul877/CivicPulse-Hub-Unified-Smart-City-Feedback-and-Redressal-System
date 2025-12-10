package com.civicpulse.controller;

import com.civicpulse.dto.ComplaintDTO;
import com.civicpulse.service.AdminService;
import com.civicpulse.service.NotificationService;
import com.civicpulse.security.JwtTokenProvider;
import com.civicpulse.repository.UserRepository;
import com.civicpulse.entity.UserRole;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin")
public class AdminController {

    private final AdminService adminService;
    private final NotificationService notificationService;
    private final JwtTokenProvider jwtTokenProvider;
    private final UserRepository userRepository;

    public AdminController(AdminService adminService, NotificationService notificationService, JwtTokenProvider jwtTokenProvider, UserRepository userRepository) {
        this.adminService = adminService;
        this.notificationService = notificationService;
        this.jwtTokenProvider = jwtTokenProvider;
        this.userRepository = userRepository;
    }

    @GetMapping("/stats")
    public ResponseEntity<Map<String, Long>> getStats() {
        return ResponseEntity.ok(adminService.getComplaintStats());
    }

    @GetMapping("/complaints")
    public ResponseEntity<List<ComplaintDTO>> getAllComplaints() {
        return ResponseEntity.ok(adminService.getAllComplaints());
    }

    @GetMapping("/officers")
    public ResponseEntity<List<com.civicpulse.dto.OfficerDTO>> getOfficers(@RequestParam(required = false) String department) {
        return ResponseEntity.ok(adminService.getOfficersByDepartment(department));
    }

    @GetMapping(value = "/complaints/stream")
    public ResponseEntity<SseEmitter> streamComplaints(@RequestParam(required = false) String token) {
        // Validate token from query param for EventSource (CORS limitation for headers)
        if (token == null || token.isBlank() || !jwtTokenProvider.validateToken(token)) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }

        String username = jwtTokenProvider.getUsernameFromToken(token);
        var userOpt = userRepository.findByEmail(username);
        if (userOpt.isPresent()) {
            var user = userOpt.get();
            // allow ADMIN and OFFICER users from `users` table
            if (user.getRole() != UserRole.ADMIN && user.getRole() != UserRole.OFFICER) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
            }
        } else {
            // try officers table
            var officerOpt = adminService != null ? adminService.getOfficerRepository().findByEmail(username) : null;
            if (officerOpt == null || officerOpt.isEmpty()) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
            }
            // officer found — allow subscription
        }

        SseEmitter emitter = notificationService.createEmitter();
        return ResponseEntity.ok(emitter);
    }

    @PostMapping("/complaints/{id}/assign/{officerId}")
    public ResponseEntity<?> assignComplaint(@PathVariable Long id, @PathVariable Long officerId) {
        return adminService.assignComplaint(id, officerId);
    }

    @PutMapping("/complaints/{id}/status")
    public ResponseEntity<?> updateComplaintStatus(@PathVariable Long id, @RequestParam String status) {
        return adminService.updateComplaintStatus(id, status);
    }

    // New endpoint: assign by department (frontend calls PUT /api/admin/complaints/{id}/assign with body { department, remark })
    @PutMapping("/complaints/{id}/assign")
    public ResponseEntity<?> assignByDepartment(@PathVariable Long id, @RequestBody(required = false) java.util.Map<String, String> body) {
        String department = body != null ? body.get("department") : null;
        String remark = body != null ? body.get("remark") : null;
        return adminService.assignComplaintByDepartment(id, department, remark);
    }

    @PutMapping("/complaints/{id}/approve")
    public ResponseEntity<?> approveComplaint(@PathVariable Long id, @RequestBody(required = false) java.util.Map<String, String> body) {
        String remark = body != null ? body.get("remark") : null;
        return adminService.approveComplaint(id, remark);
    }

    @PutMapping("/complaints/{id}/decline")
    public ResponseEntity<?> declineComplaint(@PathVariable Long id, @RequestBody(required = false) java.util.Map<String, String> body) {
        String remark = body != null ? body.get("remark") : null;
        return adminService.declineComplaint(id, remark);
    }

    @PostMapping("/officers")
    public ResponseEntity<?> createOfficer(@RequestBody java.util.Map<String, String> body) {
        return adminService.createOfficer(body);
    }
}

package com.civicpulse.controller;

import com.civicpulse.dto.ComplaintDTO;
import com.civicpulse.service.OfficerService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/officer")
public class OfficerController {

    private final OfficerService officerService;

    public OfficerController(OfficerService officerService) {
        this.officerService = officerService;
    }

    @GetMapping("/stats")
    public ResponseEntity<Map<String, Long>> getStats(Authentication authentication) {
        String email = authentication.getName();
        return ResponseEntity.ok(officerService.getOfficerStats(email));
    }

    @GetMapping("/assigned")
    public ResponseEntity<List<ComplaintDTO>> getAssignedComplaints(Authentication authentication) {
        String email = authentication.getName();
        return ResponseEntity.ok(officerService.getAssignedComplaints(email));
    }

    @PutMapping("/complaints/{id}/update")
    public ResponseEntity<?> updateComplaint(Authentication authentication, @PathVariable Long id, @RequestBody Map<String, String> body) {
        String email = authentication.getName();
        return officerService.updateComplaintByOfficer(email, id, body);
    }

    @PutMapping("/complaints/{id}/update-status")
    public ResponseEntity<?> updateComplaintStatus(@PathVariable Long id, @RequestParam String status, Authentication authentication) {
        String email = authentication.getName();
        return officerService.updateComplaintStatus(id, status, email);
    }
}

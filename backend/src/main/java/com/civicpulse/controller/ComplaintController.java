package com.civicpulse.controller;

import com.civicpulse.dto.ComplaintDTO;
import com.civicpulse.service.ComplaintService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/api/complaints")
public class ComplaintController {

    private final ComplaintService complaintService;

    public ComplaintController(ComplaintService complaintService) {
        this.complaintService = complaintService;
    }

    @PostMapping
    public ResponseEntity<?> createComplaint(
            @RequestParam String title,
            @RequestParam String description,
            @RequestParam String category,
            @RequestParam String location,
            @RequestParam(required = false) Double latitude,
            @RequestParam(required = false) Double longitude,
            @RequestParam(required = false) MultipartFile image,
            Authentication authentication) {
        return complaintService.createComplaint(title, description, category, location, latitude, longitude, image, authentication.getName());
    }

    @GetMapping("/my-complaints")
    public ResponseEntity<List<ComplaintDTO>> getMyComplaints(Authentication authentication) {
        return ResponseEntity.ok(complaintService.getComplaintsByCitizen(authentication.getName()));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ComplaintDTO> getComplaint(@PathVariable Long id) {
        return complaintService.getComplaintById(id);
    }
}

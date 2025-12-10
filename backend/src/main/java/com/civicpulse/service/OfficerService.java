package com.civicpulse.service;

import com.civicpulse.dto.ComplaintDTO;
import com.civicpulse.entity.Complaint;
import com.civicpulse.entity.ComplaintStatus;
import com.civicpulse.entity.Officer;
import com.civicpulse.repository.ComplaintRepository;
import com.civicpulse.repository.OfficerRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
public class OfficerService {

    private final ComplaintRepository complaintRepository;
    private final OfficerRepository officerRepository;
    private final NotificationService notificationService;

    public OfficerService(ComplaintRepository complaintRepository, OfficerRepository officerRepository, NotificationService notificationService) {
        this.complaintRepository = complaintRepository;
        this.officerRepository = officerRepository;
        this.notificationService = notificationService;
    }

    public Map<String, Long> getOfficerStats(String email) {
        var officerOpt = officerRepository.findByEmail(email);
        if (officerOpt.isEmpty()) return Map.of("assigned", 0L, "inProgress", 0L, "resolved", 0L);

        Officer officer = officerOpt.get();

        List<Complaint> assigned = complaintRepository.findByAssignedOfficerId(officer.getOfficerId());
        if (assigned == null || assigned.isEmpty()) {
            assigned = complaintRepository.findByAssignedDepartment(officer.getDepartment());
        }

        long inProgress = assigned.stream().filter(c -> c.getStatus() == ComplaintStatus.IN_PROGRESS).count();
        long resolved = assigned.stream().filter(c -> c.getStatus() == ComplaintStatus.RESOLVED).count();

        Map<String, Long> stats = new HashMap<>();
        stats.put("assigned", (long) assigned.size());
        stats.put("inProgress", inProgress);
        stats.put("resolved", resolved);
        return stats;
    }

    public List<ComplaintDTO> getAssignedComplaints(String officerEmail) {
        var officerOpt = officerRepository.findByEmail(officerEmail);
        if (officerOpt.isEmpty()) return List.of();

        Officer officer = officerOpt.get();

        List<Complaint> assigned = complaintRepository.findByAssignedOfficerId(officer.getOfficerId());
        if (assigned == null || assigned.isEmpty()) {
            assigned = complaintRepository.findByAssignedDepartment(officer.getDepartment());
        }

        return assigned.stream().map(this::convertToDTO).collect(Collectors.toList());
    }

    public ResponseEntity<?> updateComplaintByOfficer(String officerEmail, Long complaintId, Map<String, String> body) {
        var officerOpt = officerRepository.findByEmail(officerEmail);
        if (officerOpt.isEmpty()) return ResponseEntity.status(403).body(Map.of("message", "Officer not found"));

        Officer officer = officerOpt.get();

        Complaint complaint = complaintRepository.findById(complaintId).orElse(null);
        if (complaint == null) return ResponseEntity.notFound().build();

        boolean authorized = (complaint.getAssignedOfficerId() != null && complaint.getAssignedOfficerId().equals(officer.getOfficerId()))
                || (complaint.getDepartment() != null && complaint.getDepartment().equalsIgnoreCase(officer.getDepartment()))
                || (complaint.getAssignedDepartment() != null && complaint.getAssignedDepartment().equalsIgnoreCase(officer.getDepartment()));

        if (!authorized) {
            return ResponseEntity.status(403).body(Map.of("message", "Not authorized to modify this complaint"));
        }

        String notes = body.get("notes");
        String status = body.get("status");

        if (notes != null && !notes.isBlank()) {
            String existing = complaint.getOfficerNotes() != null ? complaint.getOfficerNotes() + "\n" : "";
            complaint.setOfficerNotes(existing + notes);
        }

        if (status != null && !status.isBlank()) {
            try {
                ComplaintStatus cs = ComplaintStatus.valueOf(status.toUpperCase());
                complaint.setStatus(cs);
                complaint.setOfficerStatus(cs.name());
                if (cs == ComplaintStatus.RESOLVED) {
                    complaint.setResolvedAt(LocalDateTime.now());
                    complaint.setResolutionTimestamp(LocalDateTime.now());
                }
            } catch (IllegalArgumentException ignored) {
                // invalid status value: ignore or return error in future
            }
        }

        if (complaint.getAssignedOfficerId() == null) {
            complaint.setAssignedOfficerId(officer.getOfficerId());
        }

        complaintRepository.save(complaint);

        try {
            notificationService.notifyComplaintUpdate(convertToDTO(complaint));
        } catch (Exception ignored) {}

        return ResponseEntity.ok(Map.of("message", "Complaint updated"));
    }

    public ResponseEntity<?> updateComplaintStatus(Long complaintId, String status, String officerEmail) {
        var officerOpt = officerRepository.findByEmail(officerEmail);
        if (officerOpt.isEmpty()) return ResponseEntity.status(403).body(Map.of("message", "Officer not found"));

        Officer officer = officerOpt.get();

        Complaint complaint = complaintRepository.findById(complaintId)
                .orElse(null);
        if (complaint == null) return ResponseEntity.notFound().build();

        boolean authorized = (complaint.getAssignedOfficerId() != null && complaint.getAssignedOfficerId().equals(officer.getOfficerId()))
                || (complaint.getDepartment() != null && complaint.getDepartment().equalsIgnoreCase(officer.getDepartment()))
                || (complaint.getAssignedDepartment() != null && complaint.getAssignedDepartment().equalsIgnoreCase(officer.getDepartment()));

        if (!authorized) {
            return ResponseEntity.status(403).body(Map.of("message", "Not authorized to modify this complaint"));
        }

        try {
            ComplaintStatus cs = ComplaintStatus.valueOf(status.toUpperCase());
            complaint.setStatus(cs);
            complaint.setOfficerStatus(cs.name());
            if (cs == ComplaintStatus.RESOLVED) {
                complaint.setResolvedAt(LocalDateTime.now());
                complaint.setResolutionTimestamp(LocalDateTime.now());
            }
            complaintRepository.save(complaint);
            try { notificationService.notifyComplaintUpdate(convertToDTO(complaint)); } catch (Exception ignored) {}
            return ResponseEntity.ok(Map.of("message", "Status updated successfully"));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("message", "Invalid status value"));
        }
    }

    private ComplaintDTO convertToDTO(Complaint complaint) {
        return new ComplaintDTO(
                complaint.getId(),
                complaint.getTitle(),
                complaint.getDescription(),
                complaint.getCategory(),
                complaint.getStatus() != null ? complaint.getStatus().name() : null,
                complaint.getDepartment(),
                complaint.getLocation(),
                complaint.getLatitude(),
                complaint.getLongitude(),
                complaint.getImagePath(),
                complaint.getCitizen() != null ? complaint.getCitizen().getFullName() : null,
                complaint.getCitizen() != null ? complaint.getCitizen().getEmail() : null,
                complaint.getAssignedTo() != null ? complaint.getAssignedTo().getFullName() : null,
                complaint.getCreatedAt(),
                complaint.getUpdatedAt(),
                complaint.getResolvedAt()
        );
    }
}

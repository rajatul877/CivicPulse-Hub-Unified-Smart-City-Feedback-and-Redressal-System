package com.civicpulse.service;

import com.civicpulse.dto.ComplaintDTO;
import com.civicpulse.entity.Complaint;
import com.civicpulse.entity.ComplaintStatus;
import com.civicpulse.entity.User;
import com.civicpulse.service.NotificationService;
import com.civicpulse.repository.ComplaintRepository;
import com.civicpulse.repository.UserRepository;
import com.civicpulse.repository.OfficerRepository;
import com.civicpulse.entity.Officer;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
public class AdminService {

    private final ComplaintRepository complaintRepository;
    private final UserRepository userRepository;
    private final OfficerRepository officerRepository;
    private final PasswordEncoder passwordEncoder;
    private final NotificationService notificationService;

    public AdminService(ComplaintRepository complaintRepository, UserRepository userRepository, NotificationService notificationService, OfficerRepository officerRepository, PasswordEncoder passwordEncoder) {
        this.complaintRepository = complaintRepository;
        this.userRepository = userRepository;
        this.notificationService = notificationService;
        this.officerRepository = officerRepository;
        this.passwordEncoder = passwordEncoder;
    }

    public Map<String, Long> getComplaintStats() {
        List<Complaint> allComplaints = complaintRepository.findAll();

        Map<String, Long> stats = new HashMap<>();
        stats.put("total", (long) allComplaints.size());
        stats.put("pending", allComplaints.stream().filter(c -> c.getStatus() == ComplaintStatus.PENDING).count());
        stats.put("inProgress", allComplaints.stream().filter(c -> c.getStatus() == ComplaintStatus.IN_PROGRESS).count());
        stats.put("resolved", allComplaints.stream().filter(c -> c.getStatus() == ComplaintStatus.RESOLVED).count());

        return stats;
    }

    public List<ComplaintDTO> getAllComplaints() {
        return complaintRepository.findAll().stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

    public List<com.civicpulse.dto.OfficerDTO> getOfficersByDepartment(String department) {
        if (department == null || department.isBlank()) {
            return officerRepository.findAll().stream()
                    .map(o -> new com.civicpulse.dto.OfficerDTO(o.getOfficerId(), o.getName(), o.getEmail(), o.getDepartment()))
                    .collect(Collectors.toList());
        }

        return officerRepository.findAll().stream()
                .filter(o -> department.equalsIgnoreCase(o.getDepartment()))
                .map(o -> new com.civicpulse.dto.OfficerDTO(o.getOfficerId(), o.getName(), o.getEmail(), o.getDepartment()))
                .collect(Collectors.toList());
    }

    public ResponseEntity<?> createOfficer(Map<String, String> body) {
        String name = body.get("name");
        String email = body.get("email");
        String password = body.get("password");
        String department = body.get("department");
        if (name == null || email == null || password == null || department == null) {
            return ResponseEntity.badRequest().body(Map.of("message", "Missing required fields"));
        }

        if (officerRepository.findByEmail(email).isPresent()) {
            return ResponseEntity.status(409).body(Map.of("message", "Officer already exists"));
        }

        Officer officer = new Officer();
        officer.setName(name);
        officer.setEmail(email);
        officer.setPassword(passwordEncoder.encode(password));
        officer.setDepartment(department.toUpperCase());
        officer.setRole("OFFICER_" + department.toUpperCase());

        officerRepository.save(officer);
        return ResponseEntity.ok(Map.of("message", "Officer created"));
    }

    public ResponseEntity<?> assignComplaintByDepartment(Long complaintId, String department, String remark) {
        Complaint complaint = complaintRepository.findById(complaintId)
                .orElseThrow(() -> new RuntimeException("Complaint not found"));
        // If department not provided, infer from complaint category
        String dept = department;
        if (dept == null || dept.isBlank()) {
            dept = mapCategoryToDepartment(complaint.getCategory());
        }

        complaint.setDepartment(dept);
        complaint.setStatus(ComplaintStatus.IN_PROGRESS);
        // remark currently not stored on entity; could be logged or stored in future
        complaintRepository.save(complaint);

        // Notify subscribers about the updated complaint
        try {
            notificationService.notifyComplaintUpdate(convertToDTO(complaint));
        } catch (Exception ignored) {}

        return ResponseEntity.ok(Map.of("message", "Complaint assigned to department", "department", dept));
    }

    public ResponseEntity<?> approveComplaint(Long complaintId, String remark) {
        Complaint complaint = complaintRepository.findById(complaintId)
                .orElseThrow(() -> new RuntimeException("Complaint not found"));

        complaint.setStatus(ComplaintStatus.IN_PROGRESS);
        complaintRepository.save(complaint);
        try {
            notificationService.notifyComplaintUpdate(convertToDTO(complaint));
        } catch (Exception ignored) {}
        return ResponseEntity.ok(Map.of("message", "Complaint approved"));
    }

    public ResponseEntity<?> declineComplaint(Long complaintId, String remark) {
        Complaint complaint = complaintRepository.findById(complaintId)
                .orElseThrow(() -> new RuntimeException("Complaint not found"));

        complaint.setStatus(ComplaintStatus.REJECTED);
        complaintRepository.save(complaint);
        try {
            notificationService.notifyComplaintUpdate(convertToDTO(complaint));
        } catch (Exception ignored) {}

        return ResponseEntity.ok(Map.of("message", "Complaint declined"));
    }

    public ResponseEntity<?> assignComplaint(Long complaintId, Long officerId) {
        Complaint complaint = complaintRepository.findById(complaintId)
                .orElseThrow(() -> new RuntimeException("Complaint not found"));

        User officer = userRepository.findById(officerId)
                .orElseThrow(() -> new RuntimeException("Officer not found"));

        // Ensure the selected user is an officer
        if (officer.getRole() != com.civicpulse.entity.UserRole.OFFICER) {
            return ResponseEntity.badRequest().body(Map.of("message", "Selected user is not an officer"));
        }

        String complaintDept = complaint.getDepartment();
        String officerDept = officer.getDepartment();

        // If complaint doesn't have a department yet, set it to the officer's department (if available)
        if (complaintDept == null || complaintDept.isBlank()) {
            if (officerDept != null && !officerDept.isBlank()) {
                complaint.setDepartment(officerDept);
            }
        } else {
            // If complaint has a department, ensure officer belongs to that department
            if (officerDept == null || !complaintDept.equalsIgnoreCase(officerDept)) {
                return ResponseEntity.badRequest().body(Map.of("message", "Officer does not belong to the complaint's department"));
            }
        }

        complaint.setAssignedTo(officer);
        complaint.setStatus(ComplaintStatus.IN_PROGRESS);
        complaintRepository.save(complaint);
        try {
            notificationService.notifyComplaintUpdate(convertToDTO(complaint));
        } catch (Exception ignored) {}

        return ResponseEntity.ok(Map.of("message", "Complaint assigned successfully"));
    }

    /**
     * Map complaint category to a department code used by officers.
     * This is a simple heuristic matching; expand mappings as needed.
     */
    private String mapCategoryToDepartment(String category) {
        if (category == null) return "PUBLIC_WORKS";
        String c = category.trim().toLowerCase();
        if (c.contains("pothole") || c.contains("road") || c.contains("sidewalk") || c.contains("highway") || c.contains("street")) {
            return "ROADS";
        }
        if (c.contains("sanitation") || c.contains("garbage") || c.contains("trash") || c.contains("sewage") || c.contains("toilet") || c.contains("drain")) {
            return "SANITATION";
        }
        if (c.contains("water") || c.contains("pipeline") || c.contains("leak")) {
            return "WATER";
        }
        if (c.contains("electric") || c.contains("street light") || c.contains("power") || c.contains("electricity") || c.contains("meter")) {
            return "ELECTRICITY";
        }
        if (c.contains("park") || c.contains("bench") || c.contains("playground")) {
            return "PARKS";
        }
        // default
        return "PUBLIC_WORKS";
    }

    public ResponseEntity<?> updateComplaintStatus(Long complaintId, String status) {
        Complaint complaint = complaintRepository.findById(complaintId)
                .orElseThrow(() -> new RuntimeException("Complaint not found"));

        complaint.setStatus(ComplaintStatus.valueOf(status.toUpperCase()));
        if (status.equalsIgnoreCase("RESOLVED")) {
            complaint.setResolvedAt(LocalDateTime.now());
        }
        complaintRepository.save(complaint);
        try {
            notificationService.notifyComplaintUpdate(convertToDTO(complaint));
        } catch (Exception ignored) {}

        return ResponseEntity.ok(Map.of("message", "Status updated successfully"));
    }

    // Expose repository for controller helpers when necessary
    public com.civicpulse.repository.OfficerRepository getOfficerRepository() {
        return this.officerRepository;
    }

    private ComplaintDTO convertToDTO(Complaint complaint) {
        return new ComplaintDTO(
                complaint.getId(),
                complaint.getTitle(),
                complaint.getDescription(),
                complaint.getCategory(),
                complaint.getStatus().name(),
                complaint.getDepartment(),
                complaint.getLocation(),
                complaint.getLatitude(),
                complaint.getLongitude(),
                complaint.getImagePath(),
                complaint.getCitizen().getFullName(),
                complaint.getCitizen().getEmail(),
                complaint.getAssignedTo() != null ? complaint.getAssignedTo().getFullName() : null,
                complaint.getCreatedAt(),
                complaint.getUpdatedAt(),
                complaint.getResolvedAt()
        );
    }
}

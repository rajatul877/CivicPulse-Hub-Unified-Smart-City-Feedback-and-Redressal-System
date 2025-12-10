package com.civicpulse.service;

import com.civicpulse.dto.ComplaintDTO;
import com.civicpulse.entity.Complaint;
import com.civicpulse.entity.User;
import com.civicpulse.repository.ComplaintRepository;
import com.civicpulse.repository.UserRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Paths;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class ComplaintService {

    private final ComplaintRepository complaintRepository;
    private final UserRepository userRepository;
    private static final String UPLOAD_DIR = "uploads/complaints/";

    public ComplaintService(ComplaintRepository complaintRepository, UserRepository userRepository) {
        this.complaintRepository = complaintRepository;
        this.userRepository = userRepository;
    }

    public ResponseEntity<?> createComplaint(String title, String description, String category,
                                           String location, Double latitude, Double longitude,
                                           MultipartFile image, String email) {
        User citizen = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found"));

        Complaint complaint = new Complaint();
        complaint.setTitle(title);
        complaint.setDescription(description);
        complaint.setCategory(category);
        complaint.setLocation(location);
        complaint.setLatitude(latitude);
        complaint.setLongitude(longitude);
        complaint.setCitizen(citizen);

        if (image != null && !image.isEmpty()) {
            try {
                String filename = System.currentTimeMillis() + "_" + image.getOriginalFilename();
                Files.createDirectories(Paths.get(UPLOAD_DIR));
                Files.write(Paths.get(UPLOAD_DIR + filename), image.getBytes());
                complaint.setImagePath("/uploads/complaints/" + filename);
            } catch (IOException e) {
                throw new RuntimeException("Failed to upload image", e);
            }
        }

        Complaint savedComplaint = complaintRepository.save(complaint);
        return ResponseEntity.ok(convertToDTO(savedComplaint));
    }

    public List<ComplaintDTO> getComplaintsByCitizen(String email) {
        User citizen = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found"));

        return complaintRepository.findByCitizen(citizen).stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

    public ResponseEntity<ComplaintDTO> getComplaintById(Long id) {
        Complaint complaint = complaintRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Complaint not found"));
        return ResponseEntity.ok(convertToDTO(complaint));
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

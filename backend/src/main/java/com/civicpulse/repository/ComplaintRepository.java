package com.civicpulse.repository;

import com.civicpulse.entity.Complaint;
import com.civicpulse.entity.ComplaintStatus;
import com.civicpulse.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ComplaintRepository extends JpaRepository<Complaint, Long> {
    List<Complaint> findByCitizen(User citizen);
    List<Complaint> findByStatus(ComplaintStatus status);
    List<Complaint> findByAssignedTo(User officer);
    List<Complaint> findByAssignedDepartment(String department);
    List<Complaint> findByAssignedOfficerId(Long officerId);
}

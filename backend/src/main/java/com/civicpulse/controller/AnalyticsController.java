package com.civicpulse.controller;

import com.civicpulse.service.AnalyticsService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.Collections;
import java.util.Map;

@RestController
@RequestMapping("/api/analytics")
@CrossOrigin(origins = "*")
public class AnalyticsController {

    private final AnalyticsService analyticsService;

    public AnalyticsController(AnalyticsService analyticsService) {
        this.analyticsService = analyticsService;
    }

    @GetMapping("/stats")
    public ResponseEntity<?> getAnalyticsStats() {
        try {
            return ResponseEntity.ok(analyticsService.getAnalyticsStats());
        } catch (Exception e) {
            return ResponseEntity.status(500).body("Error fetching analytics: " + e.getMessage());
        }
    }

    @GetMapping("/monthly-trend")
    public ResponseEntity<?> getMonthlyTrend() {
        try {
            return ResponseEntity.ok(analyticsService.getMonthlyTrend());
        } catch (Exception e) {
            return ResponseEntity.status(500).body("Error fetching monthly trend: " + e.getMessage());
        }
    }

    @GetMapping("/department-performance")
    public ResponseEntity<?> getDepartmentPerformance() {
        try {
            return ResponseEntity.ok(analyticsService.getDepartmentPerformance());
        } catch (Exception e) {
            return ResponseEntity.status(500).body("Error fetching department performance: " + e.getMessage());
        }
    }

    @GetMapping("/category-breakdown")
    public ResponseEntity<?> getCategoryBreakdown() {
        try {
            return ResponseEntity.ok(analyticsService.getCategoryBreakdown());
        } catch (Exception e) {
            return ResponseEntity.status(500).body("Error fetching category breakdown: " + e.getMessage());
        }
    }

    @GetMapping("/total-complaints")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> getTotalComplaints() {
        try {
            Map<String, Object> total = analyticsService.getTotalComplaints();
            if (total == null || ((Number) total.getOrDefault("total", 0)).longValue() == 0) {
                return ResponseEntity.ok(Map.of("message", "No data available yet", "data", Collections.emptyList()));
            }
            return ResponseEntity.ok(total);
        } catch (Exception e) {
            return ResponseEntity.status(500).body("Error fetching total complaints: " + e.getMessage());
        }
    }

    @GetMapping("/by-department")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> getByDepartment() {
        try {
            var data = analyticsService.getComplaintsByDepartment();
            if (data == null || data.isEmpty()) {
                return ResponseEntity.ok(Map.of("message", "No data available yet", "data", Collections.emptyList()));
            }
            return ResponseEntity.ok(Map.of("data", data));
        } catch (Exception e) {
            return ResponseEntity.status(500).body("Error fetching complaints by department: " + e.getMessage());
        }
    }

    @GetMapping("/by-status")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> getByStatus() {
        try {
            var data = analyticsService.getComplaintsByStatus();
            if (data == null || data.isEmpty()) {
                return ResponseEntity.ok(Map.of("message", "No data available yet", "data", Collections.emptyList()));
            }
            return ResponseEntity.ok(Map.of("data", data));
        } catch (Exception e) {
            return ResponseEntity.status(500).body("Error fetching complaints by status: " + e.getMessage());
        }
    }

    @GetMapping("/time-series")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> getTimeSeries(@RequestParam(value = "period", required = false) String period) {
        try {
            var data = analyticsService.getTimeSeries(period);
            if (data == null || data.isEmpty()) {
                return ResponseEntity.ok(Map.of("message", "No data available yet", "data", Collections.emptyList()));
            }
            return ResponseEntity.ok(Map.of("data", data));
        } catch (Exception e) {
            return ResponseEntity.status(500).body("Error fetching time series: " + e.getMessage());
        }
    }
}

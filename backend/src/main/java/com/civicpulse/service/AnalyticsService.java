package com.civicpulse.service;

import com.civicpulse.entity.Complaint;
import com.civicpulse.entity.UserRole;
import com.civicpulse.repository.ComplaintRepository;
import org.springframework.stereotype.Service;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class AnalyticsService {

    private final ComplaintRepository complaintRepository;

    public AnalyticsService(ComplaintRepository complaintRepository) {
        this.complaintRepository = complaintRepository;
    }

    public Map<String, Object> getAnalyticsStats() {
        // Only consider complaints created by actual citizens (exclude admin/officer/demo accounts)
        List<Complaint> allComplaints = complaintRepository.findAll()
            .stream()
            .filter(c -> c.getCitizen() != null && c.getCitizen().getRole() == UserRole.CITIZEN)
            .collect(Collectors.toList());

        long total = allComplaints.size();
        long resolved = allComplaints.stream().filter(c -> "RESOLVED".equals(c.getStatus())).count();
        long pending = allComplaints.stream().filter(c -> "PENDING".equals(c.getStatus()) || "IN_PROGRESS".equals(c.getStatus())).count();
        long declined = allComplaints.stream().filter(c -> "DECLINED".equals(c.getStatus())).count();

        Map<String, Object> stats = new HashMap<>();
        stats.put("totalComplaints", total);
        stats.put("resolved", resolved);
        stats.put("pending", pending);
        stats.put("declined", declined);
        stats.put("byStatus", getStatusDistribution(allComplaints));
        stats.put("byCategory", getCategoryDistribution(allComplaints));
        stats.put("monthlyTrend", getMonthlyTrend());
        stats.put("departmentPerformance", getDepartmentPerformance());

        return stats;
    }

    private List<Map<String, Object>> getStatusDistribution(List<Complaint> complaints) {
        return complaints.stream()
            .collect(Collectors.groupingBy(Complaint::getStatus, Collectors.counting()))
            .entrySet()
            .stream()
            .map(entry -> {
                Map<String, Object> statusMap = new HashMap<>();
                statusMap.put("name", entry.getKey());
                statusMap.put("value", entry.getValue());
                statusMap.put("percentage", String.format("%.1f", (entry.getValue() * 100.0) / complaints.size()));
                return statusMap;
            })
            .collect(Collectors.toList());
    }

    private List<Map<String, Object>> getCategoryDistribution(List<Complaint> complaints) {
        return complaints.stream()
            .collect(Collectors.groupingBy(Complaint::getCategory, Collectors.counting()))
            .entrySet()
            .stream()
            .map(entry -> {
                Map<String, Object> categoryMap = new HashMap<>();
                categoryMap.put("name", entry.getKey());
                categoryMap.put("value", entry.getValue());
                return categoryMap;
            })
            .collect(Collectors.toList());
    }

    public List<Map<String, Object>> getMonthlyTrend() {
        // Only consider citizen-submitted complaints
        List<Complaint> allComplaints = complaintRepository.findAll()
            .stream()
            .filter(c -> c.getCitizen() != null && c.getCitizen().getRole() == UserRole.CITIZEN)
            .collect(Collectors.toList());
        
        // Group by month from created_at
        Map<String, Map<String, Object>> monthlyData = new TreeMap<>();
        String[] months = {"January", "February", "March", "April", "May", "June", 
                          "July", "August", "September", "October", "November", "December"};
        
        // Initialize all months
        for (String month : months) {
            Map<String, Object> monthData = new HashMap<>();
            monthData.put("month", month.substring(0, 3));
            monthData.put("complaints", 0L);
            monthData.put("resolved", 0L);
            monthlyData.put(month, monthData);
        }
        
        // Count complaints by month
        for (Complaint complaint : allComplaints) {
            java.time.YearMonth yearMonth = java.time.YearMonth.from(complaint.getCreatedAt());
            String monthName = months[yearMonth.getMonthValue() - 1];
            
            Map<String, Object> monthData = monthlyData.get(monthName);
            monthData.put("complaints", (Long)monthData.get("complaints") + 1);
            
            if ("RESOLVED".equals(complaint.getStatus())) {
                monthData.put("resolved", (Long)monthData.get("resolved") + 1);
            }
        }
        
        return new ArrayList<>(monthlyData.values());
    }

    public List<Map<String, Object>> getDepartmentPerformance() {
        List<Complaint> allComplaints = complaintRepository.findAll()
            .stream()
            .filter(c -> c.getCitizen() != null && c.getCitizen().getRole() == UserRole.CITIZEN)
            .collect(Collectors.toList());
        
        Map<String, Map<String, Object>> deptPerformance = new HashMap<>();
        
        for (Complaint complaint : allComplaints) {
            String dept = complaint.getDepartment() != null ? complaint.getDepartment() : "Unassigned";
            
            deptPerformance.putIfAbsent(dept, new HashMap<>());
            Map<String, Object> deptData = deptPerformance.get(dept);
            
            deptData.put("department", dept);
            
            if ("RESOLVED".equals(complaint.getStatus())) {
                deptData.put("completed", (Long)deptData.getOrDefault("completed", 0L) + 1);
            } else if ("PENDING".equals(complaint.getStatus())) {
                deptData.put("pending", (Long)deptData.getOrDefault("pending", 0L) + 1);
            } else {
                deptData.put("pending", (Long)deptData.getOrDefault("pending", 0L) + 1);
            }
        }
        
        return new ArrayList<>(deptPerformance.values());
    }

    public List<Map<String, Object>> getCategoryBreakdown() {
        return getCategoryDistribution(complaintRepository.findAll());
    }

    // New methods required by the frontend analytics page
    public Map<String, Object> getTotalComplaints() {
        long total = complaintRepository.count();
        Map<String, Object> resp = new HashMap<>();
        resp.put("total", total);
        return resp;
    }

    public List<Map<String, Object>> getComplaintsByDepartment() {
        List<Complaint> all = complaintRepository.findAll()
            .stream()
            .filter(c -> c.getCitizen() != null && c.getCitizen().getRole() == UserRole.CITIZEN)
            .collect(Collectors.toList());
        if (all.isEmpty()) return Collections.emptyList();

        return all.stream()
            .collect(Collectors.groupingBy(c -> c.getDepartment() == null ? "Unassigned" : c.getDepartment(), Collectors.counting()))
            .entrySet()
            .stream()
            .map(e -> {
                Map<String, Object> m = new HashMap<>();
                m.put("department", e.getKey());
                m.put("count", e.getValue());
                return m;
            })
            .sorted(Comparator.comparing(m -> -((Long) m.get("count"))))
            .collect(Collectors.toList());
    }

    public List<Map<String, Object>> getComplaintsByStatus() {
        List<Complaint> all = complaintRepository.findAll()
            .stream()
            .filter(c -> c.getCitizen() != null && c.getCitizen().getRole() == UserRole.CITIZEN)
            .collect(Collectors.toList());
        if (all.isEmpty()) return Collections.emptyList();

        return all.stream()
            .collect(Collectors.groupingBy(Complaint::getStatus, Collectors.counting()))
            .entrySet()
            .stream()
            .map(e -> {
                Map<String, Object> m = new HashMap<>();
                m.put("status", e.getKey());
                m.put("count", e.getValue());
                return m;
            })
            .sorted(Comparator.comparing(m -> -((Long) m.get("count"))))
            .collect(Collectors.toList());
    }

    /**
     * timePeriod: "day", "week", "month" - returns aggregated counts for the last N units
     */
    public List<Map<String, Object>> getTimeSeries(String timePeriod) {
        List<Complaint> all = complaintRepository.findAll()
            .stream()
            .filter(c -> c.getCitizen() != null && c.getCitizen().getRole() == UserRole.CITIZEN)
            .collect(Collectors.toList());
        if (all.isEmpty()) return Collections.emptyList();

        // Normalize period
        String period = (timePeriod == null) ? "month" : timePeriod.toLowerCase();

        if ("day".equals(period)) {
            // last 30 days
            java.time.LocalDate today = java.time.LocalDate.now();
            java.time.LocalDate start = today.minusDays(29);
            Map<java.time.LocalDate, Long> counts = all.stream()
                .map(c -> c.getCreatedAt().toLocalDate())
                .filter(d -> !d.isBefore(start) && !d.isAfter(today))
                .collect(Collectors.groupingBy(d -> d, TreeMap::new, Collectors.counting()));

            List<Map<String, Object>> out = new ArrayList<>();
            for (int i = 0; i < 30; i++) {
                java.time.LocalDate day = start.plusDays(i);
                Map<String, Object> m = new HashMap<>();
                m.put("label", day.toString());
                m.put("count", counts.getOrDefault(day, 0L));
                out.add(m);
            }
            return out;
        } else if ("week".equals(period)) {
            // last 12 weeks
            java.time.LocalDate today = java.time.LocalDate.now();
            java.time.LocalDate start = today.minusWeeks(11).with(java.time.DayOfWeek.MONDAY);

            java.time.temporal.WeekFields wf = java.time.temporal.WeekFields.ISO;

            Map<String, Long> counts = all.stream()
                .map(c -> {
                    java.time.LocalDate d = c.getCreatedAt().toLocalDate();
                    int w = d.get(wf.weekOfWeekBasedYear());
                    int y = d.get(wf.weekBasedYear());
                    return String.format("%04d-W%02d", y, w);
                })
                .collect(Collectors.groupingBy(s -> s, TreeMap::new, Collectors.counting()));

            List<Map<String, Object>> out = new ArrayList<>();
            java.time.LocalDate cur = start;
            java.time.LocalDate end = today;
            while (!cur.isAfter(end)) {
                int w = cur.get(wf.weekOfWeekBasedYear());
                int y = cur.get(wf.weekBasedYear());
                String label = String.format("%04d-W%02d", y, w);
                Map<String, Object> m = new HashMap<>();
                m.put("label", label);
                m.put("count", counts.getOrDefault(label, 0L));
                out.add(m);
                cur = cur.plusWeeks(1);
            }
            return out;
        } else {
            // month - last 12 months
            java.time.YearMonth today = java.time.YearMonth.now();
            java.time.YearMonth start = today.minusMonths(11);

            Map<java.time.YearMonth, Long> counts = all.stream()
                .map(c -> java.time.YearMonth.from(c.getCreatedAt()))
                .filter(ym -> !ym.isBefore(start) && !ym.isAfter(today))
                .collect(Collectors.groupingBy(ym -> ym, TreeMap::new, Collectors.counting()));

            List<Map<String, Object>> out = new ArrayList<>();
            java.time.YearMonth cur = start;
            while (!cur.isAfter(today)) {
                Map<String, Object> m = new HashMap<>();
                m.put("label", cur.toString());
                m.put("count", counts.getOrDefault(cur, 0L));
                out.add(m);
                cur = cur.plusMonths(1);
            }
            return out;
        }
    }
}

-- Complete database schema with proper indexes and comprehensive test data
CREATE DATABASE IF NOT EXISTS civicpulse_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE civicpulse_db;

-- Drop existing tables to start fresh
DROP TABLE IF EXISTS complaints;
DROP TABLE IF EXISTS users;

-- Users Table with proper indexes and constraints
CREATE TABLE users (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    full_name VARCHAR(255) NOT NULL,
    role VARCHAR(50) NOT NULL,
    department VARCHAR(100),
    phone VARCHAR(20),
    address TEXT,
    active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_email (email),
    INDEX idx_role (role),
    INDEX idx_active (active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Complaints Table with proper relationships
CREATE TABLE complaints (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    category VARCHAR(100) NOT NULL,
    status VARCHAR(50) DEFAULT 'PENDING',
    location VARCHAR(255),
    latitude DOUBLE,
    longitude DOUBLE,
    image_path VARCHAR(500),
    citizen_id BIGINT NOT NULL,
    assigned_to BIGINT,
    department VARCHAR(100),
    priority VARCHAR(50) DEFAULT 'MEDIUM',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    resolved_at TIMESTAMP NULL,
    FOREIGN KEY (citizen_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (assigned_to) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_status (status),
    INDEX idx_citizen_id (citizen_id),
    INDEX idx_assigned_to (assigned_to),
    INDEX idx_created_at (created_at),
    INDEX idx_category (category)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Insert default users
-- Password: admin123 (BCrypt hashed)
-- include department column (NULL for admin/citizens)
INSERT INTO users (email, password, full_name, role, phone, department, active) VALUES
('admin@civicpulse.com', '$2a$10$slYQmyNdGzin7olVN3p5Be7DlH.PKZbv5H8KnzzVgXXbVxzy2QIDM', 'Admin User', 'ADMIN', '1234567890', NULL, true),
('officer@civicpulse.com', '$2a$10$slYQmyNdGzin7olVN3p5Be7DlH.PKZbv5H8KnzzVgXXbVxzy2QIDM', 'John Officer', 'OFFICER', '5555555555', 'PUBLIC_WORKS', true),
('citizen@civicpulse.com', '$2a$10$slYQmyNdGzin7olVN3p5Be7DlH.PKZbv5H8KnzzVgXXbVxzy2QIDM', 'Test Citizen', 'CITIZEN', '9876543210', NULL, true),
('citizen2@civicpulse.com', '$2a$10$slYQmyNdGzin7olVN3p5Be7DlH.PKZbv5H8KnzzVgXXbVxzy2QIDM', 'Sarah Khan', 'CITIZEN', '9123456789', NULL, true),
('citizen3@civicpulse.com', '$2a$10$slYQmyNdGzin7olVN3p5Be7DlH.PKZbv5H8KnzzVgXXbVxzy2QIDM', 'Mike Johnson', 'CITIZEN', '8765432109', NULL, true),
('officer2@civicpulse.com', '$2a$10$slYQmyNdGzin7olVN3p5Be7DlH.PKZbv5H8KnzzVgXXbVxzy2QIDM', 'Sarah Officer', 'OFFICER', '9999999999', 'ROADS', true);

-- Insert sample complaints with realistic data spread across different statuses
-- Resolved complaints (September - October)
INSERT INTO complaints (title, description, category, status, location, latitude, longitude, citizen_id, assigned_to, department, priority, created_at, resolved_at) VALUES
('Broken Street Light on Main St', 'Street light near the intersection has been broken for 2 weeks causing safety concerns', 'Street Light', 'RESOLVED', 'Main Street', 40.7128, -74.0060, 3, 2, 'Public Works', 'HIGH', '2024-09-15 08:30:00', '2024-09-28 14:00:00'),
('Pothole on 5th Avenue', 'Large pothole causing accidents on 5th Avenue near downtown area', 'Road Maintenance', 'RESOLVED', '5th Avenue', 40.7150, -74.0080, 4, 2, 'Public Works', 'HIGH', '2024-09-20 10:15:00', '2024-09-30 16:45:00'),
('Garbage Not Collected', 'Garbage bins not collected for 4 days on Elm Street creating nuisance', 'Sanitation', 'RESOLVED', 'Elm Street', 40.7200, -74.0100, 3, 1, 'Sanitation', 'MEDIUM', '2024-10-01 07:00:00', '2024-10-03 11:30:00'),
('Water Leakage from Pipe', 'Water leaking from main pipe causing water wastage and street flooding', 'Water Supply', 'RESOLVED', 'Park Avenue', 40.7100, -74.0050, 4, 2, 'Water Authority', 'HIGH', '2024-10-05 09:20:00', '2024-10-10 13:15:00'),
('Street Sign Missing', 'Stop sign on Baker Street has been missing, creating traffic hazard', 'Traffic Safety', 'RESOLVED', 'Baker Street', 40.7300, -74.0150, 3, 1, 'Public Works', 'HIGH', '2024-10-06 11:45:00', '2024-10-12 10:30:00'),
('Damaged Sidewalk Repaired', 'Cracked and damaged sidewalk in downtown area has been fixed', 'Road Maintenance', 'RESOLVED', 'Downtown', 40.7145, -74.0071, 4, 2, 'Public Works', 'MEDIUM', '2024-10-02 08:00:00', '2024-10-08 15:20:00'),

-- In Progress complaints (currently being worked on)
('Broken Park Bench', 'Park bench near central park is completely broken and unusable', 'Public Parks', 'IN_PROGRESS', 'Central Park', 40.7829, -73.9654, 3, 2, 'Parks Department', 'LOW', '2024-10-10 11:00:00', NULL),
('Streetlight Not Working Downtown', 'Multiple streetlights in the downtown area are not working at night', 'Street Light', 'IN_PROGRESS', 'Downtown Area', 40.7145, -74.0071, 4, 1, 'Public Works', 'MEDIUM', '2024-10-12 14:30:00', NULL),
('Sewage Overflow Issue', 'Sewage line backup causing water accumulation on the road', 'Sewage', 'IN_PROGRESS', 'River Road', 40.7400, -74.0200, 3, 2, 'Sanitation', 'HIGH', '2024-10-14 16:45:00', NULL),
('Potholes on Main Highway', 'Multiple potholes on main highway causing traffic congestion', 'Road Maintenance', 'IN_PROGRESS', 'Highway 101', 40.7500, -74.0220, 4, 1, 'Public Works', 'HIGH', '2024-10-13 09:30:00', NULL),

-- Pending complaints (awaiting assignment or review)
('Dirty Public Toilet', 'Public toilet in the community center is very dirty and unhygienic', 'Sanitation', 'PENDING', 'Community Center', 40.7500, -74.0250, 4, NULL, NULL, 'MEDIUM', '2024-10-15 08:00:00', NULL),
('Illegal Parking on Main Road', 'Vehicles parked illegally blocking the main road traffic flow', 'Traffic', 'PENDING', 'Main Street', 40.7128, -74.0060, 3, NULL, NULL, 'LOW', '2024-10-16 10:30:00', NULL),
('School Road Speed Breaker Missing', 'Speed breaker near school is missing causing vehicles to speed', 'Road Safety', 'PENDING', 'School Road', 40.7600, -74.0300, 4, NULL, NULL, 'HIGH', '2024-10-17 12:15:00', NULL),
('Broken Water Pipeline', 'Water pipeline burst causing significant water wastage and flooding', 'Water Supply', 'PENDING', 'Garden Lane', 40.7550, -74.0280, 3, NULL, NULL, 'HIGH', '2024-10-18 09:00:00', NULL),
('Damaged Sidewalk Near School', 'Sidewalk completely damaged making it difficult for pedestrians', 'Road Maintenance', 'PENDING', 'Oak Street', 40.7700, -74.0350, 4, NULL, NULL, 'MEDIUM', '2024-10-19 13:45:00', NULL),
('Overflowing Trash Bins', 'Trash bins are overflowing and creating bad odor in residential area', 'Sanitation', 'PENDING', 'Rose Lane', 40.7650, -74.0320, 3, NULL, NULL, 'MEDIUM', '2024-10-20 14:20:00', NULL),

-- Declined complaint
('Noise from Personal Event', 'Neighbor making too much noise for personal celebration', 'Other', 'DECLINED', 'Residential Area', 40.7450, -74.0180, 3, NULL, NULL, 'LOW', '2024-10-13 20:00:00', NULL);

-- Create indexes for better query performance
CREATE INDEX idx_complaints_status ON complaints(status);
CREATE INDEX idx_complaints_category ON complaints(category);
CREATE INDEX idx_complaints_created_at ON complaints(created_at);
CREATE INDEX idx_complaints_resolved_at ON complaints(resolved_at);
CREATE INDEX idx_users_role ON users(role);

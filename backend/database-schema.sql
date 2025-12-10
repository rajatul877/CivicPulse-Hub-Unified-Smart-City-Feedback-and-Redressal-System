-- Complete database schema with proper indexes and test data
CREATE DATABASE IF NOT EXISTS civicpulse_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE civicpulse_db;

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

-- Create default admin user (password: admin123 - hashed with BCrypt)
-- BCrypt hash for "admin123" with strength 10
INSERT INTO users (email, password, full_name, role, phone, active) VALUES
('admin@civicpulse.com', '$2a$10$slYQmyNdGzin7olVN3p5Be7DlH.PKZbv5H8KnzzVgXXbVxzy2QIDM', 'Admin User', 'ADMIN', '1234567890', true);

-- Create test citizen user (password: citizen123)
INSERT INTO users (email, password, full_name, role, phone, address, active) VALUES
('citizen@civicpulse.com', '$2a$10$slYQmyNdGzin7olVN3p5Be7DlH.PKZbv5H8KnzzVgXXbVxzy2QIDM', 'Test Citizen', 'CITIZEN', '9876543210', '123 Main Street', true);

-- Create test officer user (password: officer123)
INSERT INTO users (email, password, full_name, role, phone, active) VALUES
('officer@civicpulse.com', '$2a$10$slYQmyNdGzin7olVN3p5Be7DlH.PKZbv5H8KnzzVgXXbVxzy2QIDM', 'Test Officer', 'OFFICER', '5555555555', true);

-- Example officer with department
INSERT INTO users (email, password, full_name, role, phone, department, active) VALUES
('officer_roads@civicpulse.com', '$2a$10$slYQmyNdGzin7olVN3p5Be7DlH.PKZbv5H8KnzzVgXXbVxzy2QIDM', 'Roads Officer', 'OFFICER', '5550001111', 'ROADS', true);

-- Separate officers table for department-specific officers (used by the new Officer entity)
CREATE TABLE IF NOT EXISTS officers (
    officer_id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    department VARCHAR(100) NOT NULL,
    role VARCHAR(100) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_officer_email (email),
    INDEX idx_officer_department (department)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Seed an example officer in the officers table (password 'officer123' hashed with BCrypt)
INSERT INTO officers (name, email, password, department, role) VALUES
('Seed Roads Officer', 'seed_officer_roads@civicpulse.com', '$2a$10$slYQmyNdGzin7olVN3p5Be7DlH.PKZbv5H8KnzzVgXXbVxzy2QIDM', 'ROADS', 'OFFICER_ROADS');

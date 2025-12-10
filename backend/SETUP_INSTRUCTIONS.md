# CivicPulse Hub - Complete Setup Guide

## Prerequisites
- Java 11+ installed
- MySQL 8.0+ installed and running
- Node.js 18+ (for frontend)

## Step 1: Database Setup

### 1.1 Start MySQL Server
\`\`\`bash
# On Windows
net start MySQL80

# On Mac (with Homebrew)
brew services start mysql

# On Linux
sudo systemctl start mysql
\`\`\`

### 1.2 Create Database and User
\`\`\`bash
mysql -u root -p
\`\`\`

Then run these commands in MySQL:
\`\`\`sql
CREATE DATABASE civicpulse_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE USER 'civicpulse_user'@'localhost' IDENTIFIED BY 'CivicPulse@2024';

GRANT ALL PRIVILEGES ON civicpulse_db.* TO 'civicpulse_user'@'localhost';

FLUSH PRIVILEGES;
\`\`\`

### 1.3 Run the Database Schema
\`\`\`bash
mysql -u civicpulse_user -p civicpulse_db < backend/database-schema.sql
\`\`\`

### 1.4 Verify Database Creation
\`\`\`sql
USE civicpulse_db;
SHOW TABLES;
SELECT * FROM users;  -- Should show 1 admin user
\`\`\`

## Step 2: Backend Setup

### 2.1 Update Database Credentials
Edit `backend/src/main/resources/application.properties`:
```properties
spring.datasource.url=jdbc:mysql://localhost:3306/civicpulse_db?useSSL=false&serverTimezone=UTC&allowPublicKeyRetrieval=true
spring.datasource.username=civicpulse_user
spring.datasource.password=CivicPulse@2024

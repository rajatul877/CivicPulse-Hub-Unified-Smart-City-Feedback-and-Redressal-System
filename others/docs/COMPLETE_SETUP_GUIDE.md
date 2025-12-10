# CivicPulse Hub - Complete Setup and Installation Guide

## Prerequisites
- Java 17+ (Download from oracle.com or openjdk.net)
- Maven 3.8+ (Download from maven.apache.org)
- MySQL 8.0+ (Download from mysql.com)
- Node.js 18+ (Download from nodejs.org)

---

## STEP 1: Install and Start MySQL

### Windows
1. Download MySQL Installer from https://dev.mysql.com/downloads/mysql/
2. Run the installer and follow the setup wizard
3. Keep the default port 3306
4. Set root password (e.g., `root123`)
5. Start MySQL service (Services app → MySQL80)

### Mac
\`\`\`bash
brew install mysql
brew services start mysql
\`\`\`

### Linux
\`\`\`bash
sudo apt-get install mysql-server
sudo service mysql start
\`\`\`

### Verify MySQL is Running
\`\`\`bash
mysql -u root -p -e "SELECT 1;"
\`\`\`
Enter your root password when prompted. You should see `1` in the output.

---

## STEP 2: Create Database and User

Open MySQL terminal:
\`\`\`bash
mysql -u root -p
\`\`\`

Enter your root password, then run these commands:

\`\`\`sql
-- Create database
CREATE DATABASE IF NOT EXISTS civicpulse_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Create database user
CREATE USER 'civicpulse_user'@'localhost' IDENTIFIED BY 'CivicPulse@2024';

-- Grant permissions
GRANT ALL PRIVILEGES ON civicpulse_db.* TO 'civicpulse_user'@'localhost';

-- Apply changes
FLUSH PRIVILEGES;

-- Exit
EXIT;
\`\`\`

---

## STEP 3: Import Database Schema

\`\`\`bash
# Navigate to backend folder
cd backend

# Import the schema
mysql -u civicpulse_user -p civicpulse_db < database-schema.sql
\`\`\`

When prompted, enter password: `CivicPulse@2024`

Verify data was imported:
\`\`\`bash
mysql -u civicpulse_user -p civicpulse_db -e "SELECT * FROM users;"
\`\`\`

You should see 3 users (admin, citizen, officer).

---

## STEP 4: Update Backend Configuration (Optional)

If you used different database credentials, update these in `backend/src/main/resources/application.properties`:

```properties
spring.datasource.url=jdbc:mysql://localhost:3306/civicpulse_db?useSSL=false&serverTimezone=UTC&allowPublicKeyRetrieval=true
spring.datasource.username=civicpulse_user
spring.datasource.password=CivicPulse@2024

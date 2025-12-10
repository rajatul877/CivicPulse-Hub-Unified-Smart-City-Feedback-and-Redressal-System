# CivicPulse Hub - Complete Setup Guide

## STEP 1: Install MySQL Server

### On Windows:
1. Download MySQL installer from https://dev.mysql.com/downloads/mysql/
2. Run the installer and follow the setup wizard
3. Remember the **root password** you set
4. Choose port **3306** (default)
5. Verify installation by opening Command Prompt:
   \`\`\`bash
   mysql -u root -p
   \`\`\`
   Enter your root password. You should see `mysql>`

### On Mac:
\`\`\`bash
brew install mysql
brew services start mysql
mysql -u root
\`\`\`

### On Linux (Ubuntu/Debian):
\`\`\`bash
sudo apt-get update
sudo apt-get install mysql-server
sudo mysql_secure_installation
\`\`\`

---

## STEP 2: Create the Database and User

Open MySQL Command Line:
\`\`\`bash
mysql -u root -p
\`\`\`

Enter your root password, then run these commands:

\`\`\`sql
-- Create database
CREATE DATABASE civicpulse_db;

-- Create user
CREATE USER 'civicpulse_user'@'localhost' IDENTIFIED BY 'CivicPulse@2024';

-- Grant permissions
GRANT ALL PRIVILEGES ON civicpulse_db.* TO 'civicpulse_user'@'localhost';
FLUSH PRIVILEGES;

-- Verify
SHOW DATABASES;
\`\`\`

You should see `civicpulse_db` in the list.

---

## STEP 3: Import the Database Schema

\`\`\`bash
# From your project directory
mysql -u civicpulse_user -p civicpulse_db < backend/database-schema.sql
\`\`\`

Enter password: `CivicPulse@2024`

Verify tables were created:
\`\`\`bash
mysql -u civicpulse_user -p civicpulse_db
SHOW TABLES;
SELECT * FROM users;
\`\`\`

---

## STEP 4: Configure Backend

Edit: `backend/src/main/resources/application.properties`

Update these lines with YOUR credentials:
```properties
# Database Configuration
spring.datasource.url=jdbc:mysql://localhost:3306/civicpulse_db?useSSL=false&serverTimezone=UTC
spring.datasource.username=civicpulse_user
spring.datasource.password=CivicPulse@2024

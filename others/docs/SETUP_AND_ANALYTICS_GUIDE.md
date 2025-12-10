# CivicPulse Hub - Complete Setup and Analytics Guide

## Overview
This system includes:
- **Frontend**: Next.js React application with citizen, admin, and officer portals
- **Backend**: Spring Boot REST API with JWT authentication
- **Database**: MySQL with pre-loaded sample data for analytics
- **Analytics**: Public dashboard showing real civic complaint statistics

---

## Part 1: Database Setup with Seed Data

### Step 1: Start MySQL
Make sure MySQL is running on your system:

**Windows:**
\`\`\`bash
net start MySQL80
\`\`\`

**Mac:**
\`\`\`bash
brew services start mysql
\`\`\`

**Linux:**
\`\`\`bash
sudo service mysql start
\`\`\`

### Step 2: Create Database and Import Data

Run the complete schema with seed data:

\`\`\`bash
mysql -u root -p < backend/database-schema-with-seed-data.sql
\`\`\`

When prompted for password, enter your MySQL root password.

This script will:
- Create the `civicpulse_db` database
- Create `civicpulse_user` with password `CivicPulse@2024`
- Create users table with 6 test users (admin, officers, citizens)
- Create complaints table with 15 sample complaints in different statuses
- Set up proper indexes for performance

### Step 3: Verify Database Created

\`\`\`bash
mysql -u civicpulse_user -p civicpulse_db -e "SELECT COUNT(*) as complaints FROM complaints;"
\`\`\`

Enter password: `CivicPulse@2024`

You should see: `complaints` = 15 (number of sample complaints)

---

## Part 2: Backend Setup

### Step 1: Navigate to Backend Folder

\`\`\`bash
cd backend
\`\`\`

### Step 2: Build Backend

\`\`\`bash
mvn clean install
\`\`\`

This will download all dependencies and compile the project.

### Step 3: Start Spring Boot Backend

\`\`\`bash
mvn spring-boot:run
\`\`\`

You should see messages like:
\`\`\`
🚀 CivicPulse Hub Backend is running on http://localhost:8080
Started CivicPulseHubApplication in X seconds
\`\`\`

**Important**: Keep this terminal open while using the application.

### Step 4: Verify Backend is Running

In a new terminal, test the analytics endpoint:

\`\`\`bash
curl http://localhost:8080/api/analytics/stats
\`\`\`

You should get JSON with complaint statistics from the database.

---

## Part 3: Frontend Setup

### Step 1: Open New Terminal and Navigate to Project Root

\`\`\`bash
cd ..
\`\`\`

### Step 2: Install Dependencies (First Time Only)

\`\`\`bash
npm install
\`\`\`

### Step 3: Start Frontend

\`\`\`bash
npm run dev
\`\`\`

You should see:
\`\`\`
▲ Next.js
Local:        http://localhost:3000
\`\`\`

---

## Part 4: Accessing the Application

### Landing Page
Visit: http://localhost:3000

Click the feature cards:
- **Citizen** → Register as citizen, report issues
- **Admin** → Register as admin, approve/assign issues
- **Officer** → Register as officer, resolve issues
- **Analytics** → Public analytics dashboard (works without login!)

### Public Analytics Dashboard
Direct link: http://localhost:3000/analytics

This shows:
- Total issues: 15
- Resolved: 6
- Pending: 8
- Declined: 1
- Charts for status, categories, department performance, monthly trends
- All data from your database!

### Test Credentials

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@civicpulse.com | admin123 |
| Officer | officer@civicpulse.com | officer123 |
| Citizen | citizen@civicpulse.com | citizen123 |

---

## Part 5: How Analytics Works

### Data Flow

\`\`\`
MySQL Database
    ↓
Complaint Repository (JPA)
    ↓
AnalyticsService (Real data aggregation)
    ↓
AnalyticsController (/api/analytics/stats)
    ↓
Frontend Analytics Page (Charts & Display)
\`\`\`

### API Endpoints for Analytics

\`\`\`
GET http://localhost:8080/api/analytics/stats
- Returns: Total, resolved, pending, declined, by status, by category

GET http://localhost:8080/api/analytics/monthly-trend
- Returns: Monthly complaint trends

GET http://localhost:8080/api/analytics/department-performance
- Returns: Department completion vs pending stats

GET http://localhost:8080/api/analytics/category-breakdown
- Returns: Issues grouped by category
\`\`\`

### Database Query Examples

Get all resolved issues:
\`\`\`sql
SELECT * FROM complaints WHERE status = 'RESOLVED';
\`\`\`

Get pending issues by category:
\`\`\`sql
SELECT category, COUNT(*) as count FROM complaints 
WHERE status = 'PENDING' 
GROUP BY category;
\`\`\`

Get department performance:
\`\`\`sql
SELECT department, 
       SUM(CASE WHEN status = 'RESOLVED' THEN 1 ELSE 0 END) as completed,
       SUM(CASE WHEN status = 'PENDING' THEN 1 ELSE 0 END) as pending
FROM complaints 
GROUP BY department;
\`\`\`

---

## Part 6: Adding New Complaints

### Via Citizen Portal

1. Register as citizen at http://localhost:3000/register
2. Login to http://localhost:3000/citizen
3. Click "Report Issue"
4. Fill in complaint details with image
5. Submit

The new complaint will appear immediately in:
- Citizen's "My Issues" dashboard
- Admin's "All Complaints" dashboard
- Analytics dashboard (updated in real-time)

### Via Direct Database Insert

\`\`\`sql
INSERT INTO complaints (title, description, category, status, location, 
                        citizen_id, created_at) 
VALUES ('Issue Title', 'Description here', 'Street Light', 'PENDING', 
        'Location', 3, NOW());
\`\`\`

Then refresh analytics page to see the new data.

---

## Part 7: Workflow Example

### Citizen Flow
1. Registers at `/register` as CITIZEN
2. Reports issue at `/citizen/report` with photo
3. Tracks issue status at `/citizen/my-issues`
4. Provides feedback once resolved

### Admin Flow
1. Logins at `/login` as ADMIN
2. Views all complaints at `/admin/complaints`
3. **Approves** or **Declines** each complaint
4. Assigns approved complaint to department officer
5. Monitors analytics

### Officer Flow
1. Logins at `/login` as OFFICER
2. Views assigned issues at `/officer/assigned`
3. Updates issue status (PENDING → IN_PROGRESS → RESOLVED)
4. Posts updates visible to citizen
5. Marks issue resolved

---

## Part 8: Sample Data Overview

### Complaint Status Distribution
- **6 Resolved** (62%): Fixed, completed, closed
- **4 In Progress** (27%): Currently being worked on
- **5 Pending** (33%): Awaiting admin approval
- **1 Declined** (7%): Not eligible for action

### Categories
- Street Light
- Road Maintenance  
- Sanitation
- Water Supply
- Traffic Safety
- Public Parks
- Sewage

### Departments
- Public Works
- Sanitation
- Water Authority
- Parks Department

---

## Troubleshooting

### "Unable to connect to server" Error
- Check if backend is running: `curl http://localhost:8080/api/analytics/stats`
- If error, start backend: `mvn spring-boot:run` in backend folder
- Check MySQL is running: `mysql -u root -p -e "SELECT 1;"`

### Analytics Shows No Data
- Ensure database was imported: Check step 2 of Part 1
- Verify complaint count: `mysql -u civicpulse_user -p civicpulse_db -e "SELECT COUNT(*) FROM complaints;"`
- Restart backend service

### Port Already in Use
Change port in `backend/src/main/resources/application.properties`:
```properties
server.port=8081

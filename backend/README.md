# Backend — CivicPulse Hub (Spring Boot)

This folder contains the Spring Boot backend for CivicPulse Hub.

Prerequisites
- Java 17+
- Maven 3.8+
- MySQL 8 (recommended) or use the provided H2 dev profile

Run the backend locally

1. From repository root:

    cd backend
    mvn spring-boot:run

2. Or build and run the packaged jar:

    cd backend
    mvn clean package
    java -jar target/civicpulse-hub-1.0.0.jar

Configuring application.properties
- The file `src/main/resources/application.properties` contains example H2 and commented MySQL configs.
- To use MySQL, update or provide the following properties (use a `.env` or external config):

    spring.datasource.url=jdbc:mysql://localhost:3306/civicpulse_db?useSSL=false&serverTimezone=UTC&allowPublicKeyRetrieval=true
    spring.datasource.username=civicpulse_user
    spring.datasource.password=YourPasswordHere
    spring.datasource.driver-class-name=com.mysql.cj.jdbc.Driver
    jwt.secret=replace_with_secure_random_string

Importing the SQL schema
- Use the provided SQL files to create the database and seed data:

    mysql -u root -p
    # then in mysql shell:
    SOURCE backend/database-schema.sql;
    # or from terminal:
    mysql -u civicpulse_user -p civicpulse_db < backend/database-schema.sql

Notes
- The project is configured to use an H2 in-memory DB by default for local dev (see `application.properties`).
- Keep secrets out of version control: use environment variables or a secrets manager in production.
- If you change ports or context path, update the frontend `NEXT_PUBLIC_API_URL` accordingly.

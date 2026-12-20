package com.edutech.healthcare_appointment_management_system;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.Bean;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.EnableScheduling;

/** Starts the API. Scheduling is enabled for the appointment reminders. */
@SpringBootApplication
@EnableScheduling
public class HealthcareAppointmentManagementApplication {

    private static final Logger log = LoggerFactory.getLogger(HealthcareAppointmentManagementApplication.class);

    public static void main(String[] args) {
        SpringApplication.run(HealthcareAppointmentManagementApplication.class, args);
    }

    /** Early local databases were created without auto-increment ids. Off in production, where schema.sql is used. */
    @Bean
    @org.springframework.boot.autoconfigure.condition.ConditionalOnProperty(name = "app.schema-fix", havingValue = "true")
    CommandLineRunner fixDb(JdbcTemplate jdbcTemplate) {
        return args -> {
            try {
                jdbcTemplate.execute("ALTER TABLE users MODIFY id BIGINT AUTO_INCREMENT;");
                jdbcTemplate.execute("ALTER TABLE patients MODIFY id BIGINT AUTO_INCREMENT;");
                jdbcTemplate.execute("ALTER TABLE doctors MODIFY id BIGINT AUTO_INCREMENT;");
                jdbcTemplate.execute("ALTER TABLE receptionists MODIFY id BIGINT AUTO_INCREMENT;");
                log.info("Auto-increment ids checked");
            } catch (Exception e) {
                log.info("Auto-increment check skipped: {}", e.getMessage());
            }
        };
    }
}

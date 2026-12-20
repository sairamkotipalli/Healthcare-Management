-- Full schema for a new, empty database (MySQL 8+ or TiDB)
-- Tables are in alphabetical order, so some refer to tables created further down
SET FOREIGN_KEY_CHECKS = 0;

-- Visits. Status is SCHEDULED or Pending (to come), COMPLETED, CANCELLED or NO_SHOW; the fee is fixed when booking.
-- is_reminded30m/5m record which reminders were sent, so none goes out twice.
-- Indexes: date range reports; reminders by status and time; one doctor's schedule; one patient's visits.
CREATE TABLE `appointments` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `appointment_time` datetime(6) NOT NULL,
  `created_at` datetime(6) DEFAULT NULL,
  `fee` double DEFAULT NULL,
  `is_reminded30m` bit(1) DEFAULT NULL,
  `is_reminded5m` bit(1) DEFAULT NULL,
  `notes` varchar(255) DEFAULT NULL,
  `problem` text,
  `status` varchar(255) NOT NULL,
  `doctor_id` bigint NOT NULL,
  `patient_id` bigint NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_appointments_appointment_time` (`appointment_time`),
  KEY `idx_appointments_status_appointment_time` (`status`,`appointment_time`),
  KEY `idx_appointments_doctor_id_appointment_time` (`doctor_id`,`appointment_time`),
  KEY `idx_appointments_patient_id_appointment_time` (`patient_id`,`appointment_time`),
  CONSTRAINT `FK8exap5wmg8kmb1g1rx3by21yt` FOREIGN KEY (`patient_id`) REFERENCES `patients` (`id`),
  CONSTRAINT `FKmujeo4tymoo98cmf7uj3vsv76` FOREIGN KEY (`doctor_id`) REFERENCES `doctors` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Who did what and when. Reserved: the application does not write here yet.
CREATE TABLE `audit_logs` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `action` varchar(255) NOT NULL,
  `details` text,
  `timestamp` datetime(6) DEFAULT NULL,
  `user_id` bigint DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Health campaigns published by the administrator.
CREATE TABLE `campaigns` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `campaign_date` datetime(6) DEFAULT NULL,
  `description` text,
  `target_audience` varchar(255) DEFAULT NULL,
  `title` varchar(255) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Time slots per doctor and day. is_booked stops a second booking of the same time.
-- Index: every booking looks up one doctor's day.
CREATE TABLE `doctor_availability` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `date` date NOT NULL,
  `end_time` time NOT NULL,
  `is_booked` bit(1) DEFAULT NULL,
  `start_time` time NOT NULL,
  `doctor_id` bigint NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_doctor_availability_doctor_id_date` (`doctor_id`,`date`),
  CONSTRAINT `FKff1k1vuvpn024x0t76qu3gcq5` FOREIGN KEY (`doctor_id`) REFERENCES `doctors` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Doctor details. Sign-in data is in users. consultation_fee is the price for new bookings.
-- Booking needs availability = AVAILABLE and a time inside work_days (MONDAY,TUESDAY,...), work_start and work_end.
CREATE TABLE `doctors` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `availability` varchar(255) DEFAULT NULL,
  `consultation_fee` double DEFAULT NULL,
  `email` varchar(255) NOT NULL,
  `name` varchar(255) NOT NULL,
  `phone` varchar(255) DEFAULT NULL,
  `specialty` varchar(255) NOT NULL,
  `work_days` varchar(70) DEFAULT NULL,
  `work_start` time DEFAULT NULL,
  `work_end` time DEFAULT NULL,
  `user_id` bigint NOT NULL,
  PRIMARY KEY (`id`),
  KEY `FKe9pf5qtxxkdyrwibaevo9frtk` (`user_id`),
  CONSTRAINT `FKe9pf5qtxxkdyrwibaevo9frtk` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Files attached to a medical record. Only the name and path are stored; the file is on disk.
CREATE TABLE `file_reports` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `file_name` varchar(255) NOT NULL,
  `file_type` varchar(255) NOT NULL,
  `file_url` varchar(255) NOT NULL,
  `uploaded_at` datetime(6) DEFAULT NULL,
  `medical_record_id` bigint NOT NULL,
  PRIMARY KEY (`id`),
  KEY `FKrcuwoi3pijcju08taq5saa37q` (`medical_record_id`),
  CONSTRAINT `FKrcuwoi3pijcju08taq5saa37q` FOREIGN KEY (`medical_record_id`) REFERENCES `medical_records` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- General health advice.
CREATE TABLE `health_tips` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `category` varchar(255) NOT NULL,
  `content` text NOT NULL,
  `created_at` datetime(6) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Medicines of a medical record, one row each.
CREATE TABLE `medical_record_prescriptions` (
  `medical_record_id` bigint NOT NULL,
  `dosage` varchar(255) DEFAULT NULL,
  `frequency` varchar(255) DEFAULT NULL,
  `medication_name` varchar(255) DEFAULT NULL,
  `purpose` varchar(255) DEFAULT NULL,
  `route` varchar(255) DEFAULT NULL,
  KEY `FK3wksjoml5mf7ej19aolg9qpj3` (`medical_record_id`),
  CONSTRAINT `FK3wksjoml5mf7ej19aolg9qpj3` FOREIGN KEY (`medical_record_id`) REFERENCES `medical_records` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Result of a visit. Age, weight and height are kept as measured that day, apart from the patient's current values.
CREATE TABLE `medical_records` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `age` int DEFAULT NULL,
  `allergies` varchar(255) DEFAULT NULL,
  `bp` varchar(255) DEFAULT NULL,
  `diagnosis` text,
  `height` double DEFAULT NULL,
  `notes` varchar(255) DEFAULT NULL,
  `record_date` datetime(6) DEFAULT NULL,
  `sugar_level` double DEFAULT NULL,
  `symptoms` text,
  `weight` double DEFAULT NULL,
  `appointment_id` bigint DEFAULT NULL,
  `doctor_id` bigint NOT NULL,
  `patient_id` bigint NOT NULL,
  PRIMARY KEY (`id`),
  KEY `FKifeec8p5v06rt258odelw8s7j` (`appointment_id`),
  KEY `FKtny13k9v4o58styd47st3s2l5` (`doctor_id`),
  KEY `FKrav12h9aiw7pegjt62p8owwn3` (`patient_id`),
  CONSTRAINT `FKifeec8p5v06rt258odelw8s7j` FOREIGN KEY (`appointment_id`) REFERENCES `appointments` (`id`),
  CONSTRAINT `FKrav12h9aiw7pegjt62p8owwn3` FOREIGN KEY (`patient_id`) REFERENCES `patients` (`id`),
  CONSTRAINT `FKtny13k9v4o58styd47st3s2l5` FOREIGN KEY (`doctor_id`) REFERENCES `doctors` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Messages to a user.
-- Indexes: newest first for the list; unread ones for the counter.
CREATE TABLE `notifications` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `is_read` bit(1) NOT NULL,
  `message` text NOT NULL,
  `timestamp` datetime(6) DEFAULT NULL,
  `type` varchar(255) DEFAULT NULL,
  `user_id` bigint NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_notifications_user_id_timestamp` (`user_id`,`timestamp`),
  KEY `idx_notifications_user_id_is_read` (`user_id`,`is_read`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Patient details. Sign-in data is in users.
CREATE TABLE `patients` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `address` varchar(255) DEFAULT NULL,
  `age` int DEFAULT NULL,
  `height` double DEFAULT NULL,
  `name` varchar(255) NOT NULL,
  `phone` varchar(255) DEFAULT NULL,
  `weight` double DEFAULT NULL,
  `user_id` bigint NOT NULL,
  PRIMARY KEY (`id`),
  KEY `FKuwca24wcd1tg6pjex8lmc0y7` (`user_id`),
  CONSTRAINT `FKuwca24wcd1tg6pjex8lmc0y7` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Invoices. Status is PENDING, PAID or FAILED.
CREATE TABLE `payments` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `amount` double NOT NULL,
  `payment_date` datetime(6) DEFAULT NULL,
  `status` varchar(255) NOT NULL,
  `appointment_id` bigint NOT NULL,
  `doctor_id` bigint NOT NULL,
  PRIMARY KEY (`id`),
  KEY `FK9a0odew03qao7nlbdsesrux5u` (`appointment_id`),
  KEY `FKreq1k5wnjnje6p02k095vtw9r` (`doctor_id`),
  CONSTRAINT `FK9a0odew03qao7nlbdsesrux5u` FOREIGN KEY (`appointment_id`) REFERENCES `appointments` (`id`),
  CONSTRAINT `FKreq1k5wnjnje6p02k095vtw9r` FOREIGN KEY (`doctor_id`) REFERENCES `doctors` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Profile pictures, kept here because hosts such as Vercel delete local files on every restart.
-- The name is random and equals users.profile_image_url.
CREATE TABLE `profile_pictures` (
  `name` varchar(64) NOT NULL,
  `content` mediumblob NOT NULL,
  PRIMARY KEY (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Reception staff details. Sign-in data is in users.
CREATE TABLE `receptionists` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `name` varchar(255) NOT NULL,
  `phone` varchar(255) DEFAULT NULL,
  `user_id` bigint NOT NULL,
  PRIMARY KEY (`id`),
  KEY `FKq3ssn9a7reu88v2rnejl6vmte` (`user_id`),
  CONSTRAINT `FKq3ssn9a7reu88v2rnejl6vmte` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Sign-in accounts of every role. password holds a BCrypt hash. Email and username are unique.
CREATE TABLE `users` (
  `dtype` varchar(50) NOT NULL,
  `id` bigint NOT NULL AUTO_INCREMENT,
  `email` varchar(255) NOT NULL,
  `password` varchar(255) NOT NULL,
  `profile_image_url` varchar(255) DEFAULT NULL,
  `role` varchar(255) NOT NULL,
  `username` varchar(255) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `UK_6dotkott2kjsp8vw4d0m25fb7` (`email`),
  UNIQUE KEY `UK_r43af9ap4edm43mmtq01oddj6` (`username`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

SET FOREIGN_KEY_CHECKS = 1;

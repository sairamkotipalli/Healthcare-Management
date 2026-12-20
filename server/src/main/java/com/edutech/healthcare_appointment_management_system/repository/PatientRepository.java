package com.edutech.healthcare_appointment_management_system.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.edutech.healthcare_appointment_management_system.entity.Patient;

import java.util.Optional;

/** Database access for patients. */
@Repository
public interface PatientRepository extends JpaRepository<Patient, Long> {
    Optional<Patient> findByUserId(Long userId);
    Optional<Patient> findByUserUsername(String username);
    Optional<Patient> findByName(String name);
    java.util.List<Patient> findByNameContainingIgnoreCase(String name);
}

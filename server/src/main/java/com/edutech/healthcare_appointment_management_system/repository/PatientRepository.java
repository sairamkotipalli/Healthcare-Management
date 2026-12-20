package com.edutech.healthcare_appointment_management_system.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.edutech.healthcare_appointment_management_system.entity.Patient;

import java.util.Optional;

import javax.persistence.LockModeType;

/** Database access for patients. */
@Repository
public interface PatientRepository extends JpaRepository<Patient, Long> {
    /** For booking: two bookings for the same patient wait for each other, also with different doctors. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT p FROM Patient p WHERE p.id = :id")
    Optional<Patient> findLockedById(@Param("id") Long id);

    Optional<Patient> findByUserId(Long userId);
    Optional<Patient> findByUserUsername(String username);
    Optional<Patient> findByName(String name);
    java.util.List<Patient> findByNameContainingIgnoreCase(String name);
}

package com.edutech.healthcare_appointment_management_system.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.edutech.healthcare_appointment_management_system.entity.Doctor;

import java.util.Optional;
import javax.persistence.LockModeType;

/** Database access for doctors. */
@Repository
public interface DoctorRepository extends JpaRepository<Doctor, Long> {
    /** For booking: makes everyone who books this doctor wait in line until the transaction ends. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT d FROM Doctor d WHERE d.id = :id")
    Optional<Doctor> findLockedById(@Param("id") Long id);

    Optional<Doctor> findByUserId(Long userId);
    Optional<Doctor> findByUserUsername(String username);
    Optional<Doctor> findByName(String name);
    java.util.List<Doctor> findBySpecialtyContainingIgnoreCase(String specialty);
    java.util.List<Doctor> findByNameContainingIgnoreCase(String name);
}

package com.edutech.healthcare_appointment_management_system.repository;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.edutech.healthcare_appointment_management_system.entity.MedicalRecord;

import java.util.List;
import java.util.Set;

/** Database access for medical records. */
@Repository
public interface MedicalRecordRepository extends JpaRepository<MedicalRecord, Long> {
    @EntityGraph(attributePaths = {"patient", "doctor"})
    List<MedicalRecord> findByPatientId(Long patientId);
    @EntityGraph(attributePaths = {"patient", "doctor"})
    List<MedicalRecord> findByDoctorId(Long doctorId);
    boolean existsByAppointmentId(Long appointmentId);

    /** Numbers of the doctor's visits that have a record. */
    @Query("SELECT r.appointment.id FROM MedicalRecord r WHERE r.doctor.id = :doctorId AND r.appointment IS NOT NULL")
    Set<Long> findRecordedVisits(@Param("doctorId") Long doctorId);
    @EntityGraph(attributePaths = {"patient", "doctor"})
    List<MedicalRecord> findByPatientIdAndDoctorId(Long patientId, Long doctorId);

    @Override
    @EntityGraph(attributePaths = {"patient", "doctor"})
    List<MedicalRecord> findAll();
}

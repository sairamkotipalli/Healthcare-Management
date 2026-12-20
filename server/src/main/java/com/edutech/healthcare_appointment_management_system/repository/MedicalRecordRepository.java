package com.edutech.healthcare_appointment_management_system.repository;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.edutech.healthcare_appointment_management_system.entity.MedicalRecord;

import java.util.List;

/** Database access for medical records. */
@Repository
public interface MedicalRecordRepository extends JpaRepository<MedicalRecord, Long> {
    @EntityGraph(attributePaths = {"patient", "doctor"})
    List<MedicalRecord> findByPatientId(Long patientId);
    @EntityGraph(attributePaths = {"patient", "doctor"})
    List<MedicalRecord> findByDoctorId(Long doctorId);
    @EntityGraph(attributePaths = {"patient", "doctor"})
    List<MedicalRecord> findByPatientIdAndDoctorId(Long patientId, Long doctorId);

    @Override
    @EntityGraph(attributePaths = {"patient", "doctor"})
    List<MedicalRecord> findAll();
}

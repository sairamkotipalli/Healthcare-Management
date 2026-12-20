package com.edutech.healthcare_appointment_management_system.service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.edutech.healthcare_appointment_management_system.dto.MedicalRecordDto;
import com.edutech.healthcare_appointment_management_system.entity.Appointment;
import com.edutech.healthcare_appointment_management_system.entity.Doctor;
import com.edutech.healthcare_appointment_management_system.entity.MedicalRecord;
import com.edutech.healthcare_appointment_management_system.entity.Patient;
import com.edutech.healthcare_appointment_management_system.exception.ResourceNotFoundException;
import com.edutech.healthcare_appointment_management_system.repository.AppointmentRepository;
import com.edutech.healthcare_appointment_management_system.repository.DoctorRepository;
import com.edutech.healthcare_appointment_management_system.repository.MedicalRecordRepository;
import com.edutech.healthcare_appointment_management_system.repository.PatientRepository;

import java.time.LocalDate;
import java.util.List;

/** Medical records and the rules for who may read them. */
@Service
@Transactional
public class MedicalRecordService {

    @Autowired private MedicalRecordRepository medicalRecordRepository;
    @Autowired private PatientRepository patientRepository;
    @Autowired private DoctorRepository doctorRepository;
    @Autowired private AppointmentRepository appointmentRepository;
    @Autowired private AppointmentService appointmentService;

    public List<MedicalRecord> getByPatient(String username) {
        var patient = patientRepository.findByUserUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("Patient not found"));
        return medicalRecordRepository.findByPatientId(patient.getId());
    }

    public List<MedicalRecord> getByPatientId(Long patientId) {
        return medicalRecordRepository.findByPatientId(patientId);
    }

    public List<MedicalRecord> getPatientHistoryForDoctor(Long patientId, String doctorUsername) {
        Doctor doctor = doctorRepository.findByUserUsername(doctorUsername)
                .orElseThrow(() -> new ResourceNotFoundException("Doctor not found"));
        
        // Check if doctor has ever had an appointment with this patient
        boolean hasAppointment = appointmentRepository
                .existsByDoctorIdAndPatientId(doctor.getId(), patientId);
        
        if (!hasAppointment) {
            throw new IllegalArgumentException("Not authorized to view this patient's history");
        }
        
        return medicalRecordRepository.findByPatientId(patientId);
    }

    /** Loads one record, or refuses: patients see their own, doctors see those of patients they have seen. */
    public MedicalRecord getForUser(Long recordId, org.springframework.security.core.Authentication auth) {
        MedicalRecord record = medicalRecordRepository.findById(recordId)
                .orElseThrow(() -> new ResourceNotFoundException("Medical record not found"));
        Long patientId = record.getPatient().getId();

        boolean allowed = hasRole(auth, "RECEPTIONIST") || hasRole(auth, "ADMIN")
                || (hasRole(auth, "PATIENT") && patientRepository.findByUserUsername(auth.getName())
                        .filter(p -> p.getId().equals(patientId)).isPresent())
                || (hasRole(auth, "DOCTOR") && doctorRepository.findByUserUsername(auth.getName())
                        .filter(d -> appointmentRepository.existsByDoctorIdAndPatientId(d.getId(), patientId)).isPresent());
        if (!allowed) {
            throw new org.springframework.security.access.AccessDeniedException("Not authorized to view this medical record");
        }
        return record;
    }

    private boolean hasRole(org.springframework.security.core.Authentication auth, String role) {
        return auth.getAuthorities().stream().anyMatch(a -> a.getAuthority().equals("ROLE_" + role));
    }

    public List<MedicalRecord> getAll() {
        return medicalRecordRepository.findAll();
    }

    public MedicalRecord save(MedicalRecord record) {
        return medicalRecordRepository.save(record);
    }

    /**
     * Saves the result of a visit and completes it. Record, status and invoice are one transaction, so a
     * completed visit always has a record and a bill.
     */
    public MedicalRecord addRecord(Long appointmentId, String doctorUsername, MedicalRecordDto dto) {
        // Lock first: a second click waits here, then finds the record below
        Appointment appointment = appointmentRepository.findLockedById(appointmentId)
                .orElseThrow(() -> new ResourceNotFoundException("Appointment not found"));
        Doctor doctor = doctorRepository.findByUserUsername(doctorUsername)
                .orElseThrow(() -> new ResourceNotFoundException("Doctor not found"));
        
        if (!appointment.getDoctor().getId().equals(doctor.getId())) {
             throw new IllegalArgumentException("Not authorized to add record for this appointment");
        }
        if (medicalRecordRepository.existsByAppointmentId(appointmentId)) {
            throw new IllegalStateException("This visit already has a medical record");
        }
        // Visits completed before this rule existed may still get their missing record
        boolean open = !"COMPLETED".equalsIgnoreCase(appointment.getStatus());
        if (open) AppointmentService.requireOpen(appointment);
        if (appointment.getAppointmentTime().toLocalDate().isAfter(LocalDate.now())) {
            throw new IllegalStateException("This visit is on a later day, so it cannot be completed yet");
        }
        // Same order as a booking, doctor before patient: saving the record makes MySQL lock both
        doctorRepository.findLockedById(doctor.getId());
        if (dto.getDiagnosis() == null || dto.getDiagnosis().isBlank()) {
            throw new IllegalArgumentException("Please enter a diagnosis");
        }
        // An empty prescription has to be a decision, not something forgotten
        boolean noMedicines = dto.getPrescription() == null || dto.getPrescription().isEmpty();
        if (noMedicines && !dto.isNoMedicinesNeeded()) {
            throw new IllegalArgumentException("Add a medicine, or confirm that none is needed");
        }

        Patient patient = appointment.getPatient();
        if (dto.getAge() != null) patient.setAge(dto.getAge());
        if (dto.getWeight() != null) patient.setWeight(dto.getWeight());
        if (dto.getHeight() != null) patient.setHeight(dto.getHeight());
        patientRepository.save(patient);

        MedicalRecord record = MedicalRecord.builder()
                .patient(patient)
                .doctor(doctor)
                .appointment(appointment)
                .age(dto.getAge() != null ? dto.getAge() : patient.getAge())
                .weight(dto.getWeight() != null ? dto.getWeight() : patient.getWeight())
                .height(dto.getHeight() != null ? dto.getHeight() : patient.getHeight())
                .bp(dto.getBp())
                .sugarLevel(dto.getSugarLevel())
                .symptoms(dto.getSymptoms())
                .diagnosis(dto.getDiagnosis())
                .prescription(dto.getPrescription())
                .notes(dto.getNotes())
                .allergies(dto.getAllergies())
                .build();
        
        record = medicalRecordRepository.save(record);
        if (open) appointmentService.complete(appointment);
        return record;
    }
}

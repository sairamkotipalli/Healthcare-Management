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

import java.util.List;

/** Medical records and the rules for who may read them. */
@Service
@Transactional
public class MedicalRecordService {

    @Autowired private MedicalRecordRepository medicalRecordRepository;
    @Autowired private PatientRepository patientRepository;
    @Autowired private DoctorRepository doctorRepository;
    @Autowired private AppointmentRepository appointmentRepository;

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

    public MedicalRecord addRecord(Long appointmentId, String doctorUsername, MedicalRecordDto dto) {
        Doctor doctor = doctorRepository.findByUserUsername(doctorUsername)
                .orElseThrow(() -> new ResourceNotFoundException("Doctor not found"));
        
       Appointment appointment = appointmentRepository.findById(appointmentId)
                .orElseThrow(() -> new ResourceNotFoundException("Appointment not found"));
        
        if (!appointment.getDoctor().getId().equals(doctor.getId())) {
             throw new IllegalArgumentException("Not authorized to add record for this appointment");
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
        
        return medicalRecordRepository.save(record);
    }
}

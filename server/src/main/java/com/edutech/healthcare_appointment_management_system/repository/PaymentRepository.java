package com.edutech.healthcare_appointment_management_system.repository;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.edutech.healthcare_appointment_management_system.entity.Payment;

import java.util.List;
import java.util.Optional;

/** Database access for invoices. */
@Repository
public interface PaymentRepository extends JpaRepository<Payment, Long> {
    Optional<Payment> findFirstByAppointmentId(Long appointmentId);

    @Override
    @EntityGraph(attributePaths = {"doctor", "appointment", "appointment.patient", "appointment.doctor"})
    List<Payment> findAll();

    @EntityGraph(attributePaths = {"doctor", "appointment", "appointment.patient", "appointment.doctor"})
    List<Payment> findByStatusNotOrderByIdDesc(String status);

    @EntityGraph(attributePaths = {"doctor", "appointment", "appointment.patient", "appointment.doctor"})
    List<Payment> findByAppointmentPatientIdOrderByIdDesc(Long patientId);
}

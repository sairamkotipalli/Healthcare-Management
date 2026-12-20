package com.edutech.healthcare_appointment_management_system.service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.edutech.healthcare_appointment_management_system.entity.Appointment;
import com.edutech.healthcare_appointment_management_system.entity.Payment;
import com.edutech.healthcare_appointment_management_system.exception.ResourceNotFoundException;
import com.edutech.healthcare_appointment_management_system.repository.AppointmentRepository;
import com.edutech.healthcare_appointment_management_system.repository.PaymentRepository;

import java.time.LocalDateTime;

/** Invoices: one per visit, created when the visit is completed and paid at reception. */
@Service
@Transactional
public class PaymentService {

    @Autowired private PaymentRepository paymentRepository;
    @Autowired private AppointmentRepository appointmentRepository;

    /** Bills the fee agreed at booking. The caller holds the lock on the appointment, so this runs once per visit. */
    public void createForVisit(Appointment appointment) {
        Double fee = appointment.getFee();
        // A free visit has nothing to collect, so reception should not see it
        if (fee == null || fee <= 0) return;
        if (paymentRepository.findFirstByAppointmentId(appointment.getId()).isPresent()) return;

        paymentRepository.save(Payment.builder()
                .appointment(appointment)
                .doctor(appointment.getDoctor())
                .amount(fee)
                .status("PENDING")
                .build());
    }

    public Payment markAsPaid(Long id) {
        Payment payment = paymentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Invoice not found"));
        // Paying twice must not move the date of the first payment
        if (!"PAID".equals(payment.getStatus())) {
            payment.setStatus("PAID");
            payment.setPaymentDate(LocalDateTime.now());
        }
        return payment;
    }

    /** The administrator settles a visit with an extra charge. Uses the visit's invoice if it already has one. */
    public Payment settleWithExtra(Long appointmentId, double extra) {
        Appointment appointment = appointmentRepository.findLockedById(appointmentId)
                .orElseThrow(() -> new ResourceNotFoundException("Appointment not found with id: " + appointmentId));
        if (!"COMPLETED".equalsIgnoreCase(appointment.getStatus())) {
            throw new IllegalStateException("Only a completed visit can be billed");
        }
        if (extra < 0) throw new IllegalArgumentException("The extra charge cannot be below zero");
        Payment payment = paymentRepository.findFirstByAppointmentId(appointmentId).orElseGet(Payment::new);
        if ("PAID".equals(payment.getStatus())) {
            throw new IllegalStateException("The invoice of this visit is already paid");
        }
        payment.setAppointment(appointment);
        payment.setDoctor(appointment.getDoctor());
        payment.setAmount((appointment.getFee() != null ? appointment.getFee() : 0.0) + extra);
        payment.setStatus("PAID");
        payment.setPaymentDate(LocalDateTime.now());
        return paymentRepository.save(payment);
    }
}

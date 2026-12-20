package com.edutech.healthcare_appointment_management_system.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.edutech.healthcare_appointment_management_system.entity.Payment;
import com.edutech.healthcare_appointment_management_system.repository.PaymentRepository;
import com.edutech.healthcare_appointment_management_system.service.PaymentService;

import java.util.List;

/** Invoices: reception lists unpaid ones and marks them as paid. */
@RestController
@RequestMapping("/api/payments")

public class PaymentController {

    @Autowired
    private PaymentRepository paymentRepository;

    @Autowired
    private PaymentService paymentService;

    /** Reception only needs what is still to be paid; the full list grows with every visit. */
    @GetMapping("/unpaid")
    public ResponseEntity<List<Payment>> getUnpaid() {
        return ResponseEntity.ok(paymentRepository.findByStatusNotOrderByIdDesc("PAID"));
    }

    @GetMapping
    public ResponseEntity<List<Payment>> getAllPayments() {
        return ResponseEntity.ok(paymentRepository.findAll());
    }

    @GetMapping("/patient/{patientId}")
    public ResponseEntity<List<Payment>> getPatientPayments(@PathVariable Long patientId) {
        return ResponseEntity.ok(paymentRepository.findByAppointmentPatientIdOrderByIdDesc(patientId));
    }

    @PostMapping("/{id}/pay")
    public ResponseEntity<Payment> markAsPaid(@PathVariable Long id) {
        return ResponseEntity.ok(paymentService.markAsPaid(id));
    }
}

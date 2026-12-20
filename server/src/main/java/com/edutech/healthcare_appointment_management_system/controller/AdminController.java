package com.edutech.healthcare_appointment_management_system.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import com.edutech.healthcare_appointment_management_system.entity.Appointment;
import com.edutech.healthcare_appointment_management_system.entity.Doctor;
import com.edutech.healthcare_appointment_management_system.entity.Payment;
import com.edutech.healthcare_appointment_management_system.repository.DoctorRepository;
import com.edutech.healthcare_appointment_management_system.repository.PaymentRepository;
import com.edutech.healthcare_appointment_management_system.service.AppointmentService;
import com.edutech.healthcare_appointment_management_system.service.PaymentService;

import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/** Administrator actions: consultation fees and bills. */
@RestController
@RequestMapping("/api/admin")
public class AdminController {

    @Autowired private DoctorRepository doctorRepository;
    @Autowired private PaymentRepository paymentRepository;
    @Autowired private AppointmentService appointmentService;
    @Autowired private PaymentService paymentService;

    @PutMapping("/doctors/{id}/fee")
    public ResponseEntity<Doctor> assignConsultationFee(
            @PathVariable Long id, 
            @RequestParam Double fee) {
        Doctor doctor = doctorRepository.findById(id).orElseThrow();
        doctor.setConsultationFee(fee);
        return ResponseEntity.ok(doctorRepository.save(doctor));
    }

    @PostMapping("/appointments/{appointmentId}/bill")
    public ResponseEntity<Payment> createBill(
            @PathVariable Long appointmentId,
            @RequestBody Map<String, Object> req) {
        double extra = req.containsKey("amount") ? Double.parseDouble(req.get("amount").toString()) : 0.0;
        return ResponseEntity.ok(paymentService.settleWithExtra(appointmentId, extra));
    }

    @GetMapping("/payments")
    public ResponseEntity<List<Payment>> getAllPayments() {
        return ResponseEntity.ok(paymentRepository.findAll());
    }

    @GetMapping({"/appointments/range", "/appointments/filter"})
    public ResponseEntity<List<Appointment>> getAppointmentsByRange(
            @RequestParam(required = false, name = "start") String start,
            @RequestParam(required = false, name = "end") String end,
            @RequestParam(required = false, name = "startDate") String startDate,
            @RequestParam(required = false, name = "endDate") String endDate) {
        String actualStart = startDate != null ? startDate : start;
        String actualEnd = endDate != null ? endDate : end;
        return ResponseEntity.ok(appointmentService.getAppointmentsByDateRange(
                AppointmentService.rangeStart(actualStart), AppointmentService.rangeEnd(actualEnd)));
    }
}

package com.edutech.healthcare_appointment_management_system.service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.edutech.healthcare_appointment_management_system.dto.AppointmentDto;
import com.edutech.healthcare_appointment_management_system.entity.Appointment;
import com.edutech.healthcare_appointment_management_system.entity.Doctor;
import com.edutech.healthcare_appointment_management_system.entity.DoctorAvailability;
import com.edutech.healthcare_appointment_management_system.entity.Patient;
import com.edutech.healthcare_appointment_management_system.entity.WorkingHours;
import com.edutech.healthcare_appointment_management_system.exception.ResourceNotFoundException;
import com.edutech.healthcare_appointment_management_system.repository.AppointmentRepository;
import com.edutech.healthcare_appointment_management_system.repository.DoctorAvailabilityRepository;
import com.edutech.healthcare_appointment_management_system.repository.DoctorRepository;
import com.edutech.healthcare_appointment_management_system.repository.PatientRepository;

/** Booking rules: one appointment per doctor and time, and the slot follows every move or cancellation. */
@Service
@Transactional
public class AppointmentService {

    /** Either end of a date filter may be left empty: no start means from the beginning, no end means no limit. */
    public static LocalDateTime rangeStart(String value) {
        return value == null || value.isBlank() ? LocalDateTime.of(1970, 1, 1, 0, 0) : LocalDateTime.parse(value);
    }

    public static LocalDateTime rangeEnd(String value) {
        return value == null || value.isBlank() ? LocalDateTime.of(9999, 1, 1, 0, 0) : LocalDateTime.parse(value);
    }


    private static final Logger log = LoggerFactory.getLogger(AppointmentService.class);
    private static final DateTimeFormatter FORMATTER = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss");
    // How a time reads in a notification: "Thu 24 Dec, 12:00 PM"
    private static final DateTimeFormatter READABLE = DateTimeFormatter.ofPattern("EEE d MMM, h:mm a", java.util.Locale.US);

    @Autowired private AppointmentRepository appointmentRepository;
    @Autowired private PatientRepository patientRepository;
    @Autowired private DoctorRepository doctorRepository;
    @Autowired private NotificationService notificationService;
    @Autowired private PaymentService paymentService;
    @Autowired private DoctorAvailabilityRepository availabilityRepository;

    /** A patient books for themself; the patient is taken from the sign-in, never from the request. */
    public Appointment scheduleByPatient(String username, Long doctorId, AppointmentDto dto) {
        Patient patient = patientRepository.findByUserUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("Patient not found"));
        Doctor doctor = doctorRepository.findById(doctorId)
                .orElseThrow(() -> new ResourceNotFoundException("Doctor not found with id: " + doctorId));

        String aptStr = dto.getAppointmentTime().replace("T", " ");
        if (aptStr.length() == 16) {
            aptStr += ":00";
        }
        LocalDateTime apptTime = LocalDateTime.parse(aptStr, FORMATTER);
        reserveSlot(doctor, apptTime);

        Appointment appointment = Appointment.builder()
                .patient(patient)
                .doctor(doctor)
                .appointmentTime(apptTime)
                .notes(dto.getNotes())
                .status("SCHEDULED")
                .fee(doctor.getConsultationFee() != null ? doctor.getConsultationFee() : 0.0)
                .build();
        appointment = appointmentRepository.save(appointment);

        notificationService.createNotification(patient.getUser().getId(),
                "Appointment scheduled with Dr. " + doctor.getName() + " on " + apptTime.format(READABLE), "APPOINTMENT");
        notificationService.createNotification(doctor.getUser().getId(),
                "New appointment from " + patient.getName() + " on " + apptTime.format(READABLE), "APPOINTMENT");
        log.info("Appointment scheduled: patient={}, doctor={}", patient.getName(), doctor.getName());
        
        return appointment;
    }

    public Appointment scheduleByReceptionist(AppointmentDto dto) {
        Patient patient = patientRepository.findById(dto.getPatientId())
                .orElseThrow(() -> new ResourceNotFoundException("Patient not found with id: " + dto.getPatientId()));
        Doctor doctor = doctorRepository.findById(dto.getDoctorId())
                .orElseThrow(() -> new ResourceNotFoundException("Doctor not found with id: " + dto.getDoctorId()));

        return saveAppointmentAndSyncPatient(patient, doctor, dto);
    }

    public Appointment scheduleByReceptionistByName(AppointmentDto dto) {
        Patient patient = patientRepository.findByName(dto.getPatientName())
                .orElseThrow(() -> new ResourceNotFoundException("Patient not found with name: " + dto.getPatientName()));
        Doctor doctor = doctorRepository.findByName(dto.getDoctorName())
                .orElseThrow(() -> new ResourceNotFoundException("Doctor not found with name: " + dto.getDoctorName()));

        return saveAppointmentAndSyncPatient(patient, doctor, dto);
    }

    private Appointment saveAppointmentAndSyncPatient(Patient patient, Doctor doctor, AppointmentDto dto) {
        // Reception measures these at the desk, so keep the patient's profile current
        if (dto.getAge() != null) patient.setAge(dto.getAge());
        if (dto.getWeight() != null) patient.setWeight(dto.getWeight());
        patientRepository.save(patient);
        
        String aptStr = dto.getAppointmentTime().replace("T", " ");
        if (aptStr.length() == 16) {
            aptStr += ":00";
        }
        LocalDateTime apptTime = LocalDateTime.parse(aptStr, FORMATTER);
        reserveSlot(doctor, apptTime);

        Appointment appointment = Appointment.builder()
                .patient(patient)
                .doctor(doctor)
                .appointmentTime(apptTime)
                .notes(dto.getNotes())
                .problem(dto.getProblem())
                .status("Pending")
                .fee(doctor.getConsultationFee() != null ? doctor.getConsultationFee() : 0.0)
                .build();
        appointment = appointmentRepository.save(appointment);

        notificationService.createNotification(patient.getUser().getId(),
                "Appointment scheduled by reception with Dr. " + doctor.getName() + " on " + apptTime.format(READABLE), "APPOINTMENT");
        notificationService.createNotification(doctor.getUser().getId(),
                "Receptionist scheduled an appointment for you with " + patient.getName() + " on " + apptTime.format(READABLE), "APPOINTMENT");
        
        return appointment;
    }

    /** Moves an appointment. If the new time is taken, everything rolls back and the old time is kept. */
    public Appointment reschedule(Long appointmentId, AppointmentDto dto) {
        Appointment appointment = appointmentRepository.findLockedById(appointmentId)
                .orElseThrow(() -> new ResourceNotFoundException("Appointment not found with id: " + appointmentId));
        requireNotCancelled(appointment);
        if ("COMPLETED".equalsIgnoreCase(appointment.getStatus())) {
            throw new IllegalStateException("This visit is already completed. Please book a new one.");
        }

        String aptStr = dto.getAppointmentTime().replace("T", " ");
        if (aptStr.length() == 16) {
            aptStr += ":00";
        }
        LocalDateTime newTime = LocalDateTime.parse(aptStr, FORMATTER);
        if (!newTime.equals(appointment.getAppointmentTime())) {
            // Same order as a booking, doctor then slots, so the two cannot block each other
            doctorRepository.findLockedById(appointment.getDoctor().getId());
            releaseSlot(appointment.getDoctor(), appointment.getAppointmentTime());
            reserveSlot(appointment.getDoctor(), newTime);
            // A new time needs its own reminders
            appointment.setIsReminded30m(false);
            appointment.setIsReminded5m(false);
        }
        appointment.setAppointmentTime(newTime);
        appointment.setStatus("Pending");
        if (dto.getNotes() != null) appointment.setNotes(dto.getNotes());
        appointment = appointmentRepository.save(appointment);

        notificationService.createNotification(appointment.getPatient().getUser().getId(),
                "Your appointment has been rescheduled to " + newTime.format(READABLE), "APPOINTMENT");
        log.info("Appointment {} rescheduled", appointmentId);
        
        return appointment;
    }

    public List<Appointment> getByPatient(String username) {
        Patient patient = patientRepository.findByUserUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("Patient not found"));
        return appointmentRepository.findByPatientIdOrderById(patient.getId());
    }

    public List<Appointment> getByDoctor(String username) {
        Doctor doctor = doctorRepository.findByUserUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("Doctor not found"));
        return appointmentRepository.findByDoctorIdOrderById(doctor.getId());
    }

    public List<Appointment> getAll() {
        return appointmentRepository.findAll();
    }

    public List<Appointment> getTodayAppointments() {
        LocalDateTime start = LocalDateTime.of(LocalDate.now(), LocalTime.MIN);
        LocalDateTime end = LocalDateTime.of(LocalDate.now(), LocalTime.MAX);
        return appointmentRepository.findByAppointmentTimeBetweenOrderById(start, end);
    }

    public List<Appointment> getYesterdayAppointments() {
        LocalDateTime start = LocalDateTime.of(LocalDate.now().minusDays(1), LocalTime.MIN);
        LocalDateTime end = LocalDateTime.of(LocalDate.now().minusDays(1), LocalTime.MAX);
        return appointmentRepository.findByAppointmentTimeBetweenOrderById(start, end);
    }

    public List<Appointment> getAppointmentsByDateRange(LocalDateTime start, LocalDateTime end) {
        return appointmentRepository.findByAppointmentTimeBetweenOrderById(start, end);
    }

    public List<Appointment> getTodayAppointmentsForDoctor(String username) {
        Doctor doctor = doctorRepository.findByUserUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("Doctor not found"));
        LocalDateTime start = LocalDateTime.of(LocalDate.now(), LocalTime.MIN);
        LocalDateTime end = LocalDateTime.of(LocalDate.now(), LocalTime.MAX);
        return appointmentRepository.findByDoctorIdAndAppointmentTimeBetween(doctor.getId(), start, end);
    }

    public List<Appointment> getAppointmentsByDateRangeForDoctor(String username, LocalDateTime start, LocalDateTime end) {
        Doctor doctor = doctorRepository.findByUserUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("Doctor not found"));
        return appointmentRepository.findByDoctorIdAndAppointmentTimeBetween(doctor.getId(), start, end);
    }

    public org.springframework.data.domain.Page<Appointment> getPaginatedAppointments(int page, int size, String status) {
        if (status != null && !status.trim().isEmpty()) {
            return appointmentRepository.findByStatus(status, org.springframework.data.domain.PageRequest.of(page, size, org.springframework.data.domain.Sort.by("appointmentTime").descending()));
        }
        return appointmentRepository.findAll(org.springframework.data.domain.PageRequest.of(page, size, org.springframework.data.domain.Sort.by("appointmentTime").descending()));
    }

    public Appointment updateStatus(Long appointmentId, String doctorUsername, String status) {
        // Lock first: MySQL then shows the checks below what an earlier request has just saved
        Appointment appointment = appointmentRepository.findLockedById(appointmentId)
                .orElseThrow(() -> new ResourceNotFoundException("Appointment not found with id: " + appointmentId));
        Doctor doctor = doctorRepository.findByUserUsername(doctorUsername)
                .orElseThrow(() -> new ResourceNotFoundException("Doctor not found"));
        if (!appointment.getDoctor().getId().equals(doctor.getId())) {
             throw new IllegalArgumentException("Not authorized to update this appointment");
        }
        requireNotCancelled(appointment);
        if ("COMPLETED".equalsIgnoreCase(appointment.getStatus())) {
            // A repeated click is harmless, but a billed visit cannot be reopened
            if ("COMPLETED".equalsIgnoreCase(status)) return appointment;
            throw new IllegalStateException("This visit is already completed");
        }
        
        if ("CANCELLED".equalsIgnoreCase(status)) {
            releaseSlot(doctor, appointment.getAppointmentTime());
        }
        
        appointment.setStatus(status);
        appointment = appointmentRepository.save(appointment);
        if ("COMPLETED".equalsIgnoreCase(status)) {
            paymentService.createForVisit(appointment);
        }
        return appointment;
    }

    /** A patient cancels their own upcoming appointment, which frees the slot for others. */
    public Appointment cancelByPatient(Long appointmentId, String username) {
        Appointment appointment = appointmentRepository.findLockedById(appointmentId)
                .filter(a -> a.getPatient().getUser().getUsername().equals(username))
                .orElseThrow(() -> new ResourceNotFoundException("Appointment not found"));
        String status = appointment.getStatus();
        if ("CANCELLED".equalsIgnoreCase(status) || "COMPLETED".equalsIgnoreCase(status)) {
            throw new IllegalStateException("This appointment is already " + status.toLowerCase());
        }
        if (appointment.getAppointmentTime().isBefore(LocalDateTime.now())) {
            throw new IllegalStateException("Past appointments cannot be cancelled");
        }

        releaseSlot(appointment.getDoctor(), appointment.getAppointmentTime());
        appointment.setStatus("CANCELLED");
        appointment = appointmentRepository.save(appointment);

        notificationService.createNotification(appointment.getDoctor().getUser().getId(),
                appointment.getPatient().getName() + " cancelled the appointment on "
                        + appointment.getAppointmentTime().format(READABLE), "APPOINTMENT");
        return appointment;
    }

    /** A cancelled slot may already belong to someone else, so the appointment cannot come back. */
    private static void requireNotCancelled(Appointment appointment) {
        if ("CANCELLED".equalsIgnoreCase(appointment.getStatus())) {
            throw new IllegalStateException("This appointment was cancelled. Please book a new one.");
        }
    }

    /**
     * Takes the slot for this time or fails if it is taken. Of two people booking the same time only one
     * succeeds: the doctor's row is locked first. Locking the slots alone is not enough, because a day
     * without bookings has no rows to lock.
     */
    private void reserveSlot(Doctor doctor, LocalDateTime time) {
        doctorRepository.findLockedById(doctor.getId());
        requireWorking(doctor, time);
        LocalTime clock = time.toLocalTime();
        DoctorAvailability free = null;
        for (DoctorAvailability slot : availabilityRepository.findByDoctorIdAndDate(doctor.getId(), time.toLocalDate())) {
            if (!covers(slot, clock)) continue;
            if (Boolean.TRUE.equals(slot.getIsBooked())) {
                throw new IllegalStateException("Doctor is already booked at this time");
            }
            if (free == null) free = slot;
        }
        if (free == null) {
            // No published slot: create one so the same time cannot be booked twice
            free = new DoctorAvailability();
            free.setDoctor(doctor);
            free.setDate(time.toLocalDate());
            free.setStartTime(clock);
            // Keep the end on the same day, or a late booking would never match its own slot
            free.setEndTime(clock.isBefore(LocalTime.of(23, 30)) ? clock.plusMinutes(30) : LocalTime.of(23, 59, 59));
        }
        free.setIsBooked(true);
        availabilityRepository.save(free);
    }

    /** The website only offers times that pass these checks; this stops every other way in. */
    private static void requireWorking(Doctor doctor, LocalDateTime time) {
        String name = "Dr. " + doctor.getName();
        WorkingHours hours = doctor.getWorkingHours();
        if ("UNAVAILABLE".equals(doctor.getAvailability())) {
            throw new IllegalStateException(name + " is not accepting visits at the moment");
        }
        if (hours == null) {
            throw new IllegalStateException(name + " has not set working hours yet");
        }
        if (time.isBefore(LocalDateTime.now())) {
            throw new IllegalStateException("That time has already passed");
        }
        if (!hours.covers(time)) {
            throw new IllegalStateException(name + " does not work at that time. Working hours: " + hours.describe());
        }
        if (!WorkingHours.onStep(time.toLocalTime())) {
            throw new IllegalStateException("Visits start on the hour or at half past");
        }
    }

    /** Gives the time back after a cancellation or a move. */
    private void releaseSlot(Doctor doctor, LocalDateTime time) {
        for (DoctorAvailability slot : availabilityRepository.findByDoctorIdAndDate(doctor.getId(), time.toLocalDate())) {
            if (covers(slot, time.toLocalTime()) && Boolean.TRUE.equals(slot.getIsBooked())) {
                slot.setIsBooked(false);
                availabilityRepository.save(slot);
                return;
            }
        }
    }

    private static boolean covers(DoctorAvailability slot, LocalTime clock) {
        return !clock.isBefore(slot.getStartTime()) && clock.isBefore(slot.getEndTime());
    }
}

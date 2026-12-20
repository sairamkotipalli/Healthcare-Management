package com.edutech.healthcare_appointment_management_system.service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.edutech.healthcare_appointment_management_system.dto.DashboardStatsDto;
import com.edutech.healthcare_appointment_management_system.entity.Doctor;
import com.edutech.healthcare_appointment_management_system.entity.Patient;
import com.edutech.healthcare_appointment_management_system.exception.ResourceNotFoundException;
import com.edutech.healthcare_appointment_management_system.repository.AppointmentRepository;
import com.edutech.healthcare_appointment_management_system.repository.DoctorRepository;
import com.edutech.healthcare_appointment_management_system.repository.PatientRepository;

import com.edutech.healthcare_appointment_management_system.dto.DailyAppointmentsDto;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.HashMap;
import java.util.Map;

/** Counts and totals for the dashboards, calculated by the database instead of by loading every row. */
@Service
public class DashboardService {

    @Autowired private AppointmentRepository appointmentRepository;
    @Autowired private DoctorRepository doctorRepository;
    @Autowired private PatientRepository patientRepository;

    public DashboardStatsDto getPatientStats(String username) {
        Patient patient = patientRepository.findByUserUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("Patient not found"));

        long total = appointmentRepository.countByPatientId(patient.getId());
        long upcoming = appointmentRepository
                .countByPatientIdAndAppointmentTimeAfter(patient.getId(), LocalDateTime.now());
        long cancelled = appointmentRepository.countByPatientIdAndStatus(patient.getId(), "CANCELLED");
        long completed = appointmentRepository.countByPatientIdAndStatus(patient.getId(), "COMPLETED");

        return DashboardStatsDto.builder()
                .totalAppointments(total)
                .upcomingAppointments((long) upcoming)
                .cancelledAppointments(cancelled)
                .completedAppointments(completed)
                .totalDoctors(doctorRepository.count())
                .build();
    }

    public DashboardStatsDto getDoctorStats(String username) {
        Doctor doctor = doctorRepository.findByUserUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("Doctor not found"));

        LocalDateTime startOfDay = LocalDateTime.now().withHour(0).withMinute(0).withSecond(0);
        LocalDateTime endOfDay = LocalDateTime.now().withHour(23).withMinute(59).withSecond(59);

        long todayCount = appointmentRepository
                .countByDoctorIdAndAppointmentTimeBetween(doctor.getId(), startOfDay, endOfDay);
        long totalPatients = appointmentRepository.countDistinctPatientsByDoctorId(doctor.getId());
        long totalAppts = appointmentRepository.countByDoctorId(doctor.getId());

        return DashboardStatsDto.builder()
                .todayAppointments((long) todayCount)
                .upcomingAppointments(appointmentRepository.countUpcomingForDoctor(doctor.getId(), LocalDateTime.now()))
                .totalPatients(totalPatients)
                .totalAppointments(totalAppts)
                .build();
    }

    public DashboardStatsDto getReceptionistStats() {
        long total = appointmentRepository.count();
        // Patients book as "SCHEDULED", reception as "Pending"; both are still to come
        long pending = appointmentRepository.countByStatus("SCHEDULED") + appointmentRepository.countByStatus("PENDING");
        long cancelled = appointmentRepository.countByStatus("CANCELLED");
        long totalDoctors = doctorRepository.count();
        long totalPatients = patientRepository.count();

        return DashboardStatsDto.builder()
                .totalAppointments(total)
                .pendingAppointments(pending)
                .cancelledAppointments(cancelled)
                .totalDoctors(totalDoctors)
                .totalPatients(totalPatients)
                .build();
    }

    /** The last days up to and including today. Days without appointments are included as zero. */
    public List<DailyAppointmentsDto> getDailyAppointments(int days) {
        LocalDate first = LocalDate.now().minusDays(days - 1L);
        Map<String, Object[]> byDate = new HashMap<>();
        for (Object[] row : appointmentRepository.countPerDay(first.atStartOfDay(), LocalDate.now().plusDays(1).atStartOfDay())) {
            byDate.put(row[0].toString(), row);
        }

        List<DailyAppointmentsDto> result = new ArrayList<>();
        for (int i = 0; i < days; i++) {
            String date = first.plusDays(i).toString();
            Object[] row = byDate.get(date);
            long all = row == null ? 0 : ((Number) row[1]).longValue();
            long completed = row == null ? 0 : ((Number) row[2]).longValue();
            long cancelled = row == null ? 0 : ((Number) row[3]).longValue();
            result.add(new DailyAppointmentsDto(date, completed, all - completed - cancelled, cancelled));
        }
        return result;
    }

    public DashboardStatsDto getAdminStats() {
        long totalDoctors = doctorRepository.count();
        long totalPatients = patientRepository.count();

        long totalAppointments = 0;
        double totalRevenue = 0;
        Map<String, Double> revenuePerDoctor = new HashMap<>();
        Map<String, Long> appointmentsPerDoctor = new HashMap<>();
        for (Object[] row : appointmentRepository.summarizeByDoctor()) {
            String doctorName = (String) row[0];
            long count = ((Number) row[1]).longValue();
            long completed = ((Number) row[2]).longValue();
            double revenue = ((Number) row[3]).doubleValue();
            totalAppointments += count;
            totalRevenue += revenue;
            appointmentsPerDoctor.put(doctorName, count);
            if (completed > 0) {
                revenuePerDoctor.put(doctorName, revenue);
            }
        }

        return DashboardStatsDto.builder()
                .totalAppointments(totalAppointments)
                .totalDoctors(totalDoctors)
                .totalPatients(totalPatients)
                .totalRevenue(totalRevenue)
                .revenuePerDoctor(revenuePerDoctor)
                .appointmentsPerDoctor(appointmentsPerDoctor)
                .build();
    }
}

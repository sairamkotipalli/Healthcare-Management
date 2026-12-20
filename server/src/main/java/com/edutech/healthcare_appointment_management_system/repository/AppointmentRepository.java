package com.edutech.healthcare_appointment_management_system.repository;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.edutech.healthcare_appointment_management_system.entity.Appointment;

import javax.persistence.LockModeType;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

/**
 * Appointment queries. The entity graphs load patient and doctor in the same query;
 * without them a list of 100 appointments would cost up to 200 more.
 */
@Repository
public interface AppointmentRepository extends JpaRepository<Appointment, Long> {
    /** For status changes: a second request waits, then sees the new status. Prevents billing a visit twice. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT a FROM Appointment a WHERE a.id = :id")
    Optional<Appointment> findLockedById(@Param("id") Long id);

    @EntityGraph(attributePaths = {"patient", "doctor"})
    List<Appointment> findByPatientIdOrderById(Long patientId);
    @EntityGraph(attributePaths = {"patient", "doctor"})
    List<Appointment> findByDoctorIdOrderById(Long doctorId);
    @EntityGraph(attributePaths = {"patient", "doctor"})
    List<Appointment> findByStatus(String status);
    @EntityGraph(attributePaths = {"patient", "doctor"})
    org.springframework.data.domain.Page<Appointment> findByStatus(String status, org.springframework.data.domain.Pageable pageable);
    long countByPatientId(Long patientId);
    long countByDoctorId(Long doctorId);
    long countByStatus(String status);
    long countByDoctorIdAndStatus(Long doctorId, String status);
    @EntityGraph(attributePaths = {"patient", "doctor"})
    List<Appointment> findByPatientIdAndAppointmentTimeAfter(Long patientId, LocalDateTime time);

    @EntityGraph(attributePaths = {"patient", "doctor"})
    List<Appointment> findByAppointmentTimeBetweenOrderById(LocalDateTime start, LocalDateTime end);
    @EntityGraph(attributePaths = {"patient", "doctor"})
    List<Appointment> findByStatusAndAppointmentTimeBetween(String status, LocalDateTime start, LocalDateTime end);
    @EntityGraph(attributePaths = {"patient", "doctor"})
    List<Appointment> findByPatientIdAndAppointmentTimeBetween(Long patientId, LocalDateTime start, LocalDateTime end);

    @EntityGraph(attributePaths = {"patient", "doctor"})
    @Query("SELECT a FROM Appointment a WHERE a.doctor.id = :doctorId AND a.appointmentTime BETWEEN :start AND :end ORDER BY a.appointmentTime ASC")
    List<Appointment> findByDoctorIdAndAppointmentTimeBetween(@Param("doctorId") Long doctorId,
                                                              @Param("start") LocalDateTime start,
                                                              @Param("end") LocalDateTime end);

    @Query("SELECT COUNT(DISTINCT a.patient.id) FROM Appointment a WHERE a.doctor.id = :doctorId")
    long countDistinctPatientsByDoctorId(@Param("doctorId") Long doctorId);

    @Override
    @EntityGraph(attributePaths = {"patient", "doctor"})
    List<Appointment> findAll();

    @Override
    @EntityGraph(attributePaths = {"patient", "doctor"})
    org.springframework.data.domain.Page<Appointment> findAll(org.springframework.data.domain.Pageable pageable);

    /** Nobody can be with two doctors at once. */
    @Query("SELECT COUNT(a) > 0 FROM Appointment a WHERE a.patient.id = :patientId AND a.appointmentTime = :time "
            + "AND UPPER(a.status) IN ('PENDING', 'SCHEDULED')")
    boolean hasOpenVisitAt(@Param("patientId") Long patientId, @Param("time") LocalDateTime time);

    boolean existsByDoctorIdAndPatientId(Long doctorId, Long patientId);

    long countByPatientIdAndStatus(Long patientId, String status);

    long countByPatientIdAndAppointmentTimeAfter(Long patientId, LocalDateTime time);

    @Query("SELECT COUNT(a) FROM Appointment a WHERE a.doctor.id = :doctorId AND a.appointmentTime > :now "
            + "AND UPPER(a.status) NOT IN ('CANCELLED', 'COMPLETED', 'NO_SHOW')")
    long countUpcomingForDoctor(@Param("doctorId") Long doctorId, @Param("now") LocalDateTime now);

    long countByDoctorIdAndAppointmentTimeBetween(Long doctorId, LocalDateTime start, LocalDateTime end);

    /** One row per doctor: name, number of appointments, number completed, revenue from completed ones. */
    @Query("SELECT d.name, COUNT(a), "
            + "SUM(CASE WHEN UPPER(a.status) = 'COMPLETED' THEN 1 ELSE 0 END), "
            + "SUM(CASE WHEN UPPER(a.status) = 'COMPLETED' THEN COALESCE(a.fee, 0.0) ELSE 0.0 END) "
            + "FROM Appointment a JOIN a.doctor d GROUP BY d.name")
    List<Object[]> summarizeByDoctor();

    /** One row per day that has appointments: date, all, completed, cancelled or missed. Native because JPQL has no DATE(). */
    @Query(value = "SELECT DATE(appointment_time), COUNT(*), "
            + "SUM(CASE WHEN UPPER(status) = 'COMPLETED' THEN 1 ELSE 0 END), "
            + "SUM(CASE WHEN UPPER(status) IN ('CANCELLED', 'NO_SHOW') THEN 1 ELSE 0 END) "
            + "FROM appointments WHERE appointment_time >= :start AND appointment_time < :end "
            + "GROUP BY DATE(appointment_time)", nativeQuery = true)
    List<Object[]> countPerDay(@Param("start") LocalDateTime start, @Param("end") LocalDateTime end);

    @Query("SELECT a FROM Appointment a JOIN FETCH a.patient p JOIN FETCH p.user JOIN FETCH a.doctor d JOIN FETCH d.user "
            + "WHERE UPPER(a.status) IN ('PENDING', 'SCHEDULED') AND a.appointmentTime BETWEEN :start AND :end")
    List<Appointment> findUpcomingForReminders(@Param("start") LocalDateTime start, @Param("end") LocalDateTime end);

    // The claim* updates return 1 for exactly one caller, so a reminder is never sent twice.
    @Modifying
    @Query("UPDATE Appointment a SET a.isReminded30m = true WHERE a.id = :id AND (a.isReminded30m IS NULL OR a.isReminded30m = false)")
    int claim30MinuteReminder(@Param("id") Long id);

    @Modifying
    @Query("UPDATE Appointment a SET a.isReminded5m = true WHERE a.id = :id AND (a.isReminded5m IS NULL OR a.isReminded5m = false)")
    int claim5MinuteReminder(@Param("id") Long id);
}

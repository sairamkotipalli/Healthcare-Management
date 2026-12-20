package com.edutech.healthcare_appointment_management_system.service;

import com.edutech.healthcare_appointment_management_system.entity.Appointment;
import com.edutech.healthcare_appointment_management_system.repository.AppointmentRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.LocalDateTime;

/** Sends the 30-minute and 5-minute appointment reminders to the patient and the doctor. */
@Service
public class AppointmentReminderService {

    @Autowired private AppointmentRepository appointmentRepository;
    @Autowired private NotificationService notificationService;

    @Transactional
    public void sendDueReminders() {
        LocalDateTime now = LocalDateTime.now();

        for (Appointment appt : appointmentRepository.findUpcomingForReminders(now, now.plusMinutes(31))) {
            long minutesUntil = Duration.between(now, appt.getAppointmentTime()).toMinutes();

            if (minutesUntil > 15 && minutesUntil <= 30
                    && appointmentRepository.claim30MinuteReminder(appt.getId()) == 1) {
                notifyBoth(appt, "REMINDER_30",
                        "Your appointment with Dr. " + appt.getDoctor().getName() + " starts in 30 minutes.",
                        "Your appointment with " + appt.getPatient().getName() + " starts in 30 minutes.");
            } else if (minutesUntil <= 5
                    && appointmentRepository.claim5MinuteReminder(appt.getId()) == 1) {
                notifyBoth(appt, "REMINDER_5",
                        "Your appointment with Dr. " + appt.getDoctor().getName() + " starts in 5 minutes.",
                        "Your appointment with " + appt.getPatient().getName() + " starts in 5 minutes.");
            }
        }
    }

    private void notifyBoth(Appointment appt, String type, String patientMessage, String doctorMessage) {
        notificationService.createNotification(appt.getPatient().getUser().getId(), patientMessage, type);
        notificationService.createNotification(appt.getDoctor().getUser().getId(), doctorMessage, type);
    }
}

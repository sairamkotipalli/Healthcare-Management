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
                        "Reminder: You have an appointment with Dr. " + appt.getDoctor().getName() + " in 30 minutes.",
                        "Reminder: Appointment with Patient " + appt.getPatient().getName() + " in 30 minutes.");
            } else if (minutesUntil <= 5
                    && appointmentRepository.claim5MinuteReminder(appt.getId()) == 1) {
                notifyBoth(appt, "REMINDER_5",
                        "URGENT: Your appointment with Dr. " + appt.getDoctor().getName() + " starts in 5 minutes! Please join or be ready.",
                        "URGENT: Appointment with Patient " + appt.getPatient().getName() + " starts in 5 minutes!");
            }
        }
    }

    private void notifyBoth(Appointment appt, String type, String patientMessage, String doctorMessage) {
        notificationService.createNotification(appt.getPatient().getUser().getId(), patientMessage, type);
        notificationService.createNotification(appt.getDoctor().getUser().getId(), doctorMessage, type);
    }
}

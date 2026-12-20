package com.edutech.healthcare_appointment_management_system.scheduler;

import com.edutech.healthcare_appointment_management_system.service.AppointmentReminderService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/** Looks for due reminders every minute. Hosts that sleep when idle use app.reminders-on-read instead. */
@Component
public class AppointmentReminderScheduler {

    @Autowired private AppointmentReminderService reminderService;

    // Run every minute
    @Scheduled(fixedRate = 60000)
    public void sendReminders() {
        reminderService.sendDueReminders();
    }
}

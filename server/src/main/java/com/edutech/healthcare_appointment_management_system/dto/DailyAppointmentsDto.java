package com.edutech.healthcare_appointment_management_system.dto;

/** Appointments on one day, split by state, for the administrator's charts. */
public class DailyAppointmentsDto {
    private final String date;
    private final long completed;
    private final long open;
    private final long cancelled;

    public DailyAppointmentsDto(String date, long completed, long open, long cancelled) {
        this.date = date;
        this.completed = completed;
        this.open = open;
        this.cancelled = cancelled;
    }

    public String getDate() { return date; }
    public long getCompleted() { return completed; }
    public long getOpen() { return open; }
    public long getCancelled() { return cancelled; }
}

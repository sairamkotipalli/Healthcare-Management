package com.edutech.healthcare_appointment_management_system.dto;

import java.time.LocalDate;
import java.time.LocalTime;

/** A free period a doctor wants to publish. */
public class DoctorAvailabilityDto {
    private LocalDate date;
    private LocalTime startTime;
    private LocalTime endTime;
    
    public DoctorAvailabilityDto() {}

    public DoctorAvailabilityDto(LocalDate date, LocalTime startTime, LocalTime endTime) {
        this.date = date;
        this.startTime = startTime;
        this.endTime = endTime;
    }

    public LocalDate getDate() {
        return date;
    }

    public void setDate(LocalDate date) {
        this.date = date;
    }

    public LocalTime getStartTime() {
        return startTime;
    }

    public void setStartTime(LocalTime startTime) {
        this.startTime = startTime;
    }

    public LocalTime getEndTime() {
        return endTime;
    }

    public void setEndTime(LocalTime endTime) {
        this.endTime = endTime;
    }
}

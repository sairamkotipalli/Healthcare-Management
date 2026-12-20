package com.edutech.healthcare_appointment_management_system;

import static org.junit.jupiter.api.Assertions.*;

import java.time.LocalDateTime;

import org.junit.jupiter.api.Test;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;

import com.edutech.healthcare_appointment_management_system.entity.WorkingHours;

/** The rules for a working day, without a server or a database. 2030-01-07 is a Monday. */
class WorkingHoursTest {

    private static WorkingHours hours(String days, String start, String end) throws Exception {
        return new ObjectMapper().registerModule(new JavaTimeModule()).readValue(
                "{\"days\":[" + days + "],\"start\":\"" + start + "\",\"end\":\"" + end + "\"}", WorkingHours.class);
    }

    private static boolean covers(WorkingHours hours, String time) {
        return hours.covers(LocalDateTime.parse(time));
    }

    @Test
    void theWholeVisitMustFitIntoTheWorkingDay() throws Exception {
        WorkingHours hours = hours("\"MONDAY\"", "09:00", "17:00");
        assertFalse(covers(hours, "2030-01-07T08:30"));
        assertTrue(covers(hours, "2030-01-07T09:00"));
        assertTrue(covers(hours, "2030-01-07T16:30"), "the last visit ends exactly at closing time");
        assertFalse(covers(hours, "2030-01-07T17:00"));
        assertFalse(covers(hours, "2030-01-08T10:00"), "Tuesday is a day off");
    }

    @Test
    void aLateVisitDoesNotWrapPastMidnight() throws Exception {
        assertFalse(covers(hours("\"MONDAY\"", "20:00", "23:30"), "2030-01-07T23:30"));
    }

    @Test
    void daysAreSortedAndNotRepeated() throws Exception {
        assertEquals("Mon, Fri, 9:00 AM to 1:30 PM", hours("\"FRIDAY\",\"MONDAY\",\"FRIDAY\"", "09:00", "13:30").describe());
    }

    @Test
    void hoursNobodyCouldBookAreRefused() throws Exception {
        for (WorkingHours wrong : new WorkingHours[] {
                null, hours("", "09:00", "17:00"), hours("\"MONDAY\"", "17:00", "09:00"),
                hours("\"MONDAY\"", "09:00", "09:00"), hours("\"MONDAY\"", "09:15", "17:00") }) {
            assertThrows(IllegalArgumentException.class, () -> WorkingHours.checked(wrong));
        }
    }
}

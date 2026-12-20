package com.edutech.healthcare_appointment_management_system;

import static org.junit.jupiter.api.Assertions.*;

import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import com.fasterxml.jackson.databind.JsonNode;

/** The way of a visit: booked, started on its day, completed by its medical record. Or cancelled, or missed. */
class VisitTest extends ApiTest {

    private static final Map<String, String> MEDICINE = Map.of("medicationName", "Sumatriptan", "dosage", "50 mg",
            "frequency", "When needed", "route", "By mouth", "purpose", "Migraine");

    private Person patient, doctor;
    private long visit;

    @BeforeEach
    void bookAVisit() throws Exception {
        patient = patient();
        doctor = doctor();
        visit = book(patient, doctor, monday(10, 0)).body.get("id").asLong();
    }

    private JsonNode seenByDoctor() throws Exception {
        for (JsonNode a : get("/api/doctor/appointments", doctor).body) if (a.get("id").asLong() == visit) return a;
        throw new AssertionError("visit not in the list");
    }

    private String status() throws Exception {
        return seenByDoctor().get("status").asText();
    }

    @Test
    void savingTheRecordCompletesTheVisit() throws Exception {
        letItStart(visit);
        assertEquals("SCHEDULED", status());
        assertFalse(seenByDoctor().get("hasRecord").asBoolean());
        assertEquals(200, writeRecord(doctor, visit, Map.of("diagnosis", "Migraine", "prescription", List.of(MEDICINE))).status);
        assertEquals("COMPLETED", status());
        assertTrue(seenByDoctor().get("hasRecord").asBoolean());
    }

    @Test
    void aVisitCannotBeCompletedWithoutARecord() throws Exception {
        letItStart(visit);
        assertEquals(409, setStatus(doctor, visit, "COMPLETED").status);
        assertEquals("SCHEDULED", status());
    }

    @Test
    void theRecordNeedsADiagnosisAndADecisionAboutMedicines() throws Exception {
        letItStart(visit);
        assertEquals(400, writeRecord(doctor, visit, Map.of("diagnosis", " ", "noMedicinesNeeded", true)).status);
        assertEquals(400, writeRecord(doctor, visit, Map.of("diagnosis", "Migraine")).status);
        assertEquals("SCHEDULED", status(), "a refused record changes nothing");
    }

    @Test
    void aVisitOnALaterDayCannotBeCompletedOrMissed() throws Exception {
        assertEquals(409, writeRecord(doctor, visit, RECORD).status);
        assertEquals(409, setStatus(doctor, visit, "NO_SHOW").status);
        assertEquals("SCHEDULED", status());
    }

    @Test
    void aMissedVisitIsClosed() throws Exception {
        letItStart(visit);
        assertEquals(200, setStatus(doctor, visit, "NO_SHOW").status);
        assertEquals("NO_SHOW", status());
        assertEquals(409, writeRecord(doctor, visit, RECORD).status);
        assertEquals(409, move(reception(), visit, monday(12, 0)).status);
        assertEquals(409, setStatus(doctor, visit, "CANCELLED").status);
    }

    @Test
    void anUnknownStatusIsRefused() throws Exception {
        assertEquals(400, setStatus(doctor, visit, "BANANA").status);
    }
}

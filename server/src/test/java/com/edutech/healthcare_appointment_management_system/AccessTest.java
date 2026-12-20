package com.edutech.healthcare_appointment_management_system;

import static org.junit.jupiter.api.Assertions.*;

import java.util.Map;

import org.junit.jupiter.api.Test;

/** Who may see and do what. 401 means not signed in, 403 means signed in with the wrong role. */
class AccessTest extends ApiTest {

    @Test
    void everythingNeedsAValidSignIn() throws Exception {
        assertEquals(401, get("/api/patient/appointments", null).status);
        assertEquals(401, get("/api/patient/appointments", new Person(null, "not-a-token")).status);
        Person patient = patient();
        // Change the signature in the middle: the very last character can carry unused bits
        int middle = patient.token.length() - 10;
        char other = patient.token.charAt(middle) == 'A' ? 'B' : 'A';
        String forged = patient.token.substring(0, middle) + other + patient.token.substring(middle + 1);
        assertEquals(200, get("/api/patient/appointments", patient).status);
        assertEquals(401, get("/api/patient/appointments", new Person(null, forged)).status);
    }

    @Test
    void aWrongPasswordIsRefused() throws Exception {
        assertEquals(401, send("POST", "/api/user/login", null, Map.of("username", "admin", "password", "wrong")).status);
    }

    @Test
    void eachRoleOnlyReachesItsOwnPart() throws Exception {
        String patientPage = "/api/patient/appointments", doctorPage = "/api/doctor/appointments",
                receptionPage = "/api/receptionist/appointments", adminPage = "/api/admin/payments";
        onlyOpens(patient(), patientPage, doctorPage, receptionPage, adminPage, "/api/payments");
        onlyOpens(doctor(), doctorPage, patientPage, receptionPage, adminPage, "/api/payments");
        onlyOpens(reception(), receptionPage, patientPage, doctorPage, adminPage);
        onlyOpens(new Person(null, signIn("admin", "only-for-tests")), adminPage, patientPage, doctorPage, receptionPage);
    }

    private void onlyOpens(Person who, String own, String... others) throws Exception {
        assertEquals(200, get(own, who).status, own);
        for (String other : others) assertEquals(403, get(other, who).status, other);
    }

    @Test
    void aRecordIsOnlyForItsPatientAndTheirDoctor() throws Exception {
        Person patient = patient(), doctor = doctor();
        long visit = book(patient, doctor, monday(10, 0)).body.get("id").asLong();
        String write = "/api/doctor/appointments/" + visit + "/medicalrecord";
        assertEquals(400, send("POST", write, doctor(), Map.of("diagnosis", "Wrong doctor")).status);
        Answer written = send("POST", write, doctor, Map.of("diagnosis", "Migraine"));
        assertEquals(200, written.status);

        String record = "/api/medical-records/" + written.body.get("id").asLong();
        assertEquals("Migraine", get(record, patient).body.get("diagnosis").asText());
        assertEquals(200, get(record, doctor).status);
        assertEquals(403, get(record, patient()).status, "another patient");
        assertEquals(403, get(record, doctor()).status, "a doctor who never saw this patient");
    }

    @Test
    void aDoctorCannotChangeAnotherDoctorsVisit() throws Exception {
        long visit = book(patient(), doctor(), monday(10, 0)).body.get("id").asLong();
        assertEquals(400, setStatus(doctor(), visit, "COMPLETED").status);
    }

    @Test
    void passwordsNeverLeaveTheServer() throws Exception {
        Person patient = patient(), doctor = doctor();
        String answers = book(patient, doctor, monday(10, 0)).body + " " + get("/api/patient/doctors", patient).body
                + " " + get("/api/patient/profile", patient).body;
        assertFalse(answers.contains("password"), answers);
    }
}

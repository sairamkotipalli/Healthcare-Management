package com.edutech.healthcare_appointment_management_system;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.request;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.TemporalAdjusters;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

import com.edutech.healthcare_appointment_management_system.entity.Appointment;
import com.edutech.healthcare_appointment_management_system.entity.Doctor;
import com.edutech.healthcare_appointment_management_system.repository.AppointmentRepository;
import com.edutech.healthcare_appointment_management_system.repository.DoctorRepository;
import com.edutech.healthcare_appointment_management_system.repository.PatientRepository;

/**
 * Shared steps for the tests. They use the API as the website does: register, sign in, send the token.
 * Every test makes its own people, so the order of the tests does not matter.
 */
@SpringBootTest
@AutoConfigureMockMvc
abstract class ApiTest {

    static final double FEE = 800;

    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;
    @Autowired DoctorRepository doctors;
    @Autowired PatientRepository patients;
    @Autowired AppointmentRepository appointments;

    /** Someone who is signed in. id is the patient or doctor number; reception has none. */
    static class Person {
        final Long id;
        final String token;

        Person(Long id, String token) {
            this.id = id;
            this.token = token;
        }
    }

    static class Answer {
        final int status;
        final JsonNode body;

        Answer(int status, JsonNode body) {
            this.status = status;
            this.body = body;
        }
    }

    Person patient() throws Exception {
        String username = register("patient", Map.of());
        return new Person(patients.findByUserUsername(username).orElseThrow().getId(), signIn(username, "password"));
    }

    /** Works Monday to Friday, 9:00 to 17:00. */
    Person doctor() throws Exception {
        String username = register("doctor", Map.of("specialty", "Cardiology", "workingHours", Map.of(
                "days", List.of("MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY"), "start", "09:00", "end", "17:00")));
        Doctor doctor = doctors.findByUserUsername(username).orElseThrow();
        doctor.setConsultationFee(FEE);
        doctors.save(doctor);
        return new Person(doctor.getId(), signIn(username, "password"));
    }

    Person reception() throws Exception {
        return new Person(null, signIn(register("receptionist", Map.of()), "password"));
    }

    private String register(String role, Map<String, Object> extra) throws Exception {
        String username = role + "-" + UUID.randomUUID();
        Map<String, Object> form = new java.util.HashMap<>(extra);
        form.putAll(Map.of("username", username, "password", "password", "email", username + "@example.com", "name", username));
        Answer answer = send("POST", "/api/" + role + "/register", null, form);
        if (answer.status != 200) throw new IllegalStateException("Registration failed: " + answer.body);
        return username;
    }

    String signIn(String username, String password) throws Exception {
        return send("POST", "/api/user/login", null, Map.of("username", username, "password", password)).body.get("token").asText();
    }

    Answer send(String method, String path, Person who, Object body) throws Exception {
        MockHttpServletRequestBuilder request = request(HttpMethod.valueOf(method), path);
        if (who != null) request.header("Authorization", "Bearer " + who.token);
        if (body != null) request.contentType(MediaType.APPLICATION_JSON).content(json.writeValueAsString(body));
        MockHttpServletResponse response = mvc.perform(request).andReturn().getResponse();
        String text = response.getContentAsString();
        return new Answer(response.getStatus(), text.isEmpty() ? null : json.readTree(text));
    }

    Answer get(String path, Person who) throws Exception {
        return send("GET", path, who, null);
    }

    Answer book(Person patient, Person doctor, LocalDateTime time) throws Exception {
        return send("POST", "/api/patient/appointment?doctorId=" + doctor.id, patient, Map.of("appointmentTime", time.toString()));
    }

    Answer move(Person reception, long visit, LocalDateTime time) throws Exception {
        return send("PUT", "/api/receptionist/appointment-reschedule/" + visit, reception, Map.of("appointmentTime", time.toString()));
    }

    Answer setStatus(Person doctor, long visit, String status) throws Exception {
        return send("PUT", "/api/doctor/appointments/" + visit + "/status?status=" + status, doctor, null);
    }

    /** Booking only accepts future times, so this moves a booked visit to a minute ago. */
    void letItStart(long visit) {
        Appointment appointment = appointments.findById(visit).orElseThrow();
        appointment.setAppointmentTime(LocalDateTime.now().minusMinutes(1));
        appointments.save(appointment);
    }

    Answer writeRecord(Person doctor, long visit, Map<String, Object> record) throws Exception {
        return send("POST", "/api/doctor/appointments/" + visit + "/medicalrecord", doctor, record);
    }

    /** The smallest record that completes a visit. */
    static final Map<String, Object> RECORD = Map.of("diagnosis", "Migraine", "noMedicinesNeeded", true);

    /** A working day that is always in the future. */
    static LocalDateTime monday(int hour, int minute) {
        return LocalDate.now().with(TemporalAdjusters.next(DayOfWeek.MONDAY)).atTime(hour, minute);
    }
}

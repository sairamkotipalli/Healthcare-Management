package com.edutech.healthcare_appointment_management_system;

import static org.junit.jupiter.api.Assertions.*;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

import org.junit.jupiter.api.Test;

/** When a visit can be booked, moved and cancelled. */
class BookingTest extends ApiTest {

    @Test
    void bookingKeepsTheDoctorsFeeAndShowsInBothLists() throws Exception {
        Person patient = patient(), doctor = doctor();
        Answer booked = book(patient, doctor, monday(10, 0));
        assertEquals(200, booked.status);
        assertEquals(FEE, booked.body.get("fee").asDouble());
        assertEquals(1, get("/api/patient/appointments", patient).body.size());
        assertEquals(1, get("/api/doctor/appointments", doctor).body.size());
    }

    @Test
    void aTakenTimeIsRefused() throws Exception {
        Person doctor = doctor();
        assertEquals(200, book(patient(), doctor, monday(10, 0)).status);
        Answer second = book(patient(), doctor, monday(10, 0));
        assertEquals(409, second.status);
        assertEquals("Doctor is already booked at this time", second.body.get("message").asText());
        assertEquals(200, book(patient(), doctor, monday(10, 30)).status, "the next half hour is free");
        assertEquals(200, book(patient(), doctor(), monday(10, 0)).status, "another doctor is free");
    }

    /** Everyone starts at the same moment, on a day without bookings: the case a simple check misses. */
    @Test
    void ofManyPeopleBookingAtOnceExactlyOneGetsTheTime() throws Exception {
        int people = 8;
        Person doctor = doctor();
        List<Person> patients = new ArrayList<>();
        for (int i = 0; i < people; i++) patients.add(patient());

        ExecutorService pool = Executors.newFixedThreadPool(people);
        try {
            for (int round = 0; round < 10; round++) {
                LocalDateTime time = monday(11, 0).plusWeeks(round);
                CountDownLatch start = new CountDownLatch(1);
                List<Future<Integer>> answers = new ArrayList<>();
                for (Person patient : patients) {
                    answers.add(pool.submit(() -> {
                        start.await();
                        return book(patient, doctor, time).status;
                    }));
                }
                start.countDown();

                int booked = 0;
                for (Future<Integer> answer : answers) {
                    int status = answer.get();
                    if (status == 200) booked++;
                    else assertEquals(409, status, "the others get a clear refusal, not a server error");
                }
                assertEquals(1, booked);
            }
        } finally {
            pool.shutdownNow();
        }
        assertEquals(10, get("/api/doctor/appointments", doctor).body.size());
    }

    @Test
    void onlyFutureTimesInsideWorkingHoursCanBeBooked() throws Exception {
        Person patient = patient(), doctor = doctor();
        assertEquals(409, book(patient, doctor, monday(8, 30)).status, "before work");
        assertEquals(409, book(patient, doctor, monday(17, 0)).status, "after work");
        assertEquals(409, book(patient, doctor, monday(10, 0).plusDays(5)).status, "Saturday");
        assertEquals(409, book(patient, doctor, monday(10, 15)).status, "not on the half hour");
        assertEquals(409, book(patient, doctor, monday(10, 0).minusWeeks(2)).status, "in the past");
        assertEquals(0, get("/api/patient/appointments", patient).body.size());
    }

    @Test
    void aBusyDoctorCannotBeBooked() throws Exception {
        Person patient = patient(), doctor = doctor();
        assertEquals(200, send("POST", "/api/doctor/availability", doctor, Map.of("availability", "UNAVAILABLE")).status);
        assertEquals(409, book(patient, doctor, monday(10, 0)).status);
        assertEquals(200, send("POST", "/api/doctor/availability", doctor, Map.of("availability", "AVAILABLE")).status);
        assertEquals(200, book(patient, doctor, monday(10, 0)).status);
    }

    @Test
    void cancellingFreesTheTime() throws Exception {
        Person patient = patient(), doctor = doctor();
        long visit = book(patient, doctor, monday(10, 0)).body.get("id").asLong();
        assertEquals(404, send("PUT", "/api/patient/appointments/" + visit + "/cancel", patient(), null).status, "someone else's visit");
        assertEquals(200, send("PUT", "/api/patient/appointments/" + visit + "/cancel", patient, null).status);
        assertEquals(200, book(patient(), doctor, monday(10, 0)).status);
    }

    @Test
    void movingFreesTheOldTime() throws Exception {
        Person doctor = doctor(), reception = reception();
        long visit = book(patient(), doctor, monday(10, 0)).body.get("id").asLong();
        assertEquals(200, move(reception, visit, monday(14, 0)).status);
        assertEquals(409, book(patient(), doctor, monday(14, 0)).status);
        assertEquals(200, book(patient(), doctor, monday(10, 0)).status);
    }

    @Test
    void aMoveToATakenTimeChangesNothing() throws Exception {
        Person doctor = doctor(), patient = patient();
        long visit = book(patient, doctor, monday(10, 0)).body.get("id").asLong();
        book(patient(), doctor, monday(11, 0));
        assertEquals(409, move(reception(), visit, monday(11, 0)).status);
        assertEquals(monday(10, 0), LocalDateTime.parse(
                get("/api/patient/appointments", patient).body.get(0).get("appointmentTime").asText().replace(' ', 'T')));
        assertEquals(409, book(patient(), doctor, monday(10, 0)).status, "the old time is still taken");
    }

    @Test
    void aPatientCannotBeWithTwoDoctorsAtOnce() throws Exception {
        Person patient = patient();
        long first = book(patient, doctor(), monday(10, 0)).body.get("id").asLong();
        Person other = doctor();
        assertEquals(409, book(patient, other, monday(10, 0)).status);
        assertEquals(200, book(patient, other, monday(10, 30)).status);
        assertEquals(409, move(reception(), first, monday(10, 30)).status);
    }

    @Test
    void onePatientBookingTwoDoctorsAtOnceGetsOnlyOne() throws Exception {
        Person patient = patient();
        List<Person> doctors = List.of(doctor(), doctor());
        ExecutorService pool = Executors.newFixedThreadPool(2);
        try {
            for (int round = 0; round < 10; round++) {
                LocalDateTime time = monday(11, 0).plusWeeks(round);
                CountDownLatch start = new CountDownLatch(1);
                List<Future<Integer>> answers = new ArrayList<>();
                for (Person doctor : doctors) {
                    answers.add(pool.submit(() -> {
                        start.await();
                        return book(patient, doctor, time).status;
                    }));
                }
                start.countDown();
                assertEquals(200 + 409, answers.get(0).get() + answers.get(1).get());
            }
        } finally {
            pool.shutdown();
        }
    }
}

package com.edutech.healthcare_appointment_management_system;

import static org.junit.jupiter.api.Assertions.*;

import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.stream.Collectors;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

import com.edutech.healthcare_appointment_management_system.entity.Doctor;
import com.edutech.healthcare_appointment_management_system.entity.Payment;
import com.edutech.healthcare_appointment_management_system.repository.PaymentRepository;

/** A completed visit is billed once. */
class InvoiceTest extends ApiTest {

    @Autowired PaymentRepository payments;

    private Person doctor;
    private long visit;

    @BeforeEach
    void bookAVisit() throws Exception {
        doctor = doctor();
        visit = book(patient(), doctor, monday(10, 0)).body.get("id").asLong();
    }

    private List<Payment> invoices() {
        return payments.findAll().stream().filter(p -> p.getAppointment().getId() == visit).collect(Collectors.toList());
    }

    @Test
    void completingCreatesOneUnpaidInvoice() throws Exception {
        assertEquals(0, invoices().size(), "booking alone is not billed");
        assertEquals(200, setStatus(doctor, visit, "COMPLETED").status);
        assertEquals(200, setStatus(doctor, visit, "COMPLETED").status, "a second click is harmless");
        assertEquals(1, invoices().size());
        assertEquals("PENDING", invoices().get(0).getStatus());
        assertEquals(FEE, invoices().get(0).getAmount());
        assertNull(invoices().get(0).getPaymentDate());
    }

    /** The in-memory database passes this even without the lock on the visit; only MySQL shows the difference. */
    @Test
    void completingManyTimesAtOnceStillCreatesOneInvoice() throws Exception {
        ExecutorService pool = Executors.newFixedThreadPool(6);
        try {
            CountDownLatch start = new CountDownLatch(1);
            List<Future<Integer>> answers = new ArrayList<>();
            for (int i = 0; i < 6; i++) {
                answers.add(pool.submit(() -> {
                    start.await();
                    return setStatus(doctor, visit, "COMPLETED").status;
                }));
            }
            start.countDown();
            for (Future<Integer> answer : answers) assertEquals(200, answer.get());
        } finally {
            pool.shutdownNow();
        }
        assertEquals(1, invoices().size());
    }

    @Test
    void theFeeFromBookingIsChargedEvenIfThePriceChangesLater() throws Exception {
        Doctor changed = doctors.findById(doctor.id).orElseThrow();
        changed.setConsultationFee(FEE * 2);
        doctors.save(changed);
        setStatus(doctor, visit, "COMPLETED");
        assertEquals(FEE, invoices().get(0).getAmount());
    }

    @Test
    void aCompletedVisitCannotBeReopenedOrMoved() throws Exception {
        setStatus(doctor, visit, "COMPLETED");
        assertEquals(409, setStatus(doctor, visit, "CANCELLED").status);
        assertEquals(409, move(reception(), visit, monday(12, 0)).status);
    }

    @Test
    void aCancelledVisitIsNotBilled() throws Exception {
        assertEquals(200, setStatus(doctor, visit, "CANCELLED").status);
        assertEquals(409, setStatus(doctor, visit, "COMPLETED").status);
        assertEquals(0, invoices().size());
    }

    @Test
    void payingTwiceKeepsTheFirstDate() throws Exception {
        setStatus(doctor, visit, "COMPLETED");
        Person reception = reception();
        long invoice = invoices().get(0).getId();
        assertEquals(200, send("POST", "/api/payments/" + invoice + "/pay", reception, null).status);
        var firstDate = invoices().get(0).getPaymentDate();
        assertNotNull(firstDate);
        assertEquals(200, send("POST", "/api/payments/" + invoice + "/pay", reception, null).status);
        assertEquals("PAID", invoices().get(0).getStatus());
        assertEquals(firstDate, invoices().get(0).getPaymentDate());
    }
}

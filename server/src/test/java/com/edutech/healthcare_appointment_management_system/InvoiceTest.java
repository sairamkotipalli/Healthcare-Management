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
        letItStart(visit);
    }

    private List<Payment> invoices() {
        return payments.findAll().stream().filter(p -> p.getAppointment().getId() == visit).collect(Collectors.toList());
    }

    @Test
    void completingCreatesOneUnpaidInvoice() throws Exception {
        assertEquals(0, invoices().size(), "booking alone is not billed");
        assertEquals(200, writeRecord(doctor, visit, RECORD).status);
        assertEquals(409, writeRecord(doctor, visit, RECORD).status, "one record per visit");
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
                    return writeRecord(doctor, visit, RECORD).status;
                }));
            }
            start.countDown();
            int saved = 0;
            for (Future<Integer> answer : answers) if (answer.get() == 200) saved++;
            assertEquals(1, saved);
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
        writeRecord(doctor, visit, RECORD);
        assertEquals(FEE, invoices().get(0).getAmount());
    }

    @Test
    void aCompletedVisitCannotBeReopenedOrMoved() throws Exception {
        writeRecord(doctor, visit, RECORD);
        assertEquals(409, setStatus(doctor, visit, "CANCELLED").status);
        assertEquals(409, move(reception(), visit, monday(12, 0)).status);
    }

    @Test
    void aCancelledVisitIsNotBilled() throws Exception {
        assertEquals(200, setStatus(doctor, visit, "CANCELLED").status);
        assertEquals(409, writeRecord(doctor, visit, RECORD).status);
        assertEquals(0, invoices().size());
    }

    @Test
    void payingTwiceKeepsTheFirstDate() throws Exception {
        writeRecord(doctor, visit, RECORD);
        Person reception = reception();
        long invoice = invoices().get(0).getId();
        assertEquals(200, send("POST", "/api/payments/" + invoice + "/pay", reception, null).status);
        var firstDate = invoices().get(0).getPaymentDate();
        assertNotNull(firstDate);
        assertEquals(200, send("POST", "/api/payments/" + invoice + "/pay", reception, null).status);
        assertEquals("PAID", invoices().get(0).getStatus());
        assertEquals(firstDate, invoices().get(0).getPaymentDate());
    }

    @Test
    void onlyACompletedVisitCanBeBilledByTheAdministrator() throws Exception {
        Person admin = new Person(null, signIn("admin", "only-for-tests"));
        String bill = "/api/admin/appointments/" + visit + "/bill";
        assertEquals(409, send("POST", bill, admin, java.util.Map.of("amount", 100)).status);
        writeRecord(doctor, visit, RECORD);
        assertEquals(200, send("POST", bill, admin, java.util.Map.of("amount", 100)).status);
        assertEquals(1, invoices().size());
        assertEquals(FEE + 100, invoices().get(0).getAmount());
    }

    @Test
    void aPatientsPaymentsAreOnlyTheirs() throws Exception {
        writeRecord(doctor, visit, RECORD);
        Long mine = appointments.findById(visit).orElseThrow().getPatient().getId();
        Person reception = reception();
        assertEquals(1, get("/api/payments/patient/" + mine, reception).body.size());
        assertEquals(0, get("/api/payments/patient/" + patient().id, reception).body.size());
    }
}

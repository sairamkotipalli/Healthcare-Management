package com.edutech.healthcare_appointment_management_system.service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.edutech.healthcare_appointment_management_system.dto.AppointmentDto;
import com.edutech.healthcare_appointment_management_system.dto.ChatRequest;
import com.edutech.healthcare_appointment_management_system.dto.ChatResponse;
import com.edutech.healthcare_appointment_management_system.dto.ChatSession;
import com.edutech.healthcare_appointment_management_system.entity.Doctor;
import com.edutech.healthcare_appointment_management_system.repository.DoctorRepository;

import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.stream.Collectors;

/**
 * Help desk answers. Replies are picked by keyword, and booking follows fixed steps:
 * reason, doctor, time. Progress is kept in memory, so it is lost when the server restarts.
 */
@Service
public class ChatService {

    @Autowired private DoctorRepository doctorRepository;
    @Autowired private AppointmentService appointmentService;

    // One conversation per username
    private final Map<String, ChatSession> sessions = new ConcurrentHashMap<>();

    public ChatResponse processMessageWithState(String username, ChatRequest request) {
        String msg = request.getMessage().toLowerCase().trim();
        String role = request.getRole();
        
        ChatSession session = sessions.computeIfAbsent(username, k -> new ChatSession());
        session.setUsername(username);

        // Works at every step, so nobody gets stuck in the questions
        if (msg.contains("cancel") || msg.contains("reset") || msg.contains("start over")) {
            session.setState("IDLE");
            return new ChatResponse("Stopped. How can we help?", "bot");
        }

        switch (session.getState()) {
            case "IDLE":
                if (contains(msg, "book", "appointment", "schedule")) {
                    session.setState("WAITING_FOR_ISSUE");
                    return new ChatResponse("What is the visit for?", "bot");
                }
                if (contains(msg, "record", "history", "previous")) {
                    return new ChatResponse("Your past visits and prescriptions are on the Medical records page.", "bot");
                }
                if (contains(msg, "health tip", "advice")) {
                    return new ChatResponse("Drink enough water, move every day and eat a balanced diet.", "bot");
                }
                break;

            case "WAITING_FOR_ISSUE":
                String issue = request.getMessage();
                session.setIssue(issue);
                String specialty = suggestSpecialty(issue.toLowerCase());
                session.setState("WAITING_FOR_DOCTOR");

                List<Doctor> doctors = doctorRepository.findBySpecialtyContainingIgnoreCase(specialty);
                String heading = "Doctors in " + specialty + ".";
                if (doctors.isEmpty()) {
                    heading = "We have no doctor in " + specialty + " at the moment. These are all our doctors.";
                    doctors = doctorRepository.findAll();
                }

                String docList = doctors.stream()
                        .map(d -> d.getId() + ". Dr. " + d.getName() + " (" + d.getSpecialty() + ")")
                        .collect(Collectors.joining("\n"));

                return new ChatResponse(heading + " Reply with the number of the doctor you want:\n" + docList, "bot");

            case "WAITING_FOR_DOCTOR":
                try {
                    Long docId = Long.parseLong(msg);
                    session.setDoctorId(docId);
                    session.setState("WAITING_FOR_TIME");
                    return new ChatResponse("Enter the date and time, for example 2027-05-20 10:00.", "bot");
                } catch (Exception e) {
                    return new ChatResponse("Please reply with one of the numbers in the list.", "bot");
                }

            case "WAITING_FOR_TIME":
                session.setAppointmentTime(request.getMessage());
                try {
                    AppointmentDto dto = new AppointmentDto();
                    dto.setAppointmentTime(session.getAppointmentTime());
                    dto.setNotes("Issue: " + session.getIssue());
                    
                    if ("RECEPTIONIST".equals(role) || "ADMIN".equals(role)) {
                         session.setState("IDLE");
                         return new ChatResponse("Please book for patients on the Appointments page.", "bot");
                    } else {
                        appointmentService.scheduleByPatient(username, session.getDoctorId(), dto);
                    }
                    
                    session.setState("IDLE");
                    return new ChatResponse("Your appointment is booked for " + dto.getAppointmentTime() + ".", "bot");
                } catch (IllegalStateException e) {
                    return new ChatResponse(e.getMessage() + ". Enter another time, for example 2027-05-20 10:00.", "bot");
                } catch (Exception e) {
                    return new ChatResponse("That time could not be booked. Enter another, for example 2027-05-20 10:00.", "bot");
                }
        }

        return new ChatResponse(getRuleBasedReply(msg, role), "bot");
    }

    private String getRuleBasedReply(String msg, String role) {
         if (contains(msg, "hello", "hi", "hey")) {
             return "Hello. Type 'book appointment' to arrange a visit.";
         }
         return "Sorry, I can only help with a few things. Try 'book appointment', 'health tips' or 'my records'.";
    }

    /** Matches words in the reason to a specialty. Names must equal those on the registration form. */
    private String suggestSpecialty(String issue) {
        if (contains(issue, "heart", "chest", "breath", "cardio")) return "Cardiology";
        if (contains(issue, "skin", "rash", "itch", "acne")) return "Dermatology";
        if (contains(issue, "brain", "headache", "nerve", "memory")) return "Neurology";
        if (contains(issue, "bone", "fracture", "joint", "muscle")) return "Orthopedics";
        if (contains(issue, "eye", "vision", "see")) return "Ophthalmology";
        if (contains(issue, "kid", "child", "pediatric")) return "Pediatrics";
        if (contains(issue, "tooth", "teeth", "dent", "gum")) return "Dentistry";
        if (contains(issue, "stomach", "digest", "belly", "food")) return "Gastroenterology";
        return "General Medicine";
    }

    private boolean contains(String message, String... keywords) {
        for (String keyword : keywords) {
            if (message.contains(keyword)) return true;
        }
        return false;
    }
}

package com.edutech.healthcare_appointment_management_system.exception;

/** Thrown when a requested row does not exist. Answered with 404. */
public class ResourceNotFoundException extends RuntimeException {
    public ResourceNotFoundException(String message) {
        super(message);
    }
}

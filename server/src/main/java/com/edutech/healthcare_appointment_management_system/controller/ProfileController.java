package com.edutech.healthcare_appointment_management_system.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import com.edutech.healthcare_appointment_management_system.dto.ProfileDTO;
import com.edutech.healthcare_appointment_management_system.entity.Doctor;
import com.edutech.healthcare_appointment_management_system.entity.Patient;
import com.edutech.healthcare_appointment_management_system.entity.Receptionist;
import com.edutech.healthcare_appointment_management_system.entity.User;
import com.edutech.healthcare_appointment_management_system.entity.WorkingHours;
import com.edutech.healthcare_appointment_management_system.repository.DoctorRepository;
import com.edutech.healthcare_appointment_management_system.repository.PatientRepository;
import com.edutech.healthcare_appointment_management_system.repository.ReceptionistRepository;
import com.edutech.healthcare_appointment_management_system.repository.UserRepository;
import com.edutech.healthcare_appointment_management_system.service.ProfilePictureService;
import com.edutech.healthcare_appointment_management_system.service.UserService;

import java.io.IOException;
import java.util.Map;

/** Own profile for every role. Shared details sit on the user; the rest is in the table for that role. */
@RestController
@RequestMapping("/api/profiles")
public class ProfileController {

    @Autowired private UserService userService;
    @Autowired private PatientRepository patientRepository;
    @Autowired private DoctorRepository doctorRepository;
    @Autowired private ReceptionistRepository receptionistRepository;
    @Autowired private UserRepository userRepository;
    @Autowired private ProfilePictureService pictureService;

    @GetMapping("/my-profile")
    public ResponseEntity<ProfileDTO> getMyProfile() {
        String username = SecurityContextHolder.getContext().getAuthentication().getName();
        User user = userService.findByUsername(username);
        ProfileDTO dto = new ProfileDTO();
        dto.setEmail(user.getEmail());
        dto.setRole(user.getRole());
        dto.setProfileImageUrl(user.getProfileImageUrl() != null ? 
            ServletUriComponentsBuilder.fromCurrentContextPath().path("/uploads/").path(user.getProfileImageUrl()).toUriString() : null);

        if (user.getRole().equals("PATIENT")) {
            Patient p = patientRepository.findByUserUsername(username).orElseThrow();
            dto.setName(p.getName());
            dto.setPhone(p.getPhone());
            dto.setAge(p.getAge());
            dto.setAddress(p.getAddress());
        } else if (user.getRole().equals("DOCTOR")) {
            Doctor d = doctorRepository.findByUserUsername(username).orElseThrow();
            dto.setName(d.getName());
            dto.setPhone(d.getPhone());
            dto.setSpecialty(d.getSpecialty());
            dto.setWorkingHours(d.getWorkingHours());
            dto.setConsultationFee(d.getConsultationFee());
        } else if (user.getRole().equals("RECEPTIONIST")) {
            Receptionist r = receptionistRepository.findByUserUsername(username).orElseThrow();
            dto.setName(r.getName());
            dto.setPhone(r.getPhone());
        } else {
            dto.setName(user.getUsername());
        }

        return ResponseEntity.ok(dto);
    }

    @PutMapping("/my-profile")
    public ResponseEntity<Map<String, String>> updateMyProfile(@RequestBody ProfileDTO dto) {
        String username = SecurityContextHolder.getContext().getAuthentication().getName();
        User user = userService.findByUsername(username);
        // Before anything is saved, so a refused request changes nothing
        if (dto.getWorkingHours() != null) WorkingHours.checked(dto.getWorkingHours());
        if (dto.getConsultationFee() != null && dto.getConsultationFee() < 0) throw new IllegalArgumentException("The fee cannot be below zero");

        if (dto.getEmail() != null) user.setEmail(dto.getEmail());
        userRepository.save(user);

        if (user.getRole().equals("PATIENT")) {
            Patient p = patientRepository.findByUserUsername(username).orElseThrow();
            if (dto.getName() != null) p.setName(dto.getName());
            if (dto.getPhone() != null) p.setPhone(dto.getPhone());
            if (dto.getAge() != null) p.setAge(dto.getAge());
            if (dto.getAddress() != null) p.setAddress(dto.getAddress());
            patientRepository.save(p);
        } else if (user.getRole().equals("DOCTOR")) {
            Doctor d = doctorRepository.findByUserUsername(username).orElseThrow();
            if (dto.getName() != null) d.setName(dto.getName());
            if (dto.getPhone() != null) d.setPhone(dto.getPhone());
            if (dto.getSpecialty() != null) d.setSpecialty(dto.getSpecialty());
            if (dto.getWorkingHours() != null) d.setWorkingHours(dto.getWorkingHours());
            if (dto.getConsultationFee() != null) d.setConsultationFee(dto.getConsultationFee());
            doctorRepository.save(d);
        } else if (user.getRole().equals("RECEPTIONIST")) {
            Receptionist r = receptionistRepository.findByUserUsername(username).orElseThrow();
            if (dto.getName() != null) r.setName(dto.getName());
            if (dto.getPhone() != null) r.setPhone(dto.getPhone());
            receptionistRepository.save(r);
        }

        return ResponseEntity.ok(Map.of("message", "Profile updated successfully"));
    }

    @PostMapping("/image")
    public ResponseEntity<Map<String, String>> uploadProfileImage(@RequestParam("file") MultipartFile file) throws IOException {
        String username = SecurityContextHolder.getContext().getAuthentication().getName();
        User user = userService.findByUsername(username);
        
        String filename = pictureService.replace(user, file);
        
        String fileDownloadUri = ServletUriComponentsBuilder.fromCurrentContextPath()
                .path("/uploads/")
                .path(filename)
                .toUriString();

        return ResponseEntity.ok(Map.of("message", "Profile image uploaded", "url", fileDownloadUri));
    }
}

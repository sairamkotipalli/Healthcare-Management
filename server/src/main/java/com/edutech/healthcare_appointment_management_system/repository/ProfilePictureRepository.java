package com.edutech.healthcare_appointment_management_system.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.edutech.healthcare_appointment_management_system.entity.ProfilePicture;

/** Database access for profile pictures. */
public interface ProfilePictureRepository extends JpaRepository<ProfilePicture, String> {
}

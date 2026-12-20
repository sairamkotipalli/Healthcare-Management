package com.edutech.healthcare_appointment_management_system.service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import com.edutech.healthcare_appointment_management_system.entity.ProfilePicture;
import com.edutech.healthcare_appointment_management_system.entity.User;
import com.edutech.healthcare_appointment_management_system.repository.ProfilePictureRepository;
import com.edutech.healthcare_appointment_management_system.repository.UserRepository;

import java.io.IOException;
import java.util.Set;
import java.util.UUID;

/** Saves profile pictures. Each upload gets a new random name, so browsers never show an old copy. */
@Service
public class ProfilePictureService {

    private static final Set<String> TYPES = Set.of("jpg", "jpeg", "png", "webp", "gif");

    @Autowired private ProfilePictureRepository pictures;
    @Autowired private UserRepository users;

    /** Replaces the user's picture and returns the new name. */
    @Transactional
    public String replace(User user, MultipartFile file) throws IOException {
        String original = file.getOriginalFilename() == null ? "" : file.getOriginalFilename();
        String type = original.substring(original.lastIndexOf('.') + 1).toLowerCase();
        // Pictures are public, so anything a browser could run (HTML, SVG) must not get in
        if (!TYPES.contains(type)) throw new IllegalArgumentException("Please choose a JPG, PNG, WebP or GIF picture");
        if (file.isEmpty()) throw new IllegalArgumentException("That picture is empty. Please choose another one.");

        String old = user.getProfileImageUrl();
        String name = "profile_" + UUID.randomUUID() + "." + type;
        pictures.save(new ProfilePicture(name, file.getBytes()));
        user.setProfileImageUrl(name);
        users.save(user);
        if (old != null && pictures.existsById(old)) pictures.deleteById(old);
        return name;
    }
}

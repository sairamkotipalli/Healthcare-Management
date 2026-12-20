package com.edutech.healthcare_appointment_management_system.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.MediaTypeFactory;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

import com.edutech.healthcare_appointment_management_system.entity.ProfilePicture;
import com.edutech.healthcare_appointment_management_system.repository.ProfilePictureRepository;

import java.nio.file.Paths;
import java.time.Duration;

/** Sends profile pictures to the browser. Public, because an img tag cannot send the sign-in token. */
@RestController
public class ProfilePictureController {

    @Autowired private ProfilePictureRepository pictures;

    @org.springframework.beans.factory.annotation.Value("${app.upload-dir}")
    private String uploadDir;

    @GetMapping("/uploads/{name:profile_[\\w.-]+}")
    public ResponseEntity<Resource> picture(@PathVariable String name) {
        // The demo photos and pictures from before this table existed are still files
        Resource picture = pictures.findById(name).map(ProfilePicture::getContent).<Resource>map(ByteArrayResource::new)
                .orElseGet(() -> new FileSystemResource(Paths.get(uploadDir, name)));
        if (!picture.exists()) return ResponseEntity.notFound().build();
        return ResponseEntity.ok()
                .contentType(MediaTypeFactory.getMediaType(name).orElse(MediaType.APPLICATION_OCTET_STREAM))
                .cacheControl(CacheControl.maxAge(Duration.ofDays(30)).cachePublic())
                .body(picture);
    }
}

package com.edutech.healthcare_appointment_management_system.entity;

import javax.persistence.*;

/** A profile picture. Kept in the database because hosts such as Vercel delete local files on every restart. */
@Entity
@Table(name = "profile_pictures")
public class ProfilePicture {

    /** Random file name, the same as User.profileImageUrl. */
    @Id
    @Column(length = 64)
    private String name;

    @Lob
    @Column(nullable = false, length = 16777215)   // MEDIUMBLOB
    private byte[] content;

    public ProfilePicture() {}

    public ProfilePicture(String name, byte[] content) {
        this.name = name;
        this.content = content;
    }

    public String getName() {
        return name;
    }

    public byte[] getContent() {
        return content;
    }
}

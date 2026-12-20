package com.edutech.healthcare_appointment_management_system.entity;
 
import javax.persistence.*;

/** A sign-in account of any role. Passwords are stored only as BCrypt hashes. */
@Entity

@Inheritance(strategy = InheritanceType.JOINED)

@DiscriminatorColumn(

    name = "dtype",

    discriminatorType = DiscriminatorType.STRING,

    length=50

)

@Table(name = "users")

public class User {
 
    @Id

    @GeneratedValue(strategy = GenerationType.IDENTITY)

    private Long id;
 
    @Column(nullable = false, unique = true)

    private String username;
 
    @Column(nullable = false)

    private String password;
 
    @Column(nullable = false, unique = true)

    private String email;
 
    @Column(nullable = false)

    private String role; // PATIENT, DOCTOR, RECEPTIONIST, ADMIN
 
    private String profileImageUrl;
 
    public User() {}
 
    public User(Long id, String username, String password, String email, String role, String profileImageUrl) {

        this.id = id;

        this.username = username;

        this.password = password;

        this.email = email;

        this.role = role;

        this.profileImageUrl = profileImageUrl;

    }
 
    public static UserBuilder builder() {

        return new UserBuilder();

    }
 
    public Long getId() {

        return id;

    }
 
    public void setId(Long id) {

        this.id = id;

    }
 
    public String getUsername() {

        return username;

    }
 
    public void setUsername(String username) {

        this.username = username;

    }
 
    public String getPassword() {

        return password;

    }
 
    public void setPassword(String password) {

        this.password = password;

    }
 
    public String getEmail() {

        return email;

    }
 
    public void setEmail(String email) {

        this.email = email;

    }
 
    public String getRole() {

        return role;

    }
 
    public void setRole(String role) {

        this.role = role;

    }
 
    public String getProfileImageUrl() {

        return profileImageUrl;

    }
 
    public void setProfileImageUrl(String profileImageUrl) {

        this.profileImageUrl = profileImageUrl;

    }
 
    public static class UserBuilder {

        private Long id;

        private String username;

        private String password;

        private String email;

        private String role;

        private String profileImageUrl;
 
        public UserBuilder id(Long id) {

            this.id = id;

            return this;

        }
 
        public UserBuilder username(String username) {

            this.username = username;

            return this;

        }
 
        public UserBuilder password(String password) {

            this.password = password;

            return this;

        }
 
        public UserBuilder email(String email) {

            this.email = email;

            return this;

        }
 
        public UserBuilder role(String role) {

            this.role = role;

            return this;

        }
 
        public UserBuilder profileImageUrl(String profileImageUrl) {

            this.profileImageUrl = profileImageUrl;

            return this;

        }
 
        public User build() {

            return new User(id, username, password, email, role, profileImageUrl);

        }

    }

}

package com.edutech.healthcare_appointment_management_system.dto;
 
import com.fasterxml.jackson.annotation.JsonAlias;
import com.fasterxml.jackson.annotation.JsonProperty;
import java.time.LocalDateTime;

/** A notification as the client receives it. */
public class NotificationDto {
    private Long id;
    private String message;
    private LocalDateTime timestamp;
    private Long userId;
 
    @JsonProperty("isRead")
    private boolean isRead;   // without the annotation Jackson would name it "read"
 
    private String type;
 
    public NotificationDto() {}
 
    public NotificationDto(Long id, String message, LocalDateTime timestamp, Long userId, boolean isRead, String type) {
        this.id = id;
        this.message = message;
        this.timestamp = timestamp;
        this.userId = userId;
        this.isRead = isRead;
        this.type = type;
    }
 
    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
 
    public String getMessage() { return message; }
    public void setMessage(String message) { this.message = message; }
 
    public LocalDateTime getTimestamp() { return timestamp; }
    public void setTimestamp(LocalDateTime timestamp) { this.timestamp = timestamp; }
 
    public Long getUserId() { return userId; }
    public void setUserId(Long userId) { this.userId = userId; }
 
    @JsonProperty("isRead")
    public boolean isRead() { return isRead; }
 
    // Accept both "read" and "isRead" if any old data exists
    @JsonProperty("isRead")
    @JsonAlias({"read"})
    public void setRead(boolean read) { this.isRead = read; }
 
    public String getType() { return type; }
    public void setType(String type) { this.type = type; }
}

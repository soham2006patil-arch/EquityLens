package com.equitylens.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;
import java.time.Instant;

@Document("users")
public class User {
    @Id private String id;
    private String fullName;
    @Indexed(unique = true) private String email;
    private String passwordHash;
    private Instant createdAt = Instant.now();
    private String country = "", preferredCurrency = "USD", timezone = "UTC";
    private long sessionVersion;
    public String getCountry() { return country; }
    public String getPreferredCurrency() { return preferredCurrency; }
    public String getTimezone() { return timezone; }
    public long getSessionVersion() { return sessionVersion; }
    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getFullName() { return fullName; }
    public void setFullName(String fullName) { this.fullName = fullName; }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public String getPasswordHash() { return passwordHash; }
    public void setPasswordHash(String passwordHash) { this.passwordHash = passwordHash; }
    public Instant getCreatedAt() { return createdAt; }
}

package com.equitylens.model;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;
import java.time.Instant;
@Document("revoked_tokens")
public class RevokedToken {
    @Id private String token; @Indexed(expireAfter="0s") private Instant expiresAt;
    public RevokedToken() {} public RevokedToken(String token, Instant expiresAt){this.token=token;this.expiresAt=expiresAt;}
    public String getToken(){return token;} public Instant getExpiresAt(){return expiresAt;}
}

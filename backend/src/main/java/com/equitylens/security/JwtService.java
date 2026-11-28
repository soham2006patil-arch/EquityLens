package com.equitylens.security;

import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Date;
import java.util.UUID;

@Service
public class JwtService {
    private final SecretKey key;
    private final long expirationMs;
    public JwtService(@Value("${security.jwt.secret}") String secret, @Value("${security.jwt.expiration-ms:86400000}") long expirationMs) {
        if (secret == null || secret.getBytes(StandardCharsets.UTF_8).length < 32) throw new IllegalStateException("JWT_SECRET must contain at least 32 characters");
        this.key = Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8)); this.expirationMs=expirationMs;
    }
    public String createToken(String userId) {
        return createToken(userId, 0);
    }
    public long sessionVersion(String token) {
        Number value = Jwts.parser().verifyWith(key).build().parseSignedClaims(token).getPayload().get("version", Number.class);
        return value == null ? 0 : value.longValue();
    }
    public String createToken(String userId, long version) {
        Instant now=Instant.now();
        return Jwts.builder().id(UUID.randomUUID().toString()).subject(userId).claim("version", version).issuedAt(Date.from(now)).expiration(Date.from(now.plusMillis(expirationMs))).signWith(key).compact();
    }
    public String subject(String token) { return Jwts.parser().verifyWith(key).build().parseSignedClaims(token).getPayload().getSubject(); }
    public Instant expiration(String token) { return Jwts.parser().verifyWith(key).build().parseSignedClaims(token).getPayload().getExpiration().toInstant(); }
    public boolean valid(String token) { try { subject(token); return true; } catch (Exception e) { return false; } }
    public long getExpirationMs() { return expirationMs; }
}

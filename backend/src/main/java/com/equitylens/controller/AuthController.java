package com.equitylens.controller;

import com.equitylens.model.RevokedToken;
import com.equitylens.model.User;
import com.equitylens.security.JwtService;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import java.time.Duration;
import java.util.Locale;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    static final String AUTH_COOKIE = "EQUITYLENS_AUTH";
    private final MongoTemplate mongo;
    private final PasswordEncoder passwords;
    private final JwtService jwt;
    private final boolean secureCookies;

    public AuthController(MongoTemplate mongo, PasswordEncoder passwords, JwtService jwt,
                          @Value("${security.cookies.secure:false}") boolean secureCookies) {
        this.mongo = mongo;
        this.passwords = passwords;
        this.jwt = jwt;
        this.secureCookies = secureCookies;
    }

    public record Registration(
            @NotBlank @Size(max = 100) String fullName,
            @NotBlank @Email @Size(max = 254) String email,
            @NotBlank @Pattern(regexp = "^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d).{8,72}$", message = "must be 8–72 characters and include lowercase, uppercase, and a number") String password) {}
    public record Login(@NotBlank @Email @Size(max = 254) String email, @NotBlank String password) {}
    public record UserResponse(String userId, String fullName, String email) {}

    @GetMapping("/csrf")
    public java.util.Map<String, String> csrf(CsrfToken csrfToken) {
        // Force token creation and issue both the CSRF cookie and a copy for
        // the frontend's in-memory request header (never the auth token).
        return java.util.Map.of("token", csrfToken.getToken());
    }

    @PostMapping("/register")
    public ResponseEntity<UserResponse> register(@Valid @RequestBody Registration input,
                                                  HttpServletRequest request, HttpServletResponse response) {
        String email = normalizeEmail(input.email());
        if (mongo.exists(Query.query(Criteria.where("email").is(email)), User.class)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "An account with this email already exists");
        }

        User user = new User();
        user.setFullName(input.fullName().trim());
        user.setEmail(email);
        user.setPasswordHash(passwords.encode(input.password()));
        try {
            mongo.insert(user);
        } catch (org.springframework.dao.DuplicateKeyException ex) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "An account with this email already exists");
        }
        addAuthCookie(response, request, jwt.createToken(user.getId(), user.getSessionVersion()));
        return ResponseEntity.status(HttpStatus.CREATED).body(toResponse(user));
    }

    @PostMapping("/login")
    public ResponseEntity<UserResponse> login(@Valid @RequestBody Login input,
                                               HttpServletRequest request, HttpServletResponse response) {
        User user = mongo.findOne(Query.query(Criteria.where("email").is(normalizeEmail(input.email()))), User.class);
        if (user == null || !passwords.matches(input.password(), user.getPasswordHash())) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Email or password is incorrect");
        }
        addAuthCookie(response, request, jwt.createToken(user.getId(), user.getSessionVersion()));
        return ResponseEntity.ok(toResponse(user));
    }

    @GetMapping({"/me", "/current-user"})
    public UserResponse currentUser(@AuthenticationPrincipal String userId) {
        User user = mongo.findById(userId, User.class);
        if (user == null) throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Please sign in again");
        return toResponse(user);
    }

    @PostMapping("/logout")
    public ResponseEntity<Void> logout(@AuthenticationPrincipal String userId,
                                       HttpServletRequest request, HttpServletResponse response) {
        String token = cookieValue(request, AUTH_COOKIE);
        clearAuthCookie(response, request);
        if (token != null) {
            try {
                if (userId.equals(jwt.subject(token))) mongo.save(new RevokedToken(token, jwt.expiration(token)));
            } catch (io.jsonwebtoken.JwtException | IllegalArgumentException ignored) {
                // The browser cookie is still cleared even if its token is no longer valid.
            }
        }
        return ResponseEntity.noContent().build();
    }

    private void addAuthCookie(HttpServletResponse response, HttpServletRequest request, String token) {
        ResponseCookie cookie = ResponseCookie.from(AUTH_COOKIE, token)
                .httpOnly(true).secure(isSecure(request)).sameSite("Lax").path("/api")
                .maxAge(Duration.ofMillis(jwt.getExpirationMs())).build();
        response.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());
    }

    private void clearAuthCookie(HttpServletResponse response, HttpServletRequest request) {
        ResponseCookie cookie = ResponseCookie.from(AUTH_COOKIE, "")
                .httpOnly(true).secure(isSecure(request)).sameSite("Lax").path("/api")
                .maxAge(Duration.ZERO).build();
        response.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());
    }

    private boolean isSecure(HttpServletRequest request) {
        return secureCookies || request.isSecure() || "https".equalsIgnoreCase(request.getHeader("X-Forwarded-Proto"));
    }

    private String cookieValue(HttpServletRequest request, String name) {
        Cookie[] cookies = request.getCookies();
        if (cookies == null) return null;
        for (Cookie cookie : cookies) if (name.equals(cookie.getName())) return cookie.getValue();
        return null;
    }

    private String normalizeEmail(String email) { return email.trim().toLowerCase(Locale.ROOT); }
    private UserResponse toResponse(User user) { return new UserResponse(user.getId(), user.getFullName(), user.getEmail()); }
}

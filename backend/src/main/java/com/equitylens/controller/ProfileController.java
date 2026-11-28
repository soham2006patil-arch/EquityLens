package com.equitylens.controller;

import com.equitylens.model.User;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.*;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import java.time.Instant;
import java.time.ZoneId;
import java.util.*;

@RestController
@RequestMapping("/api/auth/profile")
public class ProfileController {
    private final MongoTemplate mongo;
    private final PasswordEncoder passwords;
    public ProfileController(MongoTemplate mongo, PasswordEncoder passwords) {
        this.mongo = mongo;
        this.passwords = passwords;
    }
    public record Profile(String userId, String fullName, String email, Instant createdAt,
                          String country, String preferredCurrency, String timezone) {}
    public record Edit(@NotBlank @Size(max=100) String fullName,
                       @NotBlank @Size(max=100) String country,
                       @NotBlank String preferredCurrency, @NotBlank String timezone) {}
    public record PasswordChange(@NotBlank String currentPassword,
        @NotBlank @Pattern(regexp="^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d).{8,72}$") String newPassword,
        @NotBlank String confirmPassword) {}
    private User user(String id) {
        User user = mongo.findById(id, User.class);
        if (user == null) throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Please sign in again");
        return user;
    }
    private Profile response(User user) {
        return new Profile(user.getId(), user.getFullName(), user.getEmail(), user.getCreatedAt(),
            user.getCountry(), user.getPreferredCurrency(), user.getTimezone());
    }
    @GetMapping public Profile get(@AuthenticationPrincipal String id) { return response(user(id)); }
    @PutMapping public Profile update(@AuthenticationPrincipal String id, @Valid @RequestBody Edit input) {
        user(id);
        try {
            Currency.getInstance(input.preferredCurrency());
            ZoneId.of(input.timezone());
        } catch (IllegalArgumentException | java.time.DateTimeException exception) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Select a valid currency and timezone");
        }
        boolean countryValid = Arrays.stream(Locale.getISOCountries()).anyMatch(code ->
            new Locale("", code).getDisplayCountry(Locale.ENGLISH).equals(input.country()));
        if (!countryValid) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Select a valid country");
        mongo.updateFirst(Query.query(Criteria.where("_id").is(id)), new Update()
            .set("fullName", input.fullName().trim()).set("country", input.country())
            .set("preferredCurrency", input.preferredCurrency()).set("timezone", input.timezone()), User.class);
        return response(user(id));
    }
    @PostMapping("/password")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void password(@AuthenticationPrincipal String id, @Valid @RequestBody PasswordChange input) {
        User user = user(id);
        if (!passwords.matches(input.currentPassword(), user.getPasswordHash()))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Current password is incorrect");
        if (!input.newPassword().equals(input.confirmPassword()) ||
            input.newPassword().getBytes(java.nio.charset.StandardCharsets.UTF_8).length > 72 ||
            passwords.matches(input.newPassword(), user.getPasswordHash()))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Choose a different password and confirm it correctly");
        var result = mongo.updateFirst(Query.query(Criteria.where("_id").is(id).and("passwordHash").is(user.getPasswordHash())),
            new Update().set("passwordHash", passwords.encode(input.newPassword())).inc("sessionVersion", 1), User.class);
        if (result.getModifiedCount() != 1)
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Your password changed elsewhere. Sign in again");
    }
    @GetMapping("/options")
    public Map<String, List<String>> options() {
        return Map.of("countries", Arrays.stream(Locale.getISOCountries()).map(code ->
            new Locale("", code).getDisplayCountry(Locale.ENGLISH)).sorted().toList(),
            "currencies", Currency.getAvailableCurrencies().stream().map(Currency::getCurrencyCode).sorted().toList(),
            "timezones", ZoneId.getAvailableZoneIds().stream().sorted().toList());
    }
}

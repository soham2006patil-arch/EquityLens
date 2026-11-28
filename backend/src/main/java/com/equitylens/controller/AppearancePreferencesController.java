package com.equitylens.controller;

import com.equitylens.model.UserPreferences;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.Locale;

@RestController
@RequestMapping("/api/preferences/appearance")
public class AppearancePreferencesController {
    private final MongoTemplate mongo;

    public AppearancePreferencesController(MongoTemplate mongo) {
        this.mongo = mongo;
    }

    public record AppearanceUpdate(
            @NotBlank @Pattern(regexp = "(?i)dark|black|light|system") String themeMode,
            @NotBlank @Pattern(regexp = "(?i)emerald|blue|purple|orange|cyan") String accentColor) {}

    public record AppearanceResponse(String themeMode, String accentColor, Instant updatedAt) {}

    @GetMapping
    public AppearanceResponse get(@AuthenticationPrincipal String userId) {
        return response(getOrCreate(userId));
    }

    @PutMapping
    public AppearanceResponse update(@AuthenticationPrincipal String userId,
                                     @Valid @RequestBody AppearanceUpdate input) {
        UserPreferences preferences = getOrCreate(userId);
        preferences.setThemeMode(input.themeMode().toLowerCase(Locale.ROOT));
        preferences.setAccentColor(input.accentColor().toLowerCase(Locale.ROOT));
        preferences.setUpdatedAt(Instant.now());
        return response(mongo.save(preferences));
    }

    private UserPreferences getOrCreate(String userId) {
        if (userId == null || userId.isBlank()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Authentication required");
        }
        Query query = Query.query(Criteria.where("userId").is(userId));
        UserPreferences preferences = mongo.findOne(query, UserPreferences.class);
        if (preferences != null) return preferences;

        preferences = new UserPreferences();
        preferences.setUserId(userId);
        preferences.setUpdatedAt(Instant.now());
        return mongo.save(preferences);
    }

    private AppearanceResponse response(UserPreferences preferences) {
        return new AppearanceResponse(preferences.getThemeMode(), preferences.getAccentColor(), preferences.getUpdatedAt());
    }
}

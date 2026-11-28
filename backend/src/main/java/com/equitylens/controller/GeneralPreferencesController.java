package com.equitylens.controller;

import com.equitylens.model.UserPreferences;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.List;
import java.util.Locale;

@Validated
@RestController
@RequestMapping("/api/preferences/settings")
public class GeneralPreferencesController {
    private final MongoTemplate mongo;

    public GeneralPreferencesController(MongoTemplate mongo) {
        this.mongo = mongo;
    }

    public record NotificationPreferences(boolean inAppEnabled, boolean priceAlertNotifications,
                                          boolean alertBadges, boolean notificationTimestamps) {}

    public record SettingsUpdate(
            @NotBlank @Pattern(regexp = "(?i)dashboard|explorer|watchlist|compare") String defaultLandingPage,
            @NotBlank @Pattern(regexp = "(?i)global|united states|india|united kingdom|canada|germany|china") String preferredMarket,
            @NotBlank @Pattern(regexp = "(?i)USD|INR|EUR|GBP|CAD|CNY") String preferredCurrency,
            @NotBlank @Pattern(regexp = "(?i)Asia/Kolkata|UTC|America/New_York|Europe/London|Europe/Berlin|Asia/Shanghai") String timezone,
            @NotBlank @Pattern(regexp = "(?i)candlestick|line") String defaultChartType,
            @NotBlank @Pattern(regexp = "(?i)1M|3M|6M|1Y|ALL") String defaultTimeRange,
            boolean showVolume,
            boolean showGridlines,
            @NotNull @Size(min = 1, max = 4) List<@Pattern(regexp = "(?i)sma|ema|rsi|macd") String> defaultIndicators,
            @NotNull NotificationPreferences notificationPreferences) {}

    public record SettingsResponse(String defaultLandingPage, String preferredMarket, String preferredCurrency,
                                   String timezone, String defaultChartType, String defaultTimeRange,
                                   boolean showVolume, boolean showGridlines, List<String> defaultIndicators,
                                   NotificationPreferences notificationPreferences, Instant updatedAt) {}

    @GetMapping
    public SettingsResponse get(@AuthenticationPrincipal String userId) {
        return response(getOrCreate(userId));
    }

    @PutMapping
    public SettingsResponse update(@AuthenticationPrincipal String userId, @Valid @RequestBody SettingsUpdate input) {
        UserPreferences preferences = getOrCreate(userId);
        preferences.setDefaultLandingPage(input.defaultLandingPage().toLowerCase(Locale.ROOT));
        preferences.setPreferredMarket(input.preferredMarket().toLowerCase(Locale.ROOT));
        preferences.setPreferredCurrency(input.preferredCurrency().toUpperCase(Locale.ROOT));
        preferences.setTimezone(input.timezone());
        preferences.setDefaultChartType(input.defaultChartType().toLowerCase(Locale.ROOT));
        preferences.setDefaultTimeRange(input.defaultTimeRange().toUpperCase(Locale.ROOT));
        preferences.setShowVolume(input.showVolume());
        preferences.setShowGridlines(input.showGridlines());
        preferences.setDefaultIndicators(input.defaultIndicators().stream().map(v -> v.toLowerCase(Locale.ROOT)).distinct().toList());
        UserPreferences.NotificationPreferences notifications = new UserPreferences.NotificationPreferences();
        notifications.setInAppEnabled(input.notificationPreferences().inAppEnabled());
        notifications.setPriceAlertNotifications(input.notificationPreferences().priceAlertNotifications());
        notifications.setAlertBadges(input.notificationPreferences().alertBadges());
        notifications.setNotificationTimestamps(input.notificationPreferences().notificationTimestamps());
        preferences.setNotificationPreferences(notifications);
        preferences.setUpdatedAt(Instant.now());
        return response(mongo.save(preferences));
    }

    private UserPreferences getOrCreate(String userId) {
        if (userId == null || userId.isBlank()) throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Authentication required");
        Query query = Query.query(Criteria.where("userId").is(userId));
        UserPreferences preferences = mongo.findOne(query, UserPreferences.class);
        if (preferences != null) return preferences;
        preferences = new UserPreferences();
        preferences.setUserId(userId);
        return mongo.save(preferences);
    }

    private SettingsResponse response(UserPreferences p) {
        UserPreferences.NotificationPreferences n = p.getNotificationPreferences();
        if (n == null) n = new UserPreferences.NotificationPreferences();
        return new SettingsResponse(p.getDefaultLandingPage(), p.getPreferredMarket(), p.getPreferredCurrency(),
                p.getTimezone(), p.getDefaultChartType(), p.getDefaultTimeRange(), p.isShowVolume(), p.isShowGridlines(),
                p.getDefaultIndicators() == null ? List.of("sma", "ema", "rsi", "macd") : p.getDefaultIndicators(),
                new NotificationPreferences(n.isInAppEnabled(), n.isPriceAlertNotifications(), n.isAlertBadges(), n.isNotificationTimestamps()),
                p.getUpdatedAt());
    }
}

package com.equitylens;

import com.equitylens.controller.GeneralPreferencesController;
import com.equitylens.model.UserPreferences;
import org.junit.jupiter.api.Test;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

class GeneralPreferencesControllerTests {
    @Test
    void returnsSensibleDefaultsForNewUser() {
        MongoTemplate mongo = mock(MongoTemplate.class);
        when(mongo.findOne(any(Query.class), eq(UserPreferences.class))).thenReturn(null);
        when(mongo.save(any(UserPreferences.class))).thenAnswer(call -> call.getArgument(0));
        var response = new GeneralPreferencesController(mongo).get("user-a");
        assertEquals("dashboard", response.defaultLandingPage());
        assertEquals("global", response.preferredMarket());
        assertEquals("USD", response.preferredCurrency());
        assertEquals(List.of("sma", "ema", "rsi", "macd"), response.defaultIndicators());
        assertNotNull(response.notificationPreferences());
    }

    @Test
    void updatesSettingsWithoutChangingAppearanceOrOwnership() {
        MongoTemplate mongo = mock(MongoTemplate.class);
        UserPreferences existing = new UserPreferences();
        existing.setUserId("user-a");
        existing.setThemeMode("black");
        existing.setAccentColor("cyan");
        when(mongo.findOne(any(Query.class), eq(UserPreferences.class))).thenReturn(existing);
        when(mongo.save(any(UserPreferences.class))).thenAnswer(call -> call.getArgument(0));
        var notification = new GeneralPreferencesController.NotificationPreferences(false, true, false, true);
        var input = new GeneralPreferencesController.SettingsUpdate("explorer", "India", "INR", "Asia/Kolkata",
                "line", "1Y", false, false, List.of("EMA", "RSI"), notification);

        var response = new GeneralPreferencesController(mongo).update("user-a", input);

        assertEquals("explorer", response.defaultLandingPage());
        assertEquals("india", response.preferredMarket());
        assertEquals("INR", response.preferredCurrency());
        assertEquals("line", response.defaultChartType());
        assertEquals("1Y", response.defaultTimeRange());
        assertEquals(List.of("ema", "rsi"), response.defaultIndicators());
        assertFalse(response.showVolume());
        assertFalse(response.showGridlines());
        assertEquals("black", existing.getThemeMode());
        assertEquals("cyan", existing.getAccentColor());
        assertEquals("user-a", existing.getUserId());
    }

    @Test
    void rejectsMissingAuthenticatedIdentity() {
        assertThrows(ResponseStatusException.class, () -> new GeneralPreferencesController(mock(MongoTemplate.class)).get(null));
    }
}

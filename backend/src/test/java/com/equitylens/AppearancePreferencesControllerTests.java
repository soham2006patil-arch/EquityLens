package com.equitylens;

import com.equitylens.controller.AppearancePreferencesController;
import com.equitylens.model.UserPreferences;
import org.junit.jupiter.api.Test;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.web.server.ResponseStatusException;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

class AppearancePreferencesControllerTests {
    @Test
    void createsAndReadsDefaultsForTheAuthenticatedUser() {
        MongoTemplate mongo = mock(MongoTemplate.class);
        when(mongo.findOne(any(Query.class), eq(UserPreferences.class))).thenReturn(null);
        when(mongo.save(any(UserPreferences.class))).thenAnswer(call -> call.getArgument(0));
        AppearancePreferencesController controller = new AppearancePreferencesController(mongo);

        var response = controller.get("user-a");

        assertEquals("dark", response.themeMode());
        assertEquals("blue", response.accentColor());
        assertNotNull(response.updatedAt());
        var saved = org.mockito.ArgumentCaptor.forClass(UserPreferences.class);
        verify(mongo).save(saved.capture());
        assertEquals("user-a", saved.getValue().getUserId());
    }

    @Test
    void updatesOnlyTheAuthenticatedUsersAppearance() {
        MongoTemplate mongo = mock(MongoTemplate.class);
        when(mongo.findOne(any(Query.class), eq(UserPreferences.class))).thenReturn(null);
        when(mongo.save(any(UserPreferences.class))).thenAnswer(call -> call.getArgument(0));
        AppearancePreferencesController controller = new AppearancePreferencesController(mongo);

        var response = controller.update("user-a", new AppearancePreferencesController.AppearanceUpdate("LIGHT", "PURPLE"));

        assertEquals("light", response.themeMode());
        assertEquals("purple", response.accentColor());
        var query = org.mockito.ArgumentCaptor.forClass(Query.class);
        verify(mongo).findOne(query.capture(), eq(UserPreferences.class));
        assertTrue(query.getValue().getQueryObject().toJson().contains("user-a"));
    }

    @Test
    void acceptsTheBlackDarkTheme() {
        MongoTemplate mongo = mock(MongoTemplate.class);
        when(mongo.findOne(any(Query.class), eq(UserPreferences.class))).thenReturn(null);
        when(mongo.save(any(UserPreferences.class))).thenAnswer(call -> call.getArgument(0));
        AppearancePreferencesController controller = new AppearancePreferencesController(mongo);

        var response = controller.update("user-a", new AppearancePreferencesController.AppearanceUpdate("black", "blue"));

        assertEquals("black", response.themeMode());
        assertEquals("blue", response.accentColor());
    }

    @Test
    void rejectsRequestsWithoutAuthenticatedUserIdentity() {
        AppearancePreferencesController controller = new AppearancePreferencesController(mock(MongoTemplate.class));
        assertThrows(ResponseStatusException.class, () -> controller.get(null));
    }
}

package com.equitylens;

import com.equitylens.config.SecurityConfig;
import com.equitylens.controller.AuthController;
import com.equitylens.controller.AppearancePreferencesController;
import com.equitylens.controller.GeneralPreferencesController;
import com.equitylens.controller.WatchlistController;
import com.equitylens.exception.GlobalExceptionHandler;
import com.equitylens.model.RevokedToken;
import com.equitylens.model.User;
import com.equitylens.model.Watchlist;
import com.equitylens.security.JwtAuthenticationFilter;
import com.equitylens.security.JwtService;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(controllers = {com.equitylens.controller.ProfileController.class, AuthController.class, AppearancePreferencesController.class, GeneralPreferencesController.class, WatchlistController.class})
@Import({SecurityConfig.class, JwtAuthenticationFilter.class, JwtService.class, GlobalExceptionHandler.class})
@TestPropertySource(properties = {
        "security.jwt.secret=test-signing-key-that-is-long-enough-for-hmac-sha256",
        "security.cookies.secure=false"
})
class AuthSecurityWebTests {
    @Autowired private MockMvc mvc;
    @Autowired private JwtService jwt;
    @Autowired private PasswordEncoder passwords;
    @MockBean private MongoTemplate mongo;

    @BeforeEach void setup() {
        when(mongo.exists(any(Query.class), eq(RevokedToken.class))).thenReturn(false);
        when(mongo.save(any())).thenAnswer(call -> call.getArgument(0));
    }

    private Cookie csrfCookie() throws Exception {
        MvcResult result = mvc.perform(get("/api/auth/csrf")).andExpect(status().isOk()).andExpect(jsonPath("$.token").isNotEmpty()).andReturn();
        Cookie cookie = result.getResponse().getCookie("XSRF-TOKEN");
        if (cookie == null) throw new AssertionError("CSRF endpoint did not issue XSRF-TOKEN cookie");
        return cookie;
    }

    @Test void registrationSetsHttpOnlyAuthCookieAndReturnsNoTokenOrHash() throws Exception {
        when(mongo.exists(any(Query.class), eq(User.class))).thenReturn(false);
        when(mongo.insert(any(User.class))).thenAnswer(call -> { User user=call.getArgument(0);user.setId("user-1");return user; });
        Cookie csrf = csrfCookie();
        mvc.perform(post("/api/auth/register").cookie(csrf).header("X-XSRF-TOKEN", csrf.getValue())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"fullName\":\"Sample User\",\"email\":\"SAMPLE@example.com\",\"password\":\"Equity123\"}"))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.userId").value("user-1"))
                .andExpect(jsonPath("$.email").value("sample@example.com"))
                .andExpect(jsonPath("$.token").doesNotExist()).andExpect(jsonPath("$.passwordHash").doesNotExist())
                .andExpect(header().string("Set-Cookie", org.hamcrest.Matchers.containsString("EQUITYLENS_AUTH=")))
                .andExpect(header().string("Set-Cookie", org.hamcrest.Matchers.containsString("HttpOnly")));
    }

    @Test void duplicateEmailAndBadCredentialsReturnHelpfulStatuses() throws Exception {
        when(mongo.exists(any(Query.class), eq(User.class))).thenReturn(true);
        Cookie csrf = csrfCookie();
        mvc.perform(post("/api/auth/register").cookie(csrf).header("X-XSRF-TOKEN", csrf.getValue())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"fullName\":\"Sample User\",\"email\":\"sample@example.com\",\"password\":\"Equity123\"}"))
                .andExpect(status().isConflict());

        User user = userFixture();
        when(mongo.findOne(any(Query.class), eq(User.class))).thenReturn(user);
        mvc.perform(post("/api/auth/login").cookie(csrf).header("X-XSRF-TOKEN", csrf.getValue())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"sample@example.com\",\"password\":\"Wrong123\"}"))
                .andExpect(status().isUnauthorized()).andExpect(jsonPath("$.error").value("Email or password is incorrect"));
    }

    @Test void loginRefreshAndLogoutControlProtectedAccess() throws Exception {
        User user=userFixture();
        when(mongo.findOne(any(Query.class),eq(User.class))).thenReturn(user);
        when(mongo.findById("user-1",User.class)).thenReturn(user);
        Cookie csrf=csrfCookie();
        MvcResult login=mvc.perform(post("/api/auth/login").cookie(csrf).header("X-XSRF-TOKEN",csrf.getValue())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"email\":\"sample@example.com\",\"password\":\"Equity123\"}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.token").doesNotExist()).andReturn();
        String setCookie=login.getResponse().getHeader("Set-Cookie");
        String token=setCookie.substring(setCookie.indexOf("EQUITYLENS_AUTH=")+"EQUITYLENS_AUTH=".length(),setCookie.indexOf(';'));
        Cookie authCookie=new Cookie("EQUITYLENS_AUTH",token);

        mvc.perform(get("/api/watchlists")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/auth/me").cookie(authCookie)).andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value("sample@example.com")); // Same cookie restores auth after refresh.

        mvc.perform(post("/api/auth/logout").cookie(authCookie,csrf).header("X-XSRF-TOKEN",csrf.getValue()))
                .andExpect(status().isNoContent()).andExpect(header().string("Set-Cookie",org.hamcrest.Matchers.containsString("Max-Age=0")));
        when(mongo.exists(any(Query.class),eq(RevokedToken.class))).thenReturn(true);
        mvc.perform(get("/api/auth/me").cookie(authCookie)).andExpect(status().isUnauthorized());
    }

    @Test void appearancePreferencesRequireAuthenticationAndAreScopedToCookieIdentity() throws Exception {
        mvc.perform(get("/api/preferences/appearance")).andExpect(status().isUnauthorized());

        Cookie authCookie = new Cookie("EQUITYLENS_AUTH", jwt.createToken("user-a"));
        when(mongo.findOne(any(Query.class), eq(com.equitylens.model.UserPreferences.class))).thenReturn(null);
        when(mongo.save(any(com.equitylens.model.UserPreferences.class))).thenAnswer(call -> call.getArgument(0));
        Cookie csrf = csrfCookie();

        mvc.perform(put("/api/preferences/appearance").cookie(authCookie, csrf)
                        .header("X-XSRF-TOKEN", csrf.getValue()).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"themeMode\":\"light\",\"accentColor\":\"purple\"}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.themeMode").value("light"))
                .andExpect(jsonPath("$.accentColor").value("purple"))
                .andExpect(jsonPath("$.updatedAt").isNotEmpty());

        var query = org.mockito.ArgumentCaptor.forClass(Query.class);
        verify(mongo).findOne(query.capture(), eq(com.equitylens.model.UserPreferences.class));
        org.junit.jupiter.api.Assertions.assertTrue(query.getValue().getQueryObject().toJson().contains("user-a"));
    }

    @Test void generalSettingsRequireAuthenticationAndAcceptValidatedPreferences() throws Exception {
        mvc.perform(get("/api/preferences/settings")).andExpect(status().isUnauthorized());
        Cookie authCookie = new Cookie("EQUITYLENS_AUTH", jwt.createToken("user-b"));
        when(mongo.findOne(any(Query.class), eq(com.equitylens.model.UserPreferences.class))).thenReturn(null);
        Cookie csrf = csrfCookie();
        mvc.perform(put("/api/preferences/settings").cookie(authCookie, csrf)
                        .header("X-XSRF-TOKEN", csrf.getValue()).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"defaultLandingPage\":\"watchlist\",\"preferredMarket\":\"india\",\"preferredCurrency\":\"INR\",\"timezone\":\"Asia/Kolkata\",\"defaultChartType\":\"line\",\"defaultTimeRange\":\"1Y\",\"showVolume\":false,\"showGridlines\":true,\"defaultIndicators\":[\"sma\",\"macd\"],\"notificationPreferences\":{\"inAppEnabled\":true,\"priceAlertNotifications\":false,\"alertBadges\":true,\"notificationTimestamps\":false}}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.defaultLandingPage").value("watchlist"))
                .andExpect(jsonPath("$.preferredMarket").value("india"))
                .andExpect(jsonPath("$.notificationPreferences.priceAlertNotifications").value(false));
        var query = org.mockito.ArgumentCaptor.forClass(Query.class);
        verify(mongo).findOne(query.capture(), eq(com.equitylens.model.UserPreferences.class));
        org.junit.jupiter.api.Assertions.assertTrue(query.getValue().getQueryObject().toJson().contains("user-b"));
    }


    @Test void profileUsesVerifiedIdentityAndRejectsIncorrectPassword() throws Exception {
        User user = userFixture();
        when(mongo.findById("user-1", User.class)).thenReturn(user);
        Cookie auth = new Cookie("EQUITYLENS_AUTH", jwt.createToken("user-1"));
        mvc.perform(get("/api/auth/profile")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/auth/profile").param("userId", "someone-else").cookie(auth))
            .andExpect(status().isOk()).andExpect(jsonPath("$.userId").value("user-1"))
            .andExpect(jsonPath("$.passwordHash").doesNotExist());
        Cookie csrf = csrfCookie();
        mvc.perform(post("/api/auth/profile/password").cookie(auth, csrf)
            .header("X-XSRF-TOKEN", csrf.getValue()).contentType(MediaType.APPLICATION_JSON)
            .content("{\"currentPassword\":\"Wrong123\",\"newPassword\":\"NewEquity123\",\"confirmPassword\":\"NewEquity123\"}"))
            .andExpect(status().isBadRequest());
        verify(mongo, never()).updateFirst(any(Query.class), any(org.springframework.data.mongodb.core.query.Update.class), eq(User.class));
    }

    private User userFixture() {
        User user=new User();user.setId("user-1");user.setFullName("Sample User");user.setEmail("sample@example.com");user.setPasswordHash(passwords.encode("Equity123"));return user;
    }
}

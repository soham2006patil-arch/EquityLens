package com.equitylens;

import com.equitylens.controller.AuthController;
import com.equitylens.controller.WatchlistController;
import com.equitylens.model.User;
import com.equitylens.model.UserPreferences;
import com.equitylens.model.Watchlist;
import com.equitylens.security.JwtService;
import com.equitylens.security.JwtAuthenticationFilter;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.web.server.ResponseStatusException;
import java.util.List;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

class EquityLensApplicationTests {
    private MongoTemplate mongo;
    private BCryptPasswordEncoder passwords;
    private JwtService jwt;
    private AuthController auth;
    private WatchlistController watchlists;

    @BeforeEach void setup() {
        mongo=mock(MongoTemplate.class); passwords=new BCryptPasswordEncoder();
        jwt=new JwtService("test-signing-key-that-is-long-enough-for-hmac-sha256",86400000);
        auth=new AuthController(mongo,passwords,jwt,false); watchlists=new WatchlistController(mongo);
    }

    @Test void registrationNormalizesEmailHashesPasswordAndCreatesPreferences() {
        when(mongo.exists(any(Query.class),eq(User.class))).thenReturn(false);
        when(mongo.insert(any(User.class))).thenAnswer(call->{User u=call.getArgument(0);u.setId("u-1");return u;});
        when(mongo.save(any(UserPreferences.class))).thenAnswer(call->call.getArgument(0));
        MockHttpServletRequest request=new MockHttpServletRequest();MockHttpServletResponse response=new MockHttpServletResponse();
        var result=auth.register(new AuthController.Registration("Test User"," TEST@EXAMPLE.COM ","Password123"),request,response);
        assertEquals(201,result.getStatusCode().value());assertEquals("u-1",result.getBody().userId()); assertEquals("test@example.com",result.getBody().email());
        assertTrue(response.getHeader("Set-Cookie").contains("HttpOnly"));assertTrue(response.getHeader("Set-Cookie").contains("SameSite=Lax"));assertFalse(response.getHeader("Set-Cookie").contains("Secure"));
        var captured=org.mockito.ArgumentCaptor.forClass(User.class);verify(mongo).insert(captured.capture());
        assertTrue(passwords.matches("Password123",captured.getValue().getPasswordHash()));
        assertNotEquals("Password123",captured.getValue().getPasswordHash());
        assertFalse(result.getBody().toString().contains(captured.getValue().getPasswordHash()));
    }

    @Test void registrationRejectsDuplicateEmail() {
        when(mongo.exists(any(Query.class),eq(User.class))).thenReturn(true);
        ResponseStatusException error=assertThrows(ResponseStatusException.class,()->auth.register(new AuthController.Registration("Test","test@example.com","Password123"),new MockHttpServletRequest(),new MockHttpServletResponse()));
        assertEquals(409,error.getStatusCode().value());verify(mongo,never()).insert(any(User.class));
    }

    @Test void loginReturnsJwtForMatchingPasswordAndRejectsInvalidPassword() {
        User user=new User();user.setId("u-1");user.setFullName("Test User");user.setEmail("test@example.com");user.setPasswordHash(passwords.encode("Password123"));
        when(mongo.findOne(any(Query.class),eq(User.class))).thenReturn(user);
        var response=auth.login(new AuthController.Login("test@example.com","Password123"),new MockHttpServletRequest(),new MockHttpServletResponse());
        assertEquals("u-1",response.getBody().userId());
        assertEquals(401,assertThrows(ResponseStatusException.class,()->auth.login(new AuthController.Login("test@example.com","wrongpass"),new MockHttpServletRequest(),new MockHttpServletResponse())).getStatusCode().value());
    }

    @Test void cookieAuthSurvivesRefreshAndLogoutRevokesIt() throws Exception {
        String token=jwt.createToken("u-1");JwtAuthenticationFilter filter=new JwtAuthenticationFilter(jwt,mongo);
        MockHttpServletRequest first=new MockHttpServletRequest();first.setCookies(new jakarta.servlet.http.Cookie("EQUITYLENS_AUTH",token));
        filter.doFilter(first,new MockHttpServletResponse(),new MockFilterChain());
        assertEquals("u-1",org.springframework.security.core.context.SecurityContextHolder.getContext().getAuthentication().getPrincipal());

        when(mongo.save(any(com.equitylens.model.RevokedToken.class))).thenAnswer(call->call.getArgument(0));
        MockHttpServletRequest logoutRequest=new MockHttpServletRequest();logoutRequest.setCookies(new jakarta.servlet.http.Cookie("EQUITYLENS_AUTH",token));
        MockHttpServletResponse logoutResponse=new MockHttpServletResponse();auth.logout("u-1",logoutRequest,logoutResponse);
        assertTrue(logoutResponse.getHeader("Set-Cookie").contains("Max-Age=0"));

        org.springframework.security.core.context.SecurityContextHolder.clearContext();
        when(mongo.exists(any(Query.class),eq(com.equitylens.model.RevokedToken.class))).thenReturn(true);
        MockHttpServletRequest afterLogout=new MockHttpServletRequest();afterLogout.setCookies(new jakarta.servlet.http.Cookie("EQUITYLENS_AUTH",token));
        filter.doFilter(afterLogout,new MockHttpServletResponse(),new MockFilterChain());
        assertNull(org.springframework.security.core.context.SecurityContextHolder.getContext().getAuthentication());
        org.springframework.security.core.context.SecurityContextHolder.clearContext();
    }

    @Test void watchlistSaveAndReadAreScopedToAuthenticatedUser() {
        when(mongo.findOne(any(Query.class),eq(Watchlist.class))).thenReturn(null);
        when(mongo.save(any(Watchlist.class))).thenAnswer(call->call.getArgument(0));
        var items=List.of(new WatchlistController.StockInput("ibm","IBM Corp","NYSE","United States","USD"));
        Watchlist saved=watchlists.save("user-a","default",items);
        assertEquals("user-a",saved.getUserId());assertEquals("IBM",saved.getItems().get(0).getSymbol());
        var queryCaptor=org.mockito.ArgumentCaptor.forClass(Query.class);
        watchlists.all("user-a");verify(mongo).find(queryCaptor.capture(),eq(Watchlist.class));
        assertTrue(queryCaptor.getValue().getQueryObject().toJson().contains("user-a"));
        assertFalse(queryCaptor.getValue().getQueryObject().toJson().contains("user-b"));
    }
}

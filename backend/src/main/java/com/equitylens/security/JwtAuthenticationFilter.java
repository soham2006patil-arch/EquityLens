package com.equitylens.security;

import com.equitylens.model.RevokedToken;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.List;
import io.jsonwebtoken.JwtException;
import org.springframework.dao.DataAccessException;
import com.mongodb.MongoException;

@Component
public class JwtAuthenticationFilter extends OncePerRequestFilter {
    private final JwtService jwt; private final MongoTemplate mongo;
    public JwtAuthenticationFilter(JwtService jwt, MongoTemplate mongo){this.jwt=jwt;this.mongo=mongo;}
    @Override protected void doFilterInternal(HttpServletRequest req,HttpServletResponse res,FilterChain chain) throws ServletException,IOException {
        String token = null;
        jakarta.servlet.http.Cookie[] cookies = req.getCookies();
        if (cookies != null) for (jakarta.servlet.http.Cookie cookie : cookies) {
            if ("EQUITYLENS_AUTH".equals(cookie.getName())) { token = cookie.getValue(); break; }
        }
        if(token != null && !token.isBlank()) {
            try {
                String userId=jwt.subject(token);
                boolean outdated = mongo.exists(org.springframework.data.mongodb.core.query.Query.query(
                    org.springframework.data.mongodb.core.query.Criteria.where("_id").is(userId)
                        .and("sessionVersion").gt(jwt.sessionVersion(token))), com.equitylens.model.User.class);
                if(!outdated && !mongo.exists(org.springframework.data.mongodb.core.query.Query.query(org.springframework.data.mongodb.core.query.Criteria.where("_id").is(token)), RevokedToken.class)) {
                    SecurityContextHolder.getContext().setAuthentication(new UsernamePasswordAuthenticationToken(userId,null,List.of()));
                }
            } catch (JwtException | IllegalArgumentException ignored) { SecurityContextHolder.clearContext(); }
            catch (DataAccessException | MongoException ex) {
                res.setStatus(HttpServletResponse.SC_SERVICE_UNAVAILABLE);
                res.setContentType("application/json");
                res.getWriter().write("{\"error\":\"Database temporarily unavailable\"}");
                return;
            }
        }
        chain.doFilter(req,res);
    }
}

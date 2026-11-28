package com.equitylens.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.data.mongodb.core.MongoTemplate;
import com.mongodb.MongoException;

import java.time.Instant;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class HealthController {

    private final MongoTemplate mongoTemplate;

    public HealthController(MongoTemplate mongoTemplate) {
        this.mongoTemplate = mongoTemplate;
    }

    private final Instant startTime = Instant.now();

    @GetMapping("/health")
    public ResponseEntity<Map<String, Object>> health() {
        String databaseStatus;
        try {
            mongoTemplate.getDb().runCommand(new org.bson.Document("ping", 1));
            databaseStatus = "UP";
        } catch (MongoException | IllegalStateException exception) {
            databaseStatus = "DOWN";
        }
        boolean databaseUp = "UP".equals(databaseStatus);
        return ResponseEntity.status(databaseUp ? org.springframework.http.HttpStatus.OK : org.springframework.http.HttpStatus.SERVICE_UNAVAILABLE).body(Map.of(
                "service", "equitylens-backend",
                "status", databaseUp ? "UP" : "DEGRADED",
                "database", databaseStatus,
                "timestamp", Instant.now().toString(),
                "uptime", java.time.Duration.between(startTime, Instant.now()).toSeconds() + "s",
                "java", System.getProperty("java.version")
        ));
    }
}

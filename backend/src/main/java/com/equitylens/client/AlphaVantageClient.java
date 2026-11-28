package com.equitylens.client;

import com.equitylens.exception.AlphaVantageException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.reactive.function.client.WebClient;

import java.time.Duration;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Component
public class AlphaVantageClient {

    private static final Logger log = LoggerFactory.getLogger(AlphaVantageClient.class);

    private final WebClient webClient;
    private final ObjectMapper objectMapper;

    @Value("${alphavantage.api-key:your_api_key}")
    private String apiKey;

    @Value("${alphavantage.timeout:10000}")
    private int timeout;

    // In-memory request cache to conserve external API quota
    private final Map<String, CachedResponse> cache = new ConcurrentHashMap<>();

    private static class CachedResponse {
        final JsonNode data;
        final long expiresAt;

        CachedResponse(JsonNode data, long ttlMillis) {
            this.data = data;
            this.expiresAt = System.currentTimeMillis() + ttlMillis;
        }

        boolean isExpired() {
            return System.currentTimeMillis() > expiresAt;
        }
    }

    public AlphaVantageClient(WebClient webClient, ObjectMapper objectMapper) {
        this.webClient = webClient;
        this.objectMapper = objectMapper;
    }

    public boolean isApiKeyConfigured() {
        return apiKey != null && !apiKey.isBlank() && !"your_api_key".equalsIgnoreCase(apiKey.trim()) && !"demo".equalsIgnoreCase(apiKey.trim());
    }

    /**
     * Executes external query to Alpha Vantage with error-boundary detection.
     * Detects: "Note", "Information", "Error Message" before passing response data.
     */
    public JsonNode query(String function, Map<String, String> extraParams) {
        String cacheKey = function + ":" + extraParams.toString();
        CachedResponse cached = cache.get(cacheKey);
        if (cached != null && !cached.isExpired()) {
            return cached.data;
        }

        if (!isApiKeyConfigured()) {
            log.info("Alpha Vantage API key not set or using placeholder — mock fixtures will be served for function: {}", function);
            return null;
        }

        try {
            String rawJson = webClient.get()
                    .uri(uriBuilder -> {
                        uriBuilder.queryParam("function", function);
                        uriBuilder.queryParam("apikey", apiKey);
                        extraParams.forEach(uriBuilder::queryParam);
                        return uriBuilder.build();
                    })
                    .retrieve()
                    .bodyToMono(String.class)
                    .timeout(Duration.ofMillis(timeout))
                    .block();

            if (rawJson == null || rawJson.isBlank()) {
                throw new AlphaVantageException("Empty response received from Alpha Vantage", HttpStatus.BAD_GATEWAY);
            }

            JsonNode root = objectMapper.readTree(rawJson);

            // API Error detection
            if (root.has("Error Message")) {
                String errMsg = root.get("Error Message").asText();
                log.warn("Alpha Vantage returned Error Message: {}", errMsg);
                throw new AlphaVantageException("Alpha Vantage: " + errMsg, HttpStatus.BAD_REQUEST);
            }

            // Quota / Rate limit detection
            if (root.has("Note")) {
                String note = root.get("Note").asText();
                log.warn("Alpha Vantage rate limit reached: {}", note);
                // Return null so service layer can gracefully serve high-fidelity fallback
                return null;
            }

            if (root.has("Information")) {
                String info = root.get("Information").asText();
                log.warn("Alpha Vantage Information message: {}", info);
                return null;
            }

            // Cache successful response for 5 minutes
            cache.put(cacheKey, new CachedResponse(root, 300_000));
            return root;

        } catch (AlphaVantageException ave) {
            throw ave;
        } catch (Exception e) {
            log.error("Failed to query Alpha Vantage ({}): {}", function, e.getMessage());
            return null;
        }
    }
}

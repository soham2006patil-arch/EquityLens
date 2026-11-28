package com.equitylens.service;

import com.equitylens.client.AlphaVantageClient;
import com.equitylens.client.MockDataFixtures;
import com.equitylens.model.*;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.util.*;

@Service
public class AlphaVantageService {

    private static final Logger log = LoggerFactory.getLogger(AlphaVantageService.class);

    private final AlphaVantageClient client;
    private final ObjectMapper mapper;

    public AlphaVantageService(AlphaVantageClient client, ObjectMapper mapper) {
        this.client = client;
        this.mapper = mapper;
    }

    /**
     * SYMBOL_SEARCH
     */
    public List<StockSearchResult> searchSymbols(String keywords) {
        JsonNode root = client.query("SYMBOL_SEARCH", Map.of("keywords", keywords));
        if (root != null && root.has("bestMatches")) {
            List<StockSearchResult> results = new ArrayList<>();
            for (JsonNode node : root.get("bestMatches")) {
                try {
                    StockSearchResult item = mapper.treeToValue(node, StockSearchResult.class);
                    results.add(item);
                } catch (Exception e) {
                    log.warn("Failed to parse search item: {}", e.getMessage());
                }
            }
            if (!results.isEmpty()) return results;
        }
        return MockDataFixtures.getGlobalSearchResults(keywords);
    }

    /**
     * GLOBAL_QUOTE
     */
    public GlobalQuote getGlobalQuote(String symbol) {
        JsonNode root = client.query("GLOBAL_QUOTE", Map.of("symbol", symbol));
        if (root != null && root.has("Global Quote")) {
            JsonNode quoteNode = root.get("Global Quote");
            if (quoteNode.has("01. symbol")) {
                try {
                    return mapper.treeToValue(quoteNode, GlobalQuote.class);
                } catch (Exception e) {
                    log.warn("Failed to parse global quote: {}", e.getMessage());
                }
            }
        }
        return MockDataFixtures.getGlobalQuote(symbol);
    }

    /**
     * TIME_SERIES_DAILY
     */
    public List<OhlcvPoint> getDailyTimeSeries(String symbol, String outputsize) {
        String size = ("full".equalsIgnoreCase(outputsize)) ? "full" : "compact";
        JsonNode root = client.query("TIME_SERIES_DAILY", Map.of("symbol", symbol, "outputsize", size));
        if (root != null && root.has("Time Series (Daily)")) {
            return parseTimeSeries(root.get("Time Series (Daily)"));
        }
        return MockDataFixtures.generateTimeSeries(symbol, "full".equalsIgnoreCase(outputsize) ? 250 : 100);
    }

    /**
     * TIME_SERIES_WEEKLY
     */
    public List<OhlcvPoint> getWeeklyTimeSeries(String symbol) {
        JsonNode root = client.query("TIME_SERIES_WEEKLY", Map.of("symbol", symbol));
        if (root != null && root.has("Weekly Time Series")) {
            return parseTimeSeries(root.get("Weekly Time Series"));
        }
        return MockDataFixtures.generateTimeSeries(symbol, 150);
    }

    /**
     * TIME_SERIES_MONTHLY
     */
    public List<OhlcvPoint> getMonthlyTimeSeries(String symbol) {
        JsonNode root = client.query("TIME_SERIES_MONTHLY", Map.of("symbol", symbol));
        if (root != null && root.has("Monthly Time Series")) {
            return parseTimeSeries(root.get("Monthly Time Series"));
        }
        return MockDataFixtures.generateTimeSeries(symbol, 120);
    }

    /**
     * OVERVIEW
     */
    public CompanyOverview getOverview(String symbol) {
        JsonNode root = client.query("OVERVIEW", Map.of("symbol", symbol));
        if (root != null && root.has("Symbol")) {
            try {
                return mapper.treeToValue(root, CompanyOverview.class);
            } catch (Exception e) {
                log.warn("Failed to parse overview: {}", e.getMessage());
            }
        }
        return MockDataFixtures.getCompanyOverview(symbol);
    }

    /**
     * INCOME_STATEMENT
     */
    public FinancialReportWrapper getIncomeStatement(String symbol) {
        JsonNode root = client.query("INCOME_STATEMENT", Map.of("symbol", symbol));
        if (root != null && root.has("annualReports")) {
            try {
                return mapper.treeToValue(root, FinancialReportWrapper.class);
            } catch (Exception e) {
                log.warn("Failed to parse income statement: {}", e.getMessage());
            }
        }
        return MockDataFixtures.getIncomeStatement(symbol);
    }

    /**
     * BALANCE_SHEET
     */
    public FinancialReportWrapper getBalanceSheet(String symbol) {
        JsonNode root = client.query("BALANCE_SHEET", Map.of("symbol", symbol));
        if (root != null && root.has("annualReports")) {
            try {
                return mapper.treeToValue(root, FinancialReportWrapper.class);
            } catch (Exception e) {
                log.warn("Failed to parse balance sheet: {}", e.getMessage());
            }
        }
        return MockDataFixtures.getBalanceSheet(symbol);
    }

    /**
     * CASH_FLOW
     */
    public FinancialReportWrapper getCashFlow(String symbol) {
        JsonNode root = client.query("CASH_FLOW", Map.of("symbol", symbol));
        if (root != null && root.has("annualReports")) {
            try {
                return mapper.treeToValue(root, FinancialReportWrapper.class);
            } catch (Exception e) {
                log.warn("Failed to parse cash flow: {}", e.getMessage());
            }
        }
        return MockDataFixtures.getCashFlow(symbol);
    }

    /**
     * EARNINGS
     */
    public Map<String, Object> getEarnings(String symbol) {
        JsonNode root = client.query("EARNINGS", Map.of("symbol", symbol));
        if (root != null && root.has("annualEarnings")) {
            try {
                return mapper.convertValue(root, Map.class);
            } catch (Exception e) {
                log.warn("Failed to parse earnings: {}", e.getMessage());
            }
        }
        return MockDataFixtures.getEarnings(symbol);
    }

    private List<OhlcvPoint> parseTimeSeries(JsonNode timeSeriesNode) {
        List<OhlcvPoint> points = new ArrayList<>();
        Iterator<Map.Entry<String, JsonNode>> fields = timeSeriesNode.fields();

        while (fields.hasNext()) {
            Map.Entry<String, JsonNode> entry = fields.next();
            String date = entry.getKey();
            JsonNode data = entry.getValue();

            double open = data.path("1. open").asDouble();
            double high = data.path("2. high").asDouble();
            double low = data.path("3. low").asDouble();
            double close = data.path("4. close").asDouble();
            long volume = data.path("5. volume").asLong();

            points.add(new OhlcvPoint(date, open, high, low, close, volume));
        }

        // Sort chronologically ascending
        points.sort(Comparator.comparing(OhlcvPoint::getDate));
        return points;
    }
}

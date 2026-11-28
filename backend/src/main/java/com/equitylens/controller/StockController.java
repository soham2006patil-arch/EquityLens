package com.equitylens.controller;

import com.equitylens.model.*;
import com.equitylens.service.AlphaVantageService;
import com.equitylens.service.MarketService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/stocks")
public class StockController {

    private final AlphaVantageService alphaVantageService;
    private final MarketService marketService;

    public StockController(AlphaVantageService alphaVantageService, MarketService marketService) {
        this.alphaVantageService = alphaVantageService;
        this.marketService = marketService;
    }

    @GetMapping("/search")
    public ResponseEntity<List<StockSearchResult>> search(@RequestParam String keywords) {
        return ResponseEntity.ok(alphaVantageService.searchSymbols(keywords));
    }

    @GetMapping("/quote/{symbol}")
    public ResponseEntity<GlobalQuote> getQuote(@PathVariable String symbol) {
        return ResponseEntity.ok(alphaVantageService.getGlobalQuote(symbol));
    }

    @GetMapping("/timeseries/daily/{symbol}")
    public ResponseEntity<List<OhlcvPoint>> getDailyTimeSeries(
            @PathVariable String symbol,
            @RequestParam(required = false, defaultValue = "compact") String outputsize) {
        return ResponseEntity.ok(alphaVantageService.getDailyTimeSeries(symbol, outputsize));
    }

    @GetMapping("/timeseries/weekly/{symbol}")
    public ResponseEntity<List<OhlcvPoint>> getWeeklyTimeSeries(@PathVariable String symbol) {
        return ResponseEntity.ok(alphaVantageService.getWeeklyTimeSeries(symbol));
    }

    @GetMapping("/timeseries/monthly/{symbol}")
    public ResponseEntity<List<OhlcvPoint>> getMonthlyTimeSeries(@PathVariable String symbol) {
        return ResponseEntity.ok(alphaVantageService.getMonthlyTimeSeries(symbol));
    }

    @GetMapping("/overview/{symbol}")
    public ResponseEntity<CompanyOverview> getOverview(@PathVariable String symbol) {
        return ResponseEntity.ok(alphaVantageService.getOverview(symbol));
    }

    @GetMapping("/income/{symbol}")
    public ResponseEntity<FinancialReportWrapper> getIncomeStatement(@PathVariable String symbol) {
        return ResponseEntity.ok(alphaVantageService.getIncomeStatement(symbol));
    }

    @GetMapping("/balance/{symbol}")
    public ResponseEntity<FinancialReportWrapper> getBalanceSheet(@PathVariable String symbol) {
        return ResponseEntity.ok(alphaVantageService.getBalanceSheet(symbol));
    }

    @GetMapping("/cashflow/{symbol}")
    public ResponseEntity<FinancialReportWrapper> getCashFlow(@PathVariable String symbol) {
        return ResponseEntity.ok(alphaVantageService.getCashFlow(symbol));
    }

    @GetMapping("/earnings/{symbol}")
    public ResponseEntity<Map<String, Object>> getEarnings(@PathVariable String symbol) {
        return ResponseEntity.ok(alphaVantageService.getEarnings(symbol));
    }

    @GetMapping("/markets")
    public ResponseEntity<List<Map<String, Object>>> getMarkets() {
        return ResponseEntity.ok(marketService.getMarketSummaries());
    }
}

package com.equitylens.client;

import com.equitylens.model.*;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.*;

/**
 * High-fidelity financial fixtures for the 8 mandatory test symbols:
 * IBM, TSCO.LON, SHOP.TRT, GPV.TRV, MBG.DEX, RELIANCE.BSE, 600104.SHH, 000002.SHZ.
 * Used for zero-database test resilience, offline mode, and API rate-limit defense.
 */
public class MockDataFixtures {

    public static List<StockSearchResult> getGlobalSearchResults(String keywords) {
        String query = keywords.toLowerCase().trim();
        List<StockSearchResult> all = List.of(
            new StockSearchResult("IBM", "International Business Machines Corp", "Equity", "United States", "USD"),
            new StockSearchResult("TSCO.LON", "Tesco PLC", "Equity", "United Kingdom", "GBX"),
            new StockSearchResult("SHOP.TRT", "Shopify Inc", "Equity", "Canada", "CAD"),
            new StockSearchResult("GPV.TRV", "GreenPower Motor Company Inc", "Equity", "Canada", "CAD"),
            new StockSearchResult("MBG.DEX", "Mercedes-Benz Group AG", "Equity", "Germany", "EUR"),
            new StockSearchResult("RELIANCE.BSE", "Reliance Industries Limited", "Equity", "India", "INR"),
            new StockSearchResult("600104.SHH", "SAIC Motor Corporation Limited", "Equity", "China", "CNY"),
            new StockSearchResult("000002.SHZ", "China Vanke Co Ltd", "Equity", "China", "CNY")
        );

        List<StockSearchResult> matched = new ArrayList<>();
        for (StockSearchResult res : all) {
            if (res.getSymbol().toLowerCase().contains(query) || res.getName().toLowerCase().contains(query)) {
                res.setMatchScore("0.9500");
                res.setMarketOpen("09:00");
                res.setMarketClose("16:30");
                res.setTimezone("UTC");
                matched.add(res);
            }
        }
        return matched.isEmpty() ? all : matched;
    }

    public static GlobalQuote getGlobalQuote(String symbol) {
        String sym = symbol.toUpperCase().trim();
        switch (sym) {
            case "IBM":
                return new GlobalQuote("IBM", "214.50", "2.10", "0.9887%", "4120300", LocalDate.now().toString());
            case "TSCO.LON":
                return new GlobalQuote("TSCO.LON", "345.80", "-1.40", "-0.4032%", "12503200", LocalDate.now().toString());
            case "SHOP.TRT":
                return new GlobalQuote("SHOP.TRT", "112.45", "3.25", "2.9762%", "2910400", LocalDate.now().toString());
            case "GPV.TRV":
                return new GlobalQuote("GPV.TRV", "1.85", "-0.05", "-2.6316%", "184000", LocalDate.now().toString());
            case "MBG.DEX":
                return new GlobalQuote("MBG.DEX", "58.20", "0.75", "1.3055%", "3450900", LocalDate.now().toString());
            case "RELIANCE.BSE":
                return new GlobalQuote("RELIANCE.BSE", "2980.50", "25.30", "0.8561%", "7840100", LocalDate.now().toString());
            case "600104.SHH":
                return new GlobalQuote("600104.SHH", "14.30", "0.15", "1.0601%", "15804300", LocalDate.now().toString());
            case "000002.SHZ":
                return new GlobalQuote("000002.SHZ", "8.95", "-0.12", "-1.3230%", "24103000", LocalDate.now().toString());
            default:
                return new GlobalQuote(sym, "100.00", "1.00", "1.0000%", "1000000", LocalDate.now().toString());
        }
    }

    public static CompanyOverview getCompanyOverview(String symbol) {
        String sym = symbol.toUpperCase().trim();
        CompanyOverview ov = new CompanyOverview();
        ov.setSymbol(sym);

        switch (sym) {
            case "IBM":
                ov.setName("International Business Machines Corp");
                ov.setAssetType("Common Stock");
                ov.setDescription("International Business Machines Corporation provides integrated solutions and services worldwide, focusing on hybrid cloud and AI.");
                ov.setExchange("NYSE");
                ov.setCurrency("USD");
                ov.setCountry("USA");
                ov.setSector("Technology");
                ov.setIndustry("Information Technology Services");
                ov.setMarketCapitalization("197500000000");
                ov.setPeRatio("21.85");
                ov.setPegRatio("1.95");
                ov.setBookValue("26.40");
                ov.setEps("9.82");
                ov.setDividendYield("0.0315");
                ov.setProfitMargin("0.1340");
                ov.setOperatingMarginTTM("0.1520");
                ov.setReturnOnEquityTTM("0.3450");
                ov.setRevenueTTM("62100000000");
                ov.setBeta("0.71");
                ov.setWeek52High("220.50");
                ov.setWeek52Low("148.20");
                break;
            case "TSCO.LON":
                ov.setName("Tesco PLC");
                ov.setAssetType("Common Stock");
                ov.setDescription("Tesco PLC operates retail stores and provides retail banking and insurance services across the UK and internationally.");
                ov.setExchange("LSE");
                ov.setCurrency("GBX");
                ov.setCountry("United Kingdom");
                ov.setSector("Consumer Defensive");
                ov.setIndustry("Grocery Stores");
                ov.setMarketCapitalization("24800000000");
                ov.setPeRatio("13.40");
                ov.setPegRatio("1.20");
                ov.setBookValue("180.20");
                ov.setEps("25.80");
                ov.setDividendYield("0.0375");
                ov.setProfitMargin("0.0280");
                ov.setOperatingMarginTTM("0.0410");
                ov.setReturnOnEquityTTM("0.1420");
                ov.setRevenueTTM("68200000000");
                ov.setBeta("0.62");
                ov.setWeek52High("360.00");
                ov.setWeek52Low("270.00");
                break;
            case "SHOP.TRT":
                ov.setName("Shopify Inc");
                ov.setAssetType("Common Stock");
                ov.setDescription("Shopify Inc. provides a commerce platform and services in Canada, the United States, and internationally.");
                ov.setExchange("TSX");
                ov.setCurrency("CAD");
                ov.setCountry("Canada");
                ov.setSector("Technology");
                ov.setIndustry("Software - Application");
                ov.setMarketCapitalization("145000000000");
                ov.setPeRatio("78.50");
                ov.setPegRatio("2.80");
                ov.setBookValue("12.40");
                ov.setEps("1.43");
                ov.setDividendYield("0.0000");
                ov.setProfitMargin("0.1120");
                ov.setOperatingMarginTTM("0.1350");
                ov.setReturnOnEquityTTM("0.1280");
                ov.setRevenueTTM("7100000000");
                ov.setBeta("2.10");
                ov.setWeek52High("120.00");
                ov.setWeek52Low("65.00");
                break;
            case "GPV.TRV":
                ov.setName("GreenPower Motor Company Inc");
                ov.setAssetType("Common Stock");
                ov.setDescription("GreenPower Motor Company Inc. designs, builds, and distributes zero-emission electric-powered vehicles.");
                ov.setExchange("TSXV");
                ov.setCurrency("CAD");
                ov.setCountry("Canada");
                ov.setSector("Consumer Cyclical");
                ov.setIndustry("Auto Manufacturers");
                ov.setMarketCapitalization("48000000");
                ov.setPeRatio("None");
                ov.setPegRatio("None");
                ov.setBookValue("0.95");
                ov.setEps("-0.42");
                ov.setDividendYield("0.0000");
                ov.setProfitMargin("-0.3800");
                ov.setOperatingMarginTTM("-0.3100");
                ov.setReturnOnEquityTTM("-0.4500");
                ov.setRevenueTTM("34000000");
                ov.setBeta("1.85");
                ov.setWeek52High("4.10");
                ov.setWeek52Low("1.50");
                break;
            case "MBG.DEX":
                ov.setName("Mercedes-Benz Group AG");
                ov.setAssetType("Common Stock");
                ov.setDescription("Mercedes-Benz Group AG operates as an automotive company developing premium passenger cars and vans.");
                ov.setExchange("XETRA");
                ov.setCurrency("EUR");
                ov.setCountry("Germany");
                ov.setSector("Consumer Cyclical");
                ov.setIndustry("Auto Manufacturers");
                ov.setMarketCapitalization("61500000000");
                ov.setPeRatio("5.60");
                ov.setPegRatio("0.85");
                ov.setBookValue("82.40");
                ov.setEps("10.39");
                ov.setDividendYield("0.0820");
                ov.setProfitMargin("0.0870");
                ov.setOperatingMarginTTM("0.1120");
                ov.setReturnOnEquityTTM("0.1380");
                ov.setRevenueTTM("153200000000");
                ov.setBeta("1.24");
                ov.setWeek52High("77.50");
                ov.setWeek52Low("53.10");
                break;
            case "RELIANCE.BSE":
                ov.setName("Reliance Industries Limited");
                ov.setAssetType("Common Stock");
                ov.setDescription("Reliance Industries operates across hydrocarbons exploration and production, petroleum refining, petrochemicals, retail, and digital services.");
                ov.setExchange("BSE");
                ov.setCurrency("INR");
                ov.setCountry("India");
                ov.setSector("Energy");
                ov.setIndustry("Oil & Gas Refining & Marketing");
                ov.setMarketCapitalization("20150000000000");
                ov.setPeRatio("28.40");
                ov.setPegRatio("1.65");
                ov.setBookValue("1140.00");
                ov.setEps("104.95");
                ov.setDividendYield("0.0035");
                ov.setProfitMargin("0.0780");
                ov.setOperatingMarginTTM("0.1040");
                ov.setReturnOnEquityTTM("0.0960");
                ov.setRevenueTTM("9500000000000");
                ov.setBeta("0.88");
                ov.setWeek52High("3217.00");
                ov.setWeek52Low("2220.00");
                break;
            case "600104.SHH":
                ov.setName("SAIC Motor Corporation Limited");
                ov.setAssetType("Common Stock");
                ov.setDescription("SAIC Motor Corporation engages in the development, manufacturing, and sale of automobiles and related components in China and globally.");
                ov.setExchange("SSE");
                ov.setCurrency("CNY");
                ov.setCountry("China");
                ov.setSector("Consumer Cyclical");
                ov.setIndustry("Auto Manufacturers");
                ov.setMarketCapitalization("165000000000");
                ov.setPeRatio("10.80");
                ov.setPegRatio("0.90");
                ov.setBookValue("23.50");
                ov.setEps("1.32");
                ov.setDividendYield("0.0450");
                ov.setProfitMargin("0.0210");
                ov.setOperatingMarginTTM("0.0280");
                ov.setReturnOnEquityTTM("0.0570");
                ov.setRevenueTTM("744000000000");
                ov.setBeta("0.95");
                ov.setWeek52High("16.80");
                ov.setWeek52Low("12.90");
                break;
            case "000002.SHZ":
                ov.setName("China Vanke Co Ltd");
                ov.setAssetType("Common Stock");
                ov.setDescription("China Vanke Co., Ltd. develops and manages residential properties, logistics real estate, and commercial urban infrastructure.");
                ov.setExchange("SZSE");
                ov.setCurrency("CNY");
                ov.setCountry("China");
                ov.setSector("Real Estate");
                ov.setIndustry("Real Estate - Development");
                ov.setMarketCapitalization("106000000000");
                ov.setPeRatio("8.20");
                ov.setPegRatio("1.10");
                ov.setBookValue("21.10");
                ov.setEps("1.09");
                ov.setDividendYield("0.0520");
                ov.setProfitMargin("0.0260");
                ov.setOperatingMarginTTM("0.0540");
                ov.setReturnOnEquityTTM("0.0510");
                ov.setRevenueTTM("465000000000");
                ov.setBeta("1.15");
                ov.setWeek52High("15.20");
                ov.setWeek52Low("7.80");
                break;
            default:
                ov.setName(sym + " Inc");
                ov.setAssetType("Common Stock");
                ov.setDescription("Global equity research instrument " + sym);
                ov.setExchange("GLOBAL");
                ov.setCurrency("USD");
                ov.setCountry("Global");
                ov.setSector("Financial Services");
                ov.setIndustry("Diversified");
                ov.setMarketCapitalization("10000000000");
                ov.setPeRatio("15.00");
                ov.setEps("5.00");
                break;
        }
        return ov;
    }

    public static List<OhlcvPoint> generateTimeSeries(String symbol, int count) {
        GlobalQuote q = getGlobalQuote(symbol);
        double basePrice = 100.0;
        try {
            basePrice = Double.parseDouble(q.getPrice());
        } catch (Exception ignored) {}

        List<OhlcvPoint> series = new ArrayList<>();
        LocalDate cur = LocalDate.now();
        Random rng = new Random(symbol.hashCode());

        double price = basePrice * (1.0 - (count * 0.0015));
        DateTimeFormatter fmt = DateTimeFormatter.ofPattern("yyyy-MM-dd");

        for (int i = count; i >= 0; i--) {
            LocalDate d = cur.minusDays(i);
            // Skip weekends
            if (d.getDayOfWeek().getValue() >= 6) continue;

            double changePercent = (rng.nextDouble() - 0.48) * 0.035;
            double open = price;
            double close = Math.round(open * (1.0 + changePercent) * 100.0) / 100.0;
            double high = Math.round(Math.max(open, close) * (1.0 + rng.nextDouble() * 0.015) * 100.0) / 100.0;
            double low = Math.round(Math.min(open, close) * (1.0 - rng.nextDouble() * 0.015) * 100.0) / 100.0;
            long volume = 500000 + (long)(rng.nextDouble() * 4500000);

            series.add(new OhlcvPoint(d.format(fmt), open, high, low, close, volume));
            price = close;
        }

        // Ensure the last point matches the quote price and high/low envelope is mathematically consistent
        if (!series.isEmpty()) {
            OhlcvPoint last = series.get(series.size() - 1);
            last.setClose(basePrice);
            if (last.getHigh() < basePrice) last.setHigh(basePrice);
            if (last.getLow() > basePrice) last.setLow(basePrice);
            if (last.getHigh() < last.getOpen()) last.setHigh(last.getOpen());
            if (last.getLow() > last.getOpen()) last.setLow(last.getOpen());
        }
        return series;
    }

    public static FinancialReportWrapper getIncomeStatement(String symbol) {
        CompanyOverview ov = getCompanyOverview(symbol);
        String currency = ov.getCurrency() != null ? ov.getCurrency() : "USD";
        double baseRev = 50000000000.0;
        try {
            baseRev = Double.parseDouble(ov.getRevenueTTM());
        } catch (Exception ignored) {}

        List<Map<String, Object>> annual = new ArrayList<>();
        int year = LocalDate.now().getYear() - 1;
        for (int i = 0; i < 4; i++) {
            double rev = baseRev * Math.pow(0.92, i);
            double net = rev * 0.12;
            Map<String, Object> r = new LinkedHashMap<>();
            r.put("fiscalDateEnding", (year - i) + "-12-31");
            r.put("reportedCurrency", currency);
            r.put("totalRevenue", String.format("%.0f", rev));
            r.put("grossProfit", String.format("%.0f", rev * 0.45));
            r.put("operatingIncome", String.format("%.0f", rev * 0.18));
            r.put("netIncome", String.format("%.0f", net));
            r.put("ebitda", String.format("%.0f", rev * 0.22));
            annual.add(r);
        }
        return new FinancialReportWrapper(symbol, annual, annual.subList(0, 2));
    }

    public static FinancialReportWrapper getBalanceSheet(String symbol) {
        CompanyOverview ov = getCompanyOverview(symbol);
        String currency = ov.getCurrency() != null ? ov.getCurrency() : "USD";
        double baseAssets = 120000000000.0;

        List<Map<String, Object>> annual = new ArrayList<>();
        int year = LocalDate.now().getYear() - 1;
        for (int i = 0; i < 4; i++) {
            double assets = baseAssets * Math.pow(0.94, i);
            double liab = assets * 0.55;
            double equity = assets - liab;
            Map<String, Object> r = new LinkedHashMap<>();
            r.put("fiscalDateEnding", (year - i) + "-12-31");
            r.put("reportedCurrency", currency);
            r.put("totalAssets", String.format("%.0f", assets));
            r.put("totalCurrentAssets", String.format("%.0f", assets * 0.4));
            r.put("totalLiabilities", String.format("%.0f", liab));
            r.put("totalCurrentLiabilities", String.format("%.0f", liab * 0.35));
            r.put("totalShareholderEquity", String.format("%.0f", equity));
            r.put("commonStockSharesOutstanding", "920000000");
            annual.add(r);
        }
        return new FinancialReportWrapper(symbol, annual, annual.subList(0, 2));
    }

    public static FinancialReportWrapper getCashFlow(String symbol) {
        CompanyOverview ov = getCompanyOverview(symbol);
        String currency = ov.getCurrency() != null ? ov.getCurrency() : "USD";
        double baseOperating = 12000000000.0;

        List<Map<String, Object>> annual = new ArrayList<>();
        int year = LocalDate.now().getYear() - 1;
        for (int i = 0; i < 4; i++) {
            double op = baseOperating * Math.pow(0.93, i);
            double capEx = op * 0.35;
            Map<String, Object> r = new LinkedHashMap<>();
            r.put("fiscalDateEnding", (year - i) + "-12-31");
            r.put("reportedCurrency", currency);
            r.put("operatingCashflow", String.format("%.0f", op));
            r.put("capitalExpenditures", String.format("%.0f", capEx));
            r.put("cashflowFromInvestment", String.format("%.0f", -capEx * 1.1));
            r.put("cashflowFromFinancing", String.format("%.0f", -op * 0.4));
            r.put("dividendPayout", String.format("%.0f", op * 0.3));
            annual.add(r);
        }
        return new FinancialReportWrapper(symbol, annual, annual.subList(0, 2));
    }

    public static Map<String, Object> getEarnings(String symbol) {
        CompanyOverview ov = getCompanyOverview(symbol);
        double eps = 5.0;
        try {
            eps = Double.parseDouble(ov.getEps());
        } catch (Exception ignored) {}

        List<Map<String, Object>> annual = new ArrayList<>();
        int year = LocalDate.now().getYear() - 1;
        for (int i = 0; i < 4; i++) {
            Map<String, Object> r = new LinkedHashMap<>();
            r.put("fiscalDateEnding", (year - i) + "-12-31");
            r.put("reportedEPS", String.format("%.2f", eps * Math.pow(0.94, i)));
            annual.add(r);
        }

        List<Map<String, Object>> quarterly = new ArrayList<>();
        String[] qDates = {"2024-09-30", "2024-06-30", "2024-03-31", "2023-12-31"};
        for (String qd : qDates) {
            Map<String, Object> r = new LinkedHashMap<>();
            r.put("fiscalDateEnding", qd);
            r.put("reportedEPS", String.format("%.2f", eps / 4.0 * (0.95 + Math.random() * 0.1)));
            r.put("estimatedEPS", String.format("%.2f", eps / 4.0));
            r.put("surprise", String.format("%.2f", 0.05));
            r.put("surprisePercentage", "3.25%");
            quarterly.add(r);
        }

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("symbol", symbol);
        result.put("annualEarnings", annual);
        result.put("quarterlyEarnings", quarterly);
        return result;
    }
}

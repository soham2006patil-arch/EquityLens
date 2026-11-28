package com.equitylens.model;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import java.util.List;
import java.util.Map;

@JsonIgnoreProperties(ignoreUnknown = true)
public class FinancialReportWrapper {
    @JsonProperty("symbol")
    private String symbol;

    @JsonProperty("annualReports")
    private List<Map<String, Object>> annualReports;

    @JsonProperty("quarterlyReports")
    private List<Map<String, Object>> quarterlyReports;

    public FinancialReportWrapper() {}

    public FinancialReportWrapper(String symbol, List<Map<String, Object>> annualReports, List<Map<String, Object>> quarterlyReports) {
        this.symbol = symbol;
        this.annualReports = annualReports;
        this.quarterlyReports = quarterlyReports;
    }

    public String getSymbol() { return symbol; }
    public void setSymbol(String symbol) { this.symbol = symbol; }

    public List<Map<String, Object>> getAnnualReports() { return annualReports; }
    public void setAnnualReports(List<Map<String, Object>> annualReports) { this.annualReports = annualReports; }

    public List<Map<String, Object>> getQuarterlyReports() { return quarterlyReports; }
    public void setQuarterlyReports(List<Map<String, Object>> quarterlyReports) { this.quarterlyReports = quarterlyReports; }
}

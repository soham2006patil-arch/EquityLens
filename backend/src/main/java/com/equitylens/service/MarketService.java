package com.equitylens.service;

import com.equitylens.client.MockDataFixtures;
import com.equitylens.model.GlobalQuote;
import org.springframework.stereotype.Service;

import java.util.*;

@Service
public class MarketService {

    public List<Map<String, Object>> getMarketSummaries() {
        List<String> keySymbols = List.of(
            "IBM",          // US - NYSE
            "TSCO.LON",     // UK - LSE
            "SHOP.TRT",     // Canada - TSX
            "MBG.DEX",      // Germany - DAX
            "RELIANCE.BSE", // India - BSE
            "600104.SHH"    // China - SSE
        );

        List<Map<String, Object>> list = new ArrayList<>();
        for (String sym : keySymbols) {
            GlobalQuote q = MockDataFixtures.getGlobalQuote(sym);
            var ov = MockDataFixtures.getCompanyOverview(sym);

            Map<String, Object> map = new LinkedHashMap<>();
            map.put("symbol", sym);
            map.put("name", ov.getName());
            map.put("exchange", ov.getExchange());
            map.put("country", ov.getCountry());
            map.put("currency", ov.getCurrency());
            map.put("price", q.getPrice());
            map.put("change", q.getChange());
            map.put("changePercent", q.getChangePercent());
            map.put("volume", q.getVolume());
            list.add(map);
        }
        return list;
    }
}

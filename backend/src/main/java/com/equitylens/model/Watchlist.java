package com.equitylens.model;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.CompoundIndex;
import org.springframework.data.mongodb.core.mapping.Document;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

@Document("watchlists")
@CompoundIndex(name="owner_name_unique", def="{'userId':1,'name':1}", unique=true)
public class Watchlist {
    @Id private String id;
    private String userId;
    private String name;
    private List<StockItem> items = new ArrayList<>();
    private Instant updatedAt = Instant.now();
    public String getId(){return id;} public void setId(String v){id=v;}
    public String getUserId(){return userId;} public void setUserId(String v){userId=v;}
    public String getName(){return name;} public void setName(String v){name=v;}
    public List<StockItem> getItems(){return items;} public void setItems(List<StockItem> v){items=v;}
    public Instant getUpdatedAt(){return updatedAt;} public void setUpdatedAt(Instant v){updatedAt=v;}
    public static class StockItem {
        private String symbol; private String name; private String exchange; private String country; private String currency;
        public StockItem() {}
        public StockItem(String symbol,String name,String exchange,String country,String currency){this.symbol=symbol;this.name=name;this.exchange=exchange;this.country=country;this.currency=currency;}
        public String getSymbol(){return symbol;} public void setSymbol(String v){symbol=v;}
        public String getName(){return name;} public void setName(String v){name=v;}
        public String getExchange(){return exchange;} public void setExchange(String v){exchange=v;}
        public String getCountry(){return country;} public void setCountry(String v){country=v;}
        public String getCurrency(){return currency;} public void setCurrency(String v){currency=v;}
    }
}

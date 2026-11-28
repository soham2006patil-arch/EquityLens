package com.equitylens.model;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;
import java.time.Instant;
@Document("recently_viewed")
public class RecentlyViewed {
    @Id private String id; @Indexed private String userId; private String symbol; private String name; private String exchange; private Instant viewedAt=Instant.now();
    public String getId(){return id;} public String getUserId(){return userId;} public void setUserId(String v){userId=v;}
    public String getSymbol(){return symbol;} public void setSymbol(String v){symbol=v;} public String getName(){return name;} public void setName(String v){name=v;} public String getExchange(){return exchange;} public void setExchange(String v){exchange=v;} public Instant getViewedAt(){return viewedAt;}
}

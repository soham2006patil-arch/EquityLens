package com.equitylens.model;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;
import java.time.Instant;
@Document("alerts")
public class Alert {
    @Id private String id; @Indexed private String userId; private String symbol; private String condition; private double targetPrice; private Instant createdAt=Instant.now();
    public String getId(){return id;} public String getUserId(){return userId;} public void setUserId(String v){userId=v;}
    public String getSymbol(){return symbol;} public void setSymbol(String v){symbol=v;} public String getCondition(){return condition;} public void setCondition(String v){condition=v;}
    public double getTargetPrice(){return targetPrice;} public void setTargetPrice(double v){targetPrice=v;} public Instant getCreatedAt(){return createdAt;}
}

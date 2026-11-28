package com.equitylens.model;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;
import java.time.Instant;
import java.util.List;
@Document("saved_comparisons")
public class SavedComparison {
    @Id private String id; @Indexed private String userId; private String name; private List<String> symbols; private Instant createdAt=Instant.now();
    public String getId(){return id;} public String getUserId(){return userId;} public void setUserId(String v){userId=v;}
    public String getName(){return name;} public void setName(String v){name=v;} public List<String> getSymbols(){return symbols;} public void setSymbols(List<String> v){symbols=v;} public Instant getCreatedAt(){return createdAt;}
}

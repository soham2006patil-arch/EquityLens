package com.equitylens.controller;

import com.equitylens.model.Watchlist;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import java.time.Instant;
import java.util.List;

@RestController @RequestMapping("/api/watchlists")
public class WatchlistController {
    private final MongoTemplate mongo;
    public WatchlistController(MongoTemplate mongo){this.mongo=mongo;}
    public record StockInput(@NotBlank @Size(max=30) String symbol,@Size(max=200) String name,@Size(max=100) String exchange,@Size(max=100) String country,@Size(max=10) String currency) {}
    public record WatchlistInput(@NotBlank @Size(max=80) String name,@Size(max=200) List<@Valid StockInput> items) {}
    @GetMapping public List<Watchlist> all(@AuthenticationPrincipal String userId){return mongo.find(Query.query(Criteria.where("userId").is(userId)),Watchlist.class);}
    @GetMapping("/{name}") public Watchlist get(@AuthenticationPrincipal String userId,@PathVariable String name){return mongo.findOne(Query.query(Criteria.where("userId").is(userId).and("name").is(name)),Watchlist.class);}
    @PutMapping("/{name}") public Watchlist save(@AuthenticationPrincipal String userId,@PathVariable String name,@Valid @RequestBody List<@Valid StockInput> items){
        if(items==null||items.size()>200)throw new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.BAD_REQUEST,"A watchlist can contain at most 200 items");
        Watchlist w=mongo.findOne(Query.query(Criteria.where("userId").is(userId).and("name").is(name)),Watchlist.class);
        if(w==null){w=new Watchlist();w.setUserId(userId);w.setName(name);}
        w.setItems(items.stream().map(i->new Watchlist.StockItem(i.symbol().trim().toUpperCase(),i.name(),i.exchange(),i.country(),i.currency())).toList());w.setUpdatedAt(Instant.now());return mongo.save(w);
    }
    @DeleteMapping("/{name}") public void delete(@AuthenticationPrincipal String userId,@PathVariable String name){mongo.remove(Query.query(Criteria.where("userId").is(userId).and("name").is(name)),Watchlist.class);}
}

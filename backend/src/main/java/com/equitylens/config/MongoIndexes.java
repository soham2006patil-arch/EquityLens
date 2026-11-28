package com.equitylens.config;
import com.equitylens.model.*;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;
import org.springframework.data.domain.Sort;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.index.Index;
import org.springframework.data.mongodb.core.index.IndexOptions;
import java.util.concurrent.TimeUnit;
@Configuration
@Profile("!test")
public class MongoIndexes {
    @Bean ApplicationRunner createMongoIndexes(MongoTemplate mongo) {
        return args -> {
            mongo.indexOps(User.class).ensureIndex(new Index().on("email", Sort.Direction.ASC).unique().named("email_unique"));
            mongo.indexOps(UserPreferences.class).ensureIndex(new Index().on("userId", Sort.Direction.ASC).unique().named("preferences_user_unique"));
            mongo.indexOps(Watchlist.class).ensureIndex(new Index().on("userId", Sort.Direction.ASC).on("name", Sort.Direction.ASC).unique().named("watchlist_user_name_unique"));
            mongo.indexOps(RevokedToken.class).ensureIndex(new Index().on("expiresAt", Sort.Direction.ASC).expire(0, TimeUnit.SECONDS).named("revoked_expiry_ttl"));
            mongo.indexOps(Alert.class).ensureIndex(new Index().on("userId", Sort.Direction.ASC).named("alert_user"));
            mongo.indexOps(SavedComparison.class).ensureIndex(new Index().on("userId", Sort.Direction.ASC).named("comparison_user"));
            mongo.indexOps(RecentlyViewed.class).ensureIndex(new Index().on("userId", Sort.Direction.ASC).named("recent_user"));
        };
    }
}

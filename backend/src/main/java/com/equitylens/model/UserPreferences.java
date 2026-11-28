package com.equitylens.model;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
@Document("user_preferences")
public class UserPreferences {
    @Id private String id;
    @Indexed(unique=true) private String userId;
    private String preferredCurrency="USD", country="", timezone="UTC", theme="dark";
    private String themeMode="dark", accentColor="blue";
    private String defaultLandingPage="dashboard", preferredMarket="global";
    private String defaultChartType="candlestick", defaultTimeRange="3M";
    private boolean showVolume=true, showGridlines=true;
    private List<String> defaultIndicators=new ArrayList<>(List.of("sma", "ema", "rsi", "macd"));
    private NotificationPreferences notificationPreferences=new NotificationPreferences();
    private Instant updatedAt=Instant.now();
    public static class NotificationPreferences {
        private boolean inAppEnabled=true, priceAlertNotifications=true, alertBadges=true, notificationTimestamps=true;
        public boolean isInAppEnabled(){return inAppEnabled;} public void setInAppEnabled(boolean v){inAppEnabled=v;}
        public boolean isPriceAlertNotifications(){return priceAlertNotifications;} public void setPriceAlertNotifications(boolean v){priceAlertNotifications=v;}
        public boolean isAlertBadges(){return alertBadges;} public void setAlertBadges(boolean v){alertBadges=v;}
        public boolean isNotificationTimestamps(){return notificationTimestamps;} public void setNotificationTimestamps(boolean v){notificationTimestamps=v;}
    }
    public String getId(){return id;} public String getUserId(){return userId;} public void setUserId(String v){userId=v;}
    public String getPreferredCurrency(){return preferredCurrency;} public void setPreferredCurrency(String v){preferredCurrency=v;}
    public String getCountry(){return country;} public void setCountry(String v){country=v;}
    public String getTimezone(){return timezone;} public void setTimezone(String v){timezone=v;}
    public String getTheme(){return theme;} public void setTheme(String v){theme=v;}
    public String getThemeMode(){return themeMode;} public void setThemeMode(String v){themeMode=v;}
    public String getAccentColor(){return accentColor;} public void setAccentColor(String v){accentColor=v;}
    public String getDefaultLandingPage(){return defaultLandingPage;} public void setDefaultLandingPage(String v){defaultLandingPage=v;}
    public String getPreferredMarket(){return preferredMarket;} public void setPreferredMarket(String v){preferredMarket=v;}
    public String getDefaultChartType(){return defaultChartType;} public void setDefaultChartType(String v){defaultChartType=v;}
    public String getDefaultTimeRange(){return defaultTimeRange;} public void setDefaultTimeRange(String v){defaultTimeRange=v;}
    public boolean isShowVolume(){return showVolume;} public void setShowVolume(boolean v){showVolume=v;}
    public boolean isShowGridlines(){return showGridlines;} public void setShowGridlines(boolean v){showGridlines=v;}
    public List<String> getDefaultIndicators(){return defaultIndicators;} public void setDefaultIndicators(List<String> v){defaultIndicators=v;}
    public NotificationPreferences getNotificationPreferences(){return notificationPreferences;}
    public void setNotificationPreferences(NotificationPreferences v){notificationPreferences=v;}
    public Instant getUpdatedAt(){return updatedAt;} public void setUpdatedAt(Instant v){updatedAt=v;}
}

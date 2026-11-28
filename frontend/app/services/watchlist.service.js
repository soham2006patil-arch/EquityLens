(function () {
    'use strict';

    angular.module('equityLens')
        .factory('WatchlistService', ['$window', function ($window) {
            var service = {};
            var STORAGE_KEY = 'equitylens_watchlist_v1';
            var RECENT_KEY = 'equitylens_recent_v1';

            // Initial default items for preview if empty
            var DEFAULT_WATCHLIST = [
                { symbol: 'IBM', name: 'International Business Machines Corp', exchange: 'NYSE', country: 'United States', currency: 'USD' },
                { symbol: 'TSCO.LON', name: 'Tesco PLC', exchange: 'LSE', country: 'United Kingdom', currency: 'GBX' },
                { symbol: 'SHOP.TRT', name: 'Shopify Inc', exchange: 'TSX', country: 'Canada', currency: 'CAD' }
            ];

            service.getWatchlist = function () {
                try {
                    var data = $window.localStorage.getItem(STORAGE_KEY);
                    if (data) {
                        var stored = JSON.parse(data);
                        if (!Array.isArray(stored)) return DEFAULT_WATCHLIST;

                        // Older/local browser data can contain repeated tickers or Angular's
                        // transient $$hashKey. Normalize it before Angular renders ng-repeat.
                        var seen = Object.create(null);
                        var normalized = stored.filter(function (item) {
                            if (!item || !item.symbol) return false;
                            delete item.$$hashKey;
                            var symbol = String(item.symbol).trim().toUpperCase();
                            if (!symbol || seen[symbol]) return false;
                            seen[symbol] = true;
                            item.symbol = symbol;
                            return true;
                        });

                        if (normalized.length !== stored.length) {
                            $window.localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
                        }
                        return normalized;
                    }
                } catch (e) {
                    console.warn('[WatchlistService] Error reading localStorage', e);
                }
                return DEFAULT_WATCHLIST;
            };

            service.addStock = function (stock) {
                var list = service.getWatchlist();
                var exists = list.some(function (item) {
                    return item.symbol.toUpperCase() === stock.symbol.toUpperCase();
                });
                if (!exists) {
                    list.unshift({
                        symbol: stock.symbol,
                        name: stock.name || stock.symbol,
                        exchange: stock.exchange || stock.region || 'GLOBAL',
                        country: stock.country || stock.region || 'Global',
                        currency: stock.currency || 'USD',
                        addedAt: new Date().toISOString()
                    });
                    service._save(list);
                }
                return list;
            };

            service.removeStock = function (symbol) {
                var list = service.getWatchlist();
                var filtered = list.filter(function (item) {
                    return item.symbol.toUpperCase() !== symbol.toUpperCase();
                });
                service._save(filtered);
                return filtered;
            };

            service.isInWatchlist = function (symbol) {
                if (!symbol) return false;
                var list = service.getWatchlist();
                return list.some(function (item) {
                    return item.symbol.toUpperCase() === symbol.toUpperCase();
                });
            };

            service._save = function (list) {
                try {
                    $window.localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
                } catch (e) {
                    console.warn('[WatchlistService] Error writing localStorage', e);
                }
            };

            // ── Recently Viewed ─────────────────────────────────────────
            service.getRecentlyViewed = function () {
                try {
                    var data = $window.localStorage.getItem(RECENT_KEY);
                    if (data) {
                        var recent = JSON.parse(data);
                        return Array.isArray(recent) ? recent.filter(function (item) { return item && item.symbol && item.viewedAt; }) : [];
                    }
                } catch (e) {}
                return [];
            };

            service.addRecentlyViewed = function (stock) {
                try {
                    var list = service.getRecentlyViewed();
                    list = list.filter(function (item) {
                        return item.symbol.toUpperCase() !== stock.symbol.toUpperCase();
                    });
                    list.unshift({
                        symbol: stock.symbol,
                        name: stock.name || stock.symbol,
                        exchange: stock.exchange || 'GLOBAL',
                        viewedAt: new Date().toISOString()
                    });
                    if (list.length > 8) list = list.slice(0, 8);
                    $window.localStorage.setItem(RECENT_KEY, JSON.stringify(list));
                } catch (e) {}
            };

            return service;
        }]);
})();

(function () {
    'use strict';

    angular.module('equityLens')
        .component('stockExplorer', {
            templateUrl: 'app/components/explorer/explorer.template.html?v=2',
            controller: StockExplorerController
        });

    function StockExplorerController(ApiService, WatchlistService, $location, $routeParams, SettingsService) {
        var ctrl = this;
        ctrl.searchQuery = $routeParams.q || 'IBM';
        ctrl.results = [];
        ctrl.loading = false;
        ctrl.searched = false;
        ctrl.selectedRegion = 'ALL';
        ctrl.preferredRegion = 'Global';
        ctrl.regions = ['ALL', 'United States', 'United Kingdom', 'Canada', 'Germany', 'India', 'China'];

        ctrl.testSymbols = [
            { symbol: 'IBM', region: 'United States', ex: 'NYSE' },
            { symbol: 'TSCO.LON', region: 'United Kingdom', ex: 'LSE' },
            { symbol: 'SHOP.TRT', region: 'Canada', ex: 'TSX' },
            { symbol: 'GPV.TRV', region: 'Canada', ex: 'TSXV' },
            { symbol: 'MBG.DEX', region: 'Germany', ex: 'DAX' },
            { symbol: 'RELIANCE.BSE', region: 'India', ex: 'BSE' },
            { symbol: '600104.SHH', region: 'China', ex: 'SSE' },
            { symbol: '000002.SHZ', region: 'China', ex: 'SZSE' }
        ];

        ctrl.$onInit = function () {
            function setPreferredMarket(market) {
                ctrl.preferredRegion = market === 'united states' ? 'United States' : market === 'united kingdom' ? 'United Kingdom' : market.charAt(0).toUpperCase() + market.slice(1);
            }
            setPreferredMarket(SettingsService.get().preferredMarket);
            ctrl.removeSettingsListener = SettingsService.onChange(function (settings) { setPreferredMarket(settings.preferredMarket); });
            if (ctrl.searchQuery) {
                ctrl.search();
            }
        };

        ctrl.$onDestroy = function () { if (ctrl.removeSettingsListener) ctrl.removeSettingsListener(); };

        ctrl.search = function (symbolOverride) {
            if (symbolOverride) {
                ctrl.searchQuery = symbolOverride;
            }
            if (!ctrl.searchQuery || ctrl.searchQuery.trim().length === 0) return;

            ctrl.loading = true;
            ctrl.searched = true;

            ApiService.searchStocks(ctrl.searchQuery.trim())
                .then(function (data) {
                    ctrl.results = data || [];
                    ctrl.loading = false;
                })
                .catch(function (err) {
                    console.error('Search failed', err);
                    ctrl.results = [];
                    ctrl.loading = false;
                });
        };

        ctrl.filterByRegion = function (region) {
            ctrl.selectedRegion = region;
        };

        ctrl.getFilteredResults = function () {
            if (ctrl.selectedRegion === 'ALL') return ctrl.results;
            return ctrl.results.filter(function (item) {
                var r = item['4. region'] || item.region || '';
                return r.toLowerCase().indexOf(ctrl.selectedRegion.toLowerCase()) !== -1;
            });
        };

        ctrl.viewStock = function (symbol) {
            $location.path('/stock/' + encodeURIComponent(symbol));
        };

        ctrl.addToWatchlist = function (item) {
            var stock = {
                symbol: item['1. symbol'] || item.symbol,
                name: item['2. name'] || item.name,
                exchange: item['4. region'] || item.region || 'GLOBAL',
                country: item['4. region'] || item.region || 'Global',
                currency: item['8. currency'] || item.currency || 'USD'
            };
            WatchlistService.addStock(stock);
        };

        ctrl.isInWatchlist = function (item) {
            var sym = item['1. symbol'] || item.symbol;
            return WatchlistService.isInWatchlist(sym);
        };
    }

    StockExplorerController.$inject = ['ApiService', 'WatchlistService', '$location', '$routeParams', 'SettingsService'];
})();

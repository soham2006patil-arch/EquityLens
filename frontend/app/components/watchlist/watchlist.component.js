(function () {
    'use strict';

    angular.module('equityLens')
        .component('watchlist', {
            templateUrl: 'app/components/watchlist/watchlist.template.html',
            controller: WatchlistController
        });

    function WatchlistController(WatchlistService, ApiService, $location) {
        var ctrl = this;
        ctrl.watchlist = [];
        ctrl.quotes = {};
        ctrl.groupBy = 'none'; // 'none', 'exchange', 'country'
        ctrl.loadingQuotes = false;

        ctrl.$onInit = function () {
            ctrl.loadWatchlist();
        };

        ctrl.loadWatchlist = function () {
            ctrl.watchlist = WatchlistService.getWatchlist();
            ctrl.fetchQuotes();
        };

        ctrl.fetchQuotes = function () {
            if (ctrl.watchlist.length === 0) return;
            ctrl.loadingQuotes = true;

            var promises = ctrl.watchlist.map(function (item) {
                return ApiService.getQuote(item.symbol)
                    .then(function (q) {
                        ctrl.quotes[item.symbol] = q;
                    })
                    .catch(function () {});
            });

            Promise.all(promises).then(function () {
                ctrl.loadingQuotes = false;
            });
        };

        ctrl.remove = function (symbol) {
            ctrl.watchlist = WatchlistService.removeStock(symbol);
            delete ctrl.quotes[symbol];
        };

        ctrl.viewStock = function (symbol) {
            $location.path('/stock/' + encodeURIComponent(symbol));
        };

        ctrl.getGroupedItems = function () {
            if (ctrl.groupBy === 'none') {
                return { 'All Equities': ctrl.watchlist };
            }

            var groups = {};
            ctrl.watchlist.forEach(function (item) {
                var key = (ctrl.groupBy === 'exchange')
                    ? (item.exchange || 'GLOBAL')
                    : (item.country || 'Global');

                if (!groups[key]) groups[key] = [];
                groups[key].push(item);
            });
            return groups;
        };

        ctrl.isPositive = function (val) {
            if (!val) return false;
            var num = parseFloat(val.toString().replace('%', ''));
            return num >= 0;
        };
    }

    WatchlistController.$inject = ['WatchlistService', 'ApiService', '$location'];
})();

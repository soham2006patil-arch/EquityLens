(function () {
    'use strict';

    angular.module('equityLens')
        .component('dashboard', {
            templateUrl: 'app/components/dashboard/dashboard.template.html?v=3',
            controller: DashboardController
        });

    function DashboardController(ApiService, WatchlistService, $location, SettingsService) {
        var ctrl = this;
        ctrl.loading = true;
        ctrl.markets = [];
        ctrl.watchlist = [];
        ctrl.recentStocks = [];
        ctrl.error = null;
        ctrl.lastUpdated = new Date();
        ctrl.timezone = SettingsService.get().timezone;
        ctrl.formatTimestamp = function (value) {
            try { return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'medium', timeZone: ctrl.timezone }).format(value); }
            catch (e) { return value; }
        };

        ctrl.$onInit = function () {
            ctrl.loadData();
            ctrl.removeSettingsListener = SettingsService.onChange(function (settings) { ctrl.timezone = settings.timezone; });
        };

        ctrl.$onDestroy = function () { if (ctrl.removeSettingsListener) ctrl.removeSettingsListener(); };

        ctrl.loadData = function () {
            ctrl.loading = true;
            ctrl.error = null;

            ctrl.watchlist = WatchlistService.getWatchlist().slice(0, 5);
            ctrl.recentStocks = WatchlistService.getRecentlyViewed();

            ApiService.getMarkets()
                .then(function (markets) {
                    ctrl.markets = markets || [];
                    ctrl.lastUpdated = new Date();
                    ctrl.loading = false;
                })
                .catch(function (err) {
                    console.warn('Could not load market summary', err);
                    ctrl.loading = false;
                });
        };

        ctrl.viewStock = function (symbol) {
            $location.path('/stock/' + encodeURIComponent(symbol));
        };

        ctrl.isPositive = function (val) {
            if (!val) return false;
            var num = parseFloat(val.toString().replace('%', ''));
            return num >= 0;
        };
    }

    DashboardController.$inject = ['ApiService', 'WatchlistService', '$location', 'SettingsService'];
})();

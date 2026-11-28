(function () {
    'use strict';

    angular.module('equityLens')
        .factory('ApiService', ['$http', '$q', 'API_CONFIG', function ($http, $q, API_CONFIG) {
            var service = {};
            var base = API_CONFIG.baseUrl;

            // ── Health ──────────────────────────────────────────────────
            service.getHealth = function () {
                return $http.get(base + '/health', { timeout: 5000 })
                    .then(function (res) { return res.data; });
            };

            service.getHealthAll = function () {
                return $http.get(base + '/health/all', { timeout: 10000 })
                    .then(function (res) { return res.data; });
            };

            // ── Stocks ──────────────────────────────────────────────────
            service.getMarkets = function () {
                return $http.get(base + '/stocks/markets', {
                    timeout: API_CONFIG.timeout
                }).then(function (res) { return res.data; });
            };

            service.searchStocks = function (keywords) {
                return $http.get(base + '/stocks/search', {
                    params: { keywords: keywords },
                    timeout: API_CONFIG.timeout
                }).then(function (res) { return res.data; });
            };

            service.getQuote = function (symbol) {
                return $http.get(base + '/stocks/quote/' + encodeURIComponent(symbol), {
                    timeout: API_CONFIG.timeout
                }).then(function (res) { return res.data; });
            };

            service.getDailyTimeSeries = function (symbol, outputsize) {
                return $http.get(base + '/stocks/timeseries/daily/' + encodeURIComponent(symbol), {
                    params: { outputsize: outputsize || 'compact' },
                    timeout: API_CONFIG.timeout
                }).then(function (res) { return res.data; });
            };

            service.getWeeklyTimeSeries = function (symbol) {
                return $http.get(base + '/stocks/timeseries/weekly/' + encodeURIComponent(symbol), {
                    timeout: API_CONFIG.timeout
                }).then(function (res) { return res.data; });
            };

            service.getMonthlyTimeSeries = function (symbol) {
                return $http.get(base + '/stocks/timeseries/monthly/' + encodeURIComponent(symbol), {
                    timeout: API_CONFIG.timeout
                }).then(function (res) { return res.data; });
            };

            // ── Fundamentals ────────────────────────────────────────────
            service.getOverview = function (symbol) {
                return $http.get(base + '/stocks/overview/' + encodeURIComponent(symbol), {
                    timeout: API_CONFIG.timeout
                }).then(function (res) { return res.data; });
            };

            service.getIncomeStatement = function (symbol) {
                return $http.get(base + '/stocks/income/' + encodeURIComponent(symbol), {
                    timeout: API_CONFIG.timeout
                }).then(function (res) { return res.data; });
            };

            service.getBalanceSheet = function (symbol) {
                return $http.get(base + '/stocks/balance/' + encodeURIComponent(symbol), {
                    timeout: API_CONFIG.timeout
                }).then(function (res) { return res.data; });
            };

            service.getCashFlow = function (symbol) {
                return $http.get(base + '/stocks/cashflow/' + encodeURIComponent(symbol), {
                    timeout: API_CONFIG.timeout
                }).then(function (res) { return res.data; });
            };

            service.getEarnings = function (symbol) {
                return $http.get(base + '/stocks/earnings/' + encodeURIComponent(symbol), {
                    timeout: API_CONFIG.timeout
                }).then(function (res) { return res.data; });
            };

            // ── Analysis ────────────────────────────────────────────────
            service.getIndicators = function (prices, indicators, options) {
                return $http.post(base + '/analysis/indicators', {
                    prices: prices,
                    indicators: indicators || ['sma', 'ema', 'rsi'],
                    sma_period: (options && options.smaPeriod) || 20,
                    ema_period: (options && options.emaPeriod) || 20,
                    rsi_period: (options && options.rsiPeriod) || 14
                }, { timeout: API_CONFIG.timeout }).then(function (res) { return res.data; });
            };

            service.getReturns = function (prices) {
                return $http.post(base + '/analysis/returns', {
                    prices: prices
                }, { timeout: API_CONFIG.timeout }).then(function (res) { return res.data; });
            };

            service.getVolatility = function (prices, window) {
                return $http.post(base + '/analysis/volatility', {
                    prices: prices,
                    window: window || 20
                }, { timeout: API_CONFIG.timeout }).then(function (res) { return res.data; });
            };

            service.getDrawdown = function (prices) {
                return $http.post(base + '/analysis/drawdown', {
                    prices: prices
                }, { timeout: API_CONFIG.timeout }).then(function (res) { return res.data; });
            };

            return service;
        }]);
})();

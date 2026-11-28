(function () {
    'use strict';

    angular.module('equityLens').factory('SettingsService', ['$http', '$q', '$rootScope', '$window', 'API_CONFIG',
        function ($http, $q, $rootScope, $window, API_CONFIG) {
            var DEFAULTS = {
                defaultLandingPage: 'dashboard', preferredMarket: 'global', preferredCurrency: 'USD', timezone: 'UTC',
                defaultChartType: 'candlestick', defaultTimeRange: '3M', showVolume: true, showGridlines: true,
                defaultIndicators: ['sma', 'ema', 'rsi', 'macd'],
                notificationPreferences: { inAppEnabled: true, priceAlertNotifications: true, alertBadges: true, notificationTimestamps: true }
            };
            var CACHE_PREFIX = 'equitylens.settings.user.';
            var current = angular.copy(DEFAULTS);
            var userId = null;
            var loadedUserId = null;
            var attemptedUserId = null;
            var activation = null;
            var saveQueue = $q.when();
            var service = {};

            function cacheKey(id) { return CACHE_PREFIX + encodeURIComponent(id || 'guest'); }
            function clean(value) {
                value = value || {};
                var result = angular.copy(DEFAULTS);
                Object.keys(result).forEach(function (key) {
                    if (value[key] !== undefined && value[key] !== null) result[key] = value[key];
                });
                result.notificationPreferences = angular.extend({}, DEFAULTS.notificationPreferences, value.notificationPreferences || {});
                result.defaultIndicators = Array.isArray(value.defaultIndicators) ? value.defaultIndicators.slice() : DEFAULTS.defaultIndicators.slice();
                return result;
            }
            function readCache(id) {
                try { return clean(JSON.parse($window.localStorage.getItem(cacheKey(id)) || 'null')); }
                catch (e) { return angular.copy(DEFAULTS); }
            }
            function writeCache(id, value) {
                try { $window.localStorage.setItem(cacheKey(id), JSON.stringify(clean(value))); }
                catch (e) { /* In-memory preferences still work when browser storage is unavailable. */ }
            }

            service.defaults = function () { return angular.copy(DEFAULTS); };
            service.get = function () { return angular.copy(current); };
            service.isAuthenticated = function () { return !!userId; };
            service.onChange = function (handler) { return $rootScope.$on('settings:changed', function (_event, value) { handler(value); }); };
            service.activateUser = function (user) {
                if (!user || !user.userId) return $q.when(service.get());
                var id = String(user.userId);
                if (userId === id && loadedUserId === id) return $q.when(service.get());
                if (userId === id && activation) return activation;
                if (userId === id && attemptedUserId === id) return $q.when(service.get());
                userId = id;
                attemptedUserId = id;
                current = readCache(id);
                $rootScope.$broadcast('settings:changed', service.get());
                activation = $http.get(API_CONFIG.baseUrl + '/preferences/settings').then(function (response) {
                    if (userId !== id) return service.get();
                    current = clean(response.data);
                    loadedUserId = id;
                    writeCache(id, current);
                    $rootScope.$broadcast('settings:changed', service.get());
                    return service.get();
                }).catch(function () { return service.get(); })
                    .finally(function () { activation = null; });
                return activation;
            };
            service.deactivateUser = function () {
                userId = null;
                loadedUserId = null;
                attemptedUserId = null;
                activation = null;
                current = readCache(null);
                $rootScope.$broadcast('settings:changed', service.get());
            };
            service.save = function (value) {
                current = clean(value);
                var snapshot = angular.copy(current);
                var owner = userId;
                writeCache(owner, snapshot);
                $rootScope.$broadcast('settings:changed', service.get());
                if (!owner) return $q.when({ localOnly: true, settings: service.get() });
                var operation = saveQueue.catch(function () {}).then(function () {
                    return $http.get(API_CONFIG.baseUrl + '/auth/csrf').then(function () {
                        return $http.put(API_CONFIG.baseUrl + '/preferences/settings', snapshot);
                    });
                }).then(function (response) {
                    if (userId === owner) {
                        current = clean(response.data);
                        writeCache(owner, current);
                        $rootScope.$broadcast('settings:changed', service.get());
                    }
                    return { localOnly: false, settings: service.get() };
                });
                saveQueue = operation;
                return operation;
            };
            return service;
        }]);
})();

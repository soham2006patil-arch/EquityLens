(function () {
    'use strict';

    angular.module('equityLens').factory('AppearanceService', ['$http', '$q', '$rootScope', '$window', 'API_CONFIG',
        function ($http, $q, $rootScope, $window, API_CONFIG) {
            var DEFAULTS = { themeMode: 'dark', accentColor: 'blue' };
            var CACHE_PREFIX = 'equitylens.appearance.user.';
            var BOOTSTRAP_KEY = 'equitylens.appearance.bootstrap';
            var current = angular.copy(DEFAULTS);
            var activeUserId = null;
            var activatePromise = null;
            var loadedUserId = null;
            var csrfPromise = null;
            var saveQueue = $q.when();
            var hasAppliedTheme = false;
            var transitionTimer = null;
            var media = $window.matchMedia ? $window.matchMedia('(prefers-color-scheme: dark)') : null;
            var service = {};

            function normalize(value) {
                value = value || {};
                var themeMode = String(value.themeMode || DEFAULTS.themeMode).toLowerCase();
                var accentColor = String(value.accentColor || DEFAULTS.accentColor).toLowerCase();
                if (['dark', 'black', 'light', 'system'].indexOf(themeMode) < 0) themeMode = DEFAULTS.themeMode;
                if (['emerald', 'blue', 'purple', 'orange', 'cyan'].indexOf(accentColor) < 0) accentColor = DEFAULTS.accentColor;
                return { themeMode: themeMode, accentColor: accentColor, updatedAt: value.updatedAt || null };
            }

            function effectiveMode() {
                if (current.themeMode !== 'system') return current.themeMode;
                return media && media.matches ? 'dark' : 'light';
            }

            function apply() {
                var root = $window.document.documentElement;
                if (hasAppliedTheme && !($window.matchMedia && $window.matchMedia('(prefers-reduced-motion: reduce)').matches)) {
                    root.classList.add('theme-transition');
                    if (transitionTimer) $window.clearTimeout(transitionTimer);
                    transitionTimer = $window.setTimeout(function () {
                        root.classList.remove('theme-transition');
                        transitionTimer = null;
                    }, 240);
                }
                root.setAttribute('data-theme', effectiveMode());
                root.setAttribute('data-accent', current.accentColor);
                hasAppliedTheme = true;
                $rootScope.$broadcast('appearance:changed', angular.copy(current));
            }

            function cacheKey(userId) { return CACHE_PREFIX + encodeURIComponent(userId || 'guest'); }

            function readCache(userId) {
                try {
                    var value = $window.localStorage.getItem(cacheKey(userId));
                    return value ? normalize(JSON.parse(value)) : null;
                } catch (error) { return null; }
            }

            function writeCache(userId, value) {
                try {
                    var normalized = normalize(value);
                    $window.localStorage.setItem(cacheKey(userId), JSON.stringify(normalized));
                    $window.localStorage.setItem(BOOTSTRAP_KEY, JSON.stringify({ userId: userId || 'guest', preferences: normalized }));
                } catch (error) {
                    // Storage can be unavailable in private browsing; the in-memory theme still works.
                }
            }

            function ensureCsrf() {
                if (!csrfPromise) {
                    csrfPromise = $http.get(API_CONFIG.baseUrl + '/auth/csrf').then(function (response) {
                        return response.data && response.data.token;
                    }).catch(function (error) {
                        csrfPromise = null;
                        return $q.reject(error);
                    });
                }
                return csrfPromise;
            }

            service.initialize = function () {
                try {
                    var boot = JSON.parse($window.localStorage.getItem(BOOTSTRAP_KEY) || 'null');
                    if (boot && boot.preferences) {
                        current = normalize(boot.preferences);
                        apply();
                    }
                } catch (error) { apply(); }

                if (media) {
                    var onSystemChange = function () {
                        if (current.themeMode === 'system') $rootScope.$evalAsync(apply);
                    };
                    if (media.addEventListener) media.addEventListener('change', onSystemChange);
                    else if (media.addListener) media.addListener(onSystemChange);
                }
                return service.getPreferences();
            };

            service.getPreferences = function () { return angular.copy(current); };
            service.getUserId = function () { return activeUserId; };

            service.activateUser = function (user) {
                if (!user || !user.userId) return $q.when(null);
                var userId = String(user.userId);
                if (activeUserId === userId && loadedUserId === userId) return $q.when(service.getPreferences());
                if (activeUserId === userId && activatePromise) return activatePromise;
                activeUserId = userId;
                current = readCache(userId) || angular.copy(DEFAULTS);
                writeCache(userId, current);
                apply();

                activatePromise = $http.get(API_CONFIG.baseUrl + '/preferences/appearance')
                    .then(function (response) {
                        if (activeUserId !== userId) return service.getPreferences();
                        current = normalize(response.data);
                        loadedUserId = userId;
                        writeCache(userId, current);
                        apply();
                        return service.getPreferences();
                    })
                    .catch(function () {
                        return service.getPreferences();
                    })
                    .finally(function () { activatePromise = null; });
                return activatePromise;
            };

            service.deactivateUser = function () {
                activeUserId = null;
                activatePromise = null;
                loadedUserId = null;
                current = readCache(null) || angular.copy(DEFAULTS);
                writeCache(null, current);
                apply();
            };

            service.save = function (value) {
                current = normalize(value);
                apply();
                var snapshot = angular.copy(current);
                var ownerId = activeUserId;
                writeCache(ownerId, snapshot);
                if (!activeUserId) return $q.when({ localOnly: true, preferences: service.getPreferences() });

                var operation = saveQueue.catch(function () {}).then(function () {
                    return ensureCsrf().then(function () {
                        return $http.put(API_CONFIG.baseUrl + '/preferences/appearance', snapshot);
                    });
                }).then(function (response) {
                    if (activeUserId === ownerId && angular.equals(current, snapshot)) {
                        current = normalize(response.data);
                        writeCache(ownerId, current);
                        apply();
                    }
                    return { localOnly: false, preferences: service.getPreferences() };
                });
                saveQueue = operation;
                return operation;
            };

            service.defaults = function () { return angular.copy(DEFAULTS); };
            return service;
        }]);
})();

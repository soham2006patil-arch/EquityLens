(function () {
    'use strict';

    angular.module('equityLens').factory('AuthService', ['$http', '$q', 'API_CONFIG', 'AppearanceService', 'SettingsService', function ($http, $q, API_CONFIG, AppearanceService, SettingsService) {
        var base = API_CONFIG.baseUrl + '/auth';
        var state = { user: null, ready: false, restorePromise: null };
        var csrfToken = null;
        var service = {};

        service.user = null;
        service.ready = false;
        service.isAuthenticated = function () { return !!service.user; };

        service.ensureCsrf = function () {
            return $http.get(base + '/csrf').then(function (response) {
                csrfToken = response.data && response.data.token;
                return csrfToken;
            });
        };

        function csrfHeaders() {
            return csrfToken ? { 'X-XSRF-TOKEN': csrfToken } : {};
        }

        service.restore = function (force) {
            if (state.restorePromise && !force) return state.restorePromise;
            state.restorePromise = service.ensureCsrf()
                .then(function () { return $http.get(base + '/me'); })
                .then(function (response) {
                    service.user = response.data;
                    AppearanceService.activateUser(service.user);
                    return SettingsService.activateUser(service.user).then(function () { return service.user; });
                })
                .catch(function (error) {
                    service.user = null;
                    if (error && error.status === 401) {
                        AppearanceService.deactivateUser();
                        SettingsService.deactivateUser();
                    }
                    return null;
                })
                .finally(function () { service.ready = true; state.ready = true; });
            return state.restorePromise;
        };

        service.register = function (details) {
            return service.ensureCsrf().then(function () {
                return $http.post(base + '/register', details, { headers: csrfHeaders() });
            }).then(function (response) {
                service.user = response.data;
                service.ready = true;
                state.restorePromise = null;
                AppearanceService.activateUser(service.user);
                return SettingsService.activateUser(service.user).then(function () { return service.user; });
            });
        };

        service.login = function (credentials) {
            return service.ensureCsrf().then(function () {
                return $http.post(base + '/login', credentials, { headers: csrfHeaders() });
            }).then(function (response) {
                service.user = response.data;
                service.ready = true;
                state.restorePromise = null;
                AppearanceService.activateUser(service.user);
                return SettingsService.activateUser(service.user).then(function () { return service.user; });
            });
        };

        service.logout = function () {
            return service.ensureCsrf().then(function () {
                return $http.post(base + '/logout', {}, { headers: csrfHeaders() });
            }).finally(function () {
                service.user = null;
                service.ready = true;
                state.restorePromise = null;
                AppearanceService.deactivateUser();
                SettingsService.deactivateUser();
            });
        };

        return service;
    }]);
})();

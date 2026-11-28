(function () {
    'use strict';
    angular.module('equityLens').component('loginPage', {
        templateUrl: 'app/components/auth/login.template.html',
        controller: LoginController
    });
    function LoginController(AuthService, SettingsService, $location) {
        var ctrl = this;
        ctrl.email = '';
        ctrl.password = '';
        ctrl.showPassword = false;
        ctrl.loading = false;
        ctrl.error = '';
        ctrl.$onInit = function () { AuthService.restore(); };
        ctrl.submit = function (form) {
            ctrl.error = '';
            if (form.$invalid || ctrl.loading) return;
            ctrl.loading = true;
            AuthService.login({ email: ctrl.email.trim(), password: ctrl.password })
                .then(function () {
                    var landing = SettingsService.get().defaultLandingPage;
                    var paths = { dashboard: '/', explorer: '/explorer', watchlist: '/watchlist', compare: '/compare' };
                    $location.path(paths[landing] || '/');
                })
                .catch(function (error) {
                    ctrl.error = describeError(error, 'We could not sign you in. Check your connection and try again.');
                })
                .finally(function () { ctrl.loading = false; });
        };
    }
    function describeError(error, fallback) {
        if (error.data && error.data.error) return error.data.error;
        if (error.status === 0) return 'Cannot reach the authentication service. Make sure the backend and gateway are running, then reload this page.';
        if (error.status === 403) return 'The security check expired. Reload this page and try again.';
        if (error.status === 404) return 'The auth route was not found. Restart the EquityLens Gateway (Node.js), then reload this page.';
        if (error.status === 502 || error.status === 503) return 'The authentication service or database is unavailable. Check the backend terminal and MongoDB connection.';
        return fallback + (error.status ? ' (HTTP ' + error.status + ')' : '');
    }
    LoginController.$inject = ['AuthService', 'SettingsService', '$location'];
})();

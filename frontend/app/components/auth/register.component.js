(function () {
    'use strict';
    angular.module('equityLens').component('registerPage', {
        templateUrl: 'app/components/auth/register.template.html',
        controller: RegisterController
    });
    function RegisterController(AuthService, $location) {
        var ctrl = this;
        ctrl.fullName = '';
        ctrl.email = '';
        ctrl.password = '';
        ctrl.confirmPassword = '';
        ctrl.showPassword = false;
        ctrl.showConfirmPassword = false;
        ctrl.loading = false;
        ctrl.error = '';
        ctrl.$onInit = function () { AuthService.restore(); };
        ctrl.passwordMatches = function () { return ctrl.password === ctrl.confirmPassword; };
        ctrl.submit = function (form) {
            ctrl.error = '';
            if (form.$invalid || !ctrl.passwordMatches() || ctrl.loading) return;
            ctrl.loading = true;
            AuthService.register({ fullName: ctrl.fullName.trim(), email: ctrl.email.trim(), password: ctrl.password })
                .then(function () { $location.path('/'); })
                .catch(function (error) {
                    ctrl.error = describeError(error, 'We could not create your account. Please try again.');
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
    RegisterController.$inject = ['AuthService', '$location'];
})();

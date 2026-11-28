(function () {
    'use strict';
    var app = angular.module('equityLens');
    app.component('technicalHub', {
        templateUrl: 'app/components/navigation/technical-hub.template.html',
        controller: ['$location', 'WatchlistService', function ($location, WatchlistService) {
            var ctrl = this;
            ctrl.symbol = '';
            ctrl.recent = WatchlistService.getRecentlyViewed();
            ctrl.open = function (symbol) {
                var value = String(symbol || ctrl.symbol || '').trim();
                if (value) $location.path('/technical/' + encodeURIComponent(value));
            };
        }]
    });
    app.component('recentlyViewed', {
        templateUrl: 'app/components/navigation/recent.template.html',
        controller: ['WatchlistService', function (WatchlistService) { this.items = WatchlistService.getRecentlyViewed(); }]
    });
    app.component('accountOverview', {
        templateUrl: 'app/components/navigation/account.template.html',
        controller: ['$http', 'API_CONFIG', 'AuthService', '$location', function ($http, API_CONFIG, AuthService, $location) {
            var ctrl = this, base = API_CONFIG.baseUrl + '/auth/profile';
            ctrl.auth = AuthService;
            ctrl.password = {};
            ctrl.busy = true;
            function error(response) { ctrl.error = response.data && response.data.error || 'Unable to save. Please try again.'; }
            ctrl.$onInit = function () {
                $http.get(base + '/options').then(function (r) { ctrl.options = r.data; }).catch(error);
                $http.get(base).then(function (r) { ctrl.profile = r.data; ctrl.edit = angular.copy(r.data); })
                    .catch(error).finally(function () { ctrl.busy = false; });
            };
            ctrl.save = function (form) {
                if (form.$invalid || ctrl.busy) return;
                ctrl.busy = true; ctrl.error = ''; ctrl.success = '';
                AuthService.ensureCsrf().then(function () { return $http.put(base, ctrl.edit); })
                    .then(function (r) {
                        ctrl.profile = r.data; ctrl.edit = angular.copy(r.data);
                        AuthService.user.fullName = r.data.fullName;
                        ctrl.success = 'Profile saved.';
                    }).catch(error).finally(function () { ctrl.busy = false; });
            };
            ctrl.changePassword = function (form) {
                if (form.$invalid || ctrl.busy || ctrl.password.newPassword !== ctrl.password.confirmPassword) return;
                ctrl.busy = true; ctrl.error = ''; ctrl.success = '';
                AuthService.ensureCsrf().then(function () { return $http.post(base + '/password', ctrl.password); })
                    .then(function () {
                        ctrl.password = {};
                        return AuthService.restore(true).then(function () { $location.path('/login'); });
                    }).catch(error).finally(function () { ctrl.busy = false; });
            };
        }]
    });
    app.component('comingSoon', { templateUrl: 'app/components/navigation/coming-soon.template.html' });
    app.component('helpAbout', { templateUrl: 'app/components/navigation/help.template.html' });
    app.component('pageNotFound', { templateUrl: 'app/components/navigation/not-found.template.html' });
})();

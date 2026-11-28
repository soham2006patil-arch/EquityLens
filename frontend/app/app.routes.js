(function () {
    'use strict';

    angular.module('equityLens')
        .config(['$routeProvider', '$locationProvider', function ($routeProvider, $locationProvider) {
            $routeProvider
                .when('/', {
                    template: '<dashboard></dashboard>'
                })
                .when('/explorer', {
                    template: '<stock-explorer></stock-explorer>'
                })
                .when('/stock/:symbol', {
                    template: '<stock-detail></stock-detail>'
                })
                .when('/fundamentals/:symbol', {
                    template: '<company-fundamentals></company-fundamentals>'
                })
                .when('/technical/:symbol', {
                    template: '<technical-analysis></technical-analysis>'
                })
                .when('/watchlist', {
                    template: '<watchlist></watchlist>',
                    resolve: { access: ['AuthService', '$q', function (AuthService, $q) { return AuthService.restore().then(function (user) { return user ? true : $q.reject('auth-required'); }); }] }
                })
                .when('/compare', {
                    template: '<stock-comparison></stock-comparison>'
                })
                .when('/appearance', {
                    template: '<appearance-settings></appearance-settings>'
                })
                .when('/settings', {
                    template: '<user-settings></user-settings>'
                })
                .when('/technical', { template: '<technical-hub></technical-hub>' })
                .when('/alerts', { template: '<coming-soon></coming-soon>' })
                .when('/recent', { template: '<recently-viewed></recently-viewed>' })
                .when('/account', {
                    template: '<account-overview></account-overview>',
                    resolve: { access: ['AuthService', '$q', function (AuthService, $q) { return AuthService.restore().then(function (user) { return user ? true : $q.reject('auth-required'); }); }] }
                })
                .when('/help', { template: '<help-about></help-about>' })
                .when('/login', {
                    template: '<login-page></login-page>',
                    authPage: true
                })
                .when('/register', {
                    template: '<register-page></register-page>',
                    authPage: true
                })
                .otherwise({ template: '<page-not-found></page-not-found>' });

            // Use hashbang mode for simplicity (no server-side routing needed)
            $locationProvider.hashPrefix('');
        }])
        .run(['$rootScope', '$location', 'AppearanceService', 'NavigationService', function ($rootScope, $location, AppearanceService, NavigationService) {
            AppearanceService.initialize();
            $rootScope.$on('$routeChangeError', function (_event, _next, _current, reason) {
                if (reason === 'auth-required') $location.path('/login');
            });
            $rootScope.$on('$routeChangeSuccess', function (event, current) {
                document.body.classList.toggle('auth-page', !!(current && current.$$route && current.$$route.authPage));
                NavigationService.closeMobile();
            });
        }]);
})();

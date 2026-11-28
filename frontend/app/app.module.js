(function () {
    'use strict';

    angular.module('equityLens', [
        'ngRoute',
        'ngAnimate'
    ]).config(['$httpProvider', 'API_CONFIG', function ($httpProvider, API_CONFIG) {
        // The UI (4200) and gateway (3000) are different origins. Cookies must
        // be explicitly included; AngularJS only adds XSRF headers for same-origin URLs.
        $httpProvider.defaults.withCredentials = true;
        $httpProvider.interceptors.push(['$q', function ($q) {
            function cookie(name) {
                var prefix = name + '=';
                var found = document.cookie.split(';').map(function (value) { return value.trim(); })
                    .filter(function (value) { return value.indexOf(prefix) === 0; })[0];
                return found ? decodeURIComponent(found.substring(prefix.length)) : null;
            }
            return {
                request: function (config) {
                    var unsafe = /^(POST|PUT|PATCH|DELETE)$/i.test(config.method || 'GET');
                    if (unsafe && config.url.indexOf(API_CONFIG.baseUrl) === 0) {
                        var token = cookie('XSRF-TOKEN');
                        if (token) {
                            config.headers = config.headers || {};
                            config.headers['X-XSRF-TOKEN'] = token;
                        }
                    }
                    return config;
                },
                responseError: function (rejection) {
                    return $q.reject(rejection);
                }
            };
        }]);
    }]);
})();

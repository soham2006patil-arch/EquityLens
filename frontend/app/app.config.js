(function () {
    'use strict';

    angular.module('equityLens')
        .constant('API_CONFIG', {
            // Production uses Vercel's same-origin rewrite; retain local development.
            baseUrl: /^(localhost|127\.0\.0\.1)$/.test(window.location.hostname)
                ? 'http://' + window.location.hostname + ':3000/api'
                : '/api',
            timeout: 15000
        });
})();

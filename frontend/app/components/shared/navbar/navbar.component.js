(function () {
    'use strict';

    angular.module('equityLens')
        .component('navbar', {
            templateUrl: 'app/components/shared/navbar/navbar.template.html?v=4',
            controller: NavbarController
        });

    function NavbarController($location, ApiService, AuthService, SettingsService, AppearanceService, NavigationService, $timeout, $interval, $rootScope, $document) {
        var ctrl = this;
        ctrl.auth = AuthService;
        ctrl.nav = NavigationService;
        ctrl.toggleMobile = function () {
            NavigationService.toggleMobile();
            if (NavigationService.state.mobileOpen) $timeout(function () {
                var firstLink = $document[0].querySelector('#main-sidebar .sidebar__nav-item');
                if (firstLink) firstLink.focus();
            }, 0);
        };
        ctrl.pageInfo = function () { return NavigationService.pageInfo($location.path()); };
        ctrl.profileOpen = false;
        ctrl.notificationsOpen = false;
        ctrl.themeMode = AppearanceService.getPreferences().themeMode;
        ctrl.lastDarkMode = ctrl.themeMode === 'black' ? 'black' : 'dark';
        ctrl.notificationSettings = SettingsService.get().notificationPreferences;
        ctrl.toggleTheme = function () {
            var current = AppearanceService.getPreferences();
            if (current.themeMode !== 'light' && current.themeMode !== 'system') ctrl.lastDarkMode = current.themeMode;
            AppearanceService.save({ themeMode: current.themeMode === 'light' ? ctrl.lastDarkMode : 'light', accentColor: current.accentColor }).catch(angular.noop);
        };
        ctrl.avatarInitial = function () { return ctrl.auth.user && ctrl.auth.user.fullName ? ctrl.auth.user.fullName.charAt(0).toUpperCase() : '?'; };
        ctrl.platformStatus = 'checking';
        ctrl.currentTime = new Date();
        ctrl.searchQuery = '';
        ctrl.searchResults = [];
        ctrl.searching = false;
        ctrl.showDropdown = false;
        ctrl.timezone = SettingsService.get().timezone;
        ctrl.getCurrentTime = function () {
            try { return new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false, timeZone: ctrl.timezone }).format(ctrl.currentTime); }
            catch (e) { return ctrl.currentTime.toLocaleTimeString(); }
        };
        var clockTimer = null;
        var removeSettingsListener = null;
        var removeAppearanceListener = null;
        var removeRouteListener = null;
        ctrl.onKeydown = function (event) {
            if (event.key === 'Escape') {
                var wasMobileOpen = ctrl.nav.state.mobileOpen;
                ctrl.profileOpen = false; ctrl.notificationsOpen = false; ctrl.showDropdown = false; ctrl.nav.closeMobile();
                if (wasMobileOpen) { var trigger = $document[0].querySelector('.navbar__menu-btn'); if (trigger) trigger.focus(); }
                $rootScope.$evalAsync();
            }
        };

        var searchTimeout = null;

        ctrl.$onInit = function () {
            AuthService.restore();
            ctrl.checkHealth();
            clockTimer = $interval(function () {
                ctrl.currentTime = new Date();
            }, 1000);
            removeSettingsListener = SettingsService.onChange(function (settings) { ctrl.timezone = settings.timezone; ctrl.notificationSettings = settings.notificationPreferences; });
            removeAppearanceListener = $rootScope.$on('appearance:changed', function (_event, value) { ctrl.themeMode = value.themeMode; });
            removeRouteListener = $rootScope.$on('$routeChangeSuccess', function () { ctrl.profileOpen = false; ctrl.notificationsOpen = false; ctrl.showDropdown = false; });
            $document.on('keydown', ctrl.onKeydown);
        };

        ctrl.$onDestroy = function () {
            if (clockTimer) $interval.cancel(clockTimer);
            if (removeSettingsListener) removeSettingsListener();
            if (removeAppearanceListener) removeAppearanceListener();
            if (removeRouteListener) removeRouteListener();
            if (searchTimeout) $timeout.cancel(searchTimeout);
            $document.off('keydown', ctrl.onKeydown);
        };

        ctrl.onSearchInput = function () {
            if (searchTimeout) $timeout.cancel(searchTimeout);
            if (!ctrl.searchQuery || ctrl.searchQuery.trim().length < 1) {
                ctrl.searchResults = [];
                ctrl.showDropdown = false;
                return;
            }

            searchTimeout = $timeout(function () {
                ctrl.searching = true;
                ApiService.searchStocks(ctrl.searchQuery.trim())
                    .then(function (results) {
                        ctrl.searchResults = (results || []).slice(0, 6);
                        ctrl.showDropdown = true;
                        ctrl.searching = false;
                    })
                    .catch(function () {
                        ctrl.searchResults = [];
                        ctrl.searching = false;
                    });
            }, 300);
        };

        ctrl.selectStock = function (symbol) {
            ctrl.showDropdown = false;
            ctrl.searchQuery = '';
            $location.path('/stock/' + encodeURIComponent(symbol));
        };

        ctrl.submitSearch = function () {
            if (ctrl.searchQuery && ctrl.searchQuery.trim().length > 0) {
                var q = ctrl.searchQuery.trim();
                ctrl.showDropdown = false;
                $location.path('/explorer').search({ q: q });
            }
        };

        ctrl.checkHealth = function () {
            ctrl.platformStatus = 'checking';
            ApiService.getHealthAll()
                .then(function (data) {
                    ctrl.platformStatus = data.status === 'UP' ? 'online' : 'degraded';
                    ctrl.services = data.services;
                })
                .catch(function () {
                    ctrl.platformStatus = 'offline';
                });
        };

        ctrl.getStatusClass = function () {
            return {
                'status--online': ctrl.platformStatus === 'online',
                'status--degraded': ctrl.platformStatus === 'degraded',
                'status--offline': ctrl.platformStatus === 'offline',
                'status--checking': ctrl.platformStatus === 'checking'
            };
        };

        ctrl.signOut = function () {
            AuthService.logout().finally(function () { $location.path('/'); });
        };
    }

    NavbarController.$inject = ['$location', 'ApiService', 'AuthService', 'SettingsService', 'AppearanceService', 'NavigationService', '$timeout', '$interval', '$rootScope', '$document'];
})();

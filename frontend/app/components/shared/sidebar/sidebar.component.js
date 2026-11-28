(function () {
    'use strict';

    angular.module('equityLens')
        .component('sidebar', {
            templateUrl: 'app/components/shared/sidebar/sidebar.template.html?v=3',
            controller: SidebarController
        });

    function SidebarController($location, NavigationService, $document) {
        var ctrl = this;
        ctrl.nav = NavigationService;
        ctrl.onKeydown = function (event) { if (event.key === 'Escape') ctrl.nav.closeMobile(); };
        ctrl.$onInit = function () { $document.on('keydown', ctrl.onKeydown); };
        ctrl.$onDestroy = function () { $document.off('keydown', ctrl.onKeydown); };

        ctrl.isActive = function (path) {
            var current = $location.path();
            return current === path || (path === '/explorer' && (current.indexOf('/stock/') === 0 || current.indexOf('/fundamentals/') === 0)) || (path === '/technical' && current.indexOf('/technical/') === 0);
        };

        ctrl.navigate = function (path) {
            $location.path(path);
            ctrl.nav.closeMobile();
        };

        ctrl.toggleCollapse = function () {
            ctrl.nav.toggleCollapsed();
        };
    }

    SidebarController.$inject = ['$location', 'NavigationService', '$document'];
})();

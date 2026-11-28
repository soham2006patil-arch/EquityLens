(function () {
    'use strict';
    angular.module('equityLens').factory('NavigationService', ['$window', function ($window) {
        var stored = null;
        try { stored = $window.localStorage.getItem('equitylens.sidebar.collapsed'); } catch (e) {}
        var state = { collapsed: stored === 'true', mobileOpen: false };
        var sections = [
            { label: 'MARKET', items: [
                { label: 'Dashboard', icon: 'dashboard', path: '/' },
                { label: 'Stock Explorer', icon: 'explorer', path: '/explorer' },
                { label: 'Watchlists', icon: 'watchlist', path: '/watchlist' },
                { label: 'Compare Stocks', icon: 'compare', path: '/compare' },
                { label: 'Technical Analysis', icon: 'technical', path: '/technical' },
                { label: 'Price Alerts', icon: 'alerts', path: '/alerts' },
                { label: 'Recently Viewed', icon: 'recent', path: '/recent' }
            ] },
            { label: 'ACCOUNT', items: [
                { label: 'My Account', icon: 'account', path: '/account' },
                { label: 'Appearance & Theme', icon: 'appearance', path: '/appearance' },
                { label: 'Settings', icon: 'settings', path: '/settings' },
                { label: 'Help & About', icon: 'help', path: '/help' }
            ] }
        ];
        return {
            state: state, sections: sections,
            toggleCollapsed: function () { state.collapsed = !state.collapsed; try { $window.localStorage.setItem('equitylens.sidebar.collapsed', String(state.collapsed)); } catch (e) {} },
            toggleMobile: function () { state.mobileOpen = !state.mobileOpen; },
            closeMobile: function () { state.mobileOpen = false; },
            pageInfo: function (path) {
                if (path.indexOf('/stock/') === 0) return { title: decodeURIComponent(path.slice(7)), section: 'Market', parent: 'Stock Explorer' };
                if (path.indexOf('/fundamentals/') === 0) return { title: 'Fundamentals', section: 'Market', parent: 'Stock Explorer' };
                if (path.indexOf('/technical/') === 0) return { title: 'Technical Analysis', section: 'Market', parent: 'Stock Explorer' };
                for (var s = 0; s < sections.length; s++) for (var i = 0; i < sections[s].items.length; i++) if (sections[s].items[i].path === path) return { title: sections[s].items[i].label, section: sections[s].label === 'MARKET' ? 'Market' : 'Account' };
                return { title: 'Page not found', section: 'EquityLens' };
            }
        };
    }]);
})();

(function () {
    'use strict';

    angular.module('equityLens').component('userSettings', {
        templateUrl: 'app/components/settings/settings.template.html',
        controller: SettingsController
    });

    function SettingsController(SettingsService, AuthService) {
        var ctrl = this;
        ctrl.settings = SettingsService.get();
        ctrl.loading = false;
        ctrl.saving = false;
        ctrl.message = '';
        ctrl.messageType = '';
        ctrl.landings = [
            { value: 'dashboard', label: 'Dashboard' }, { value: 'explorer', label: 'Stock Explorer' },
            { value: 'watchlist', label: 'Watchlists' }, { value: 'compare', label: 'Compare Stocks' }
        ];
        ctrl.markets = [
            { value: 'global', label: 'Global' }, { value: 'united states', label: 'United States' },
            { value: 'india', label: 'India' }, { value: 'united kingdom', label: 'United Kingdom' },
            { value: 'canada', label: 'Canada' }, { value: 'germany', label: 'Germany' }, { value: 'china', label: 'China' }
        ];
        ctrl.currencies = ['USD', 'INR', 'EUR', 'GBP', 'CAD', 'CNY'];
        ctrl.timezones = ['Asia/Kolkata', 'UTC', 'America/New_York', 'Europe/London', 'Europe/Berlin', 'Asia/Shanghai'];
        ctrl.chartTypes = [{ value: 'candlestick', label: 'Candlestick' }, { value: 'line', label: 'Line' }];
        ctrl.timeRanges = [
            { value: '1M', label: '1 Month' }, { value: '3M', label: '3 Months' },
            { value: '6M', label: '6 Months' }, { value: '1Y', label: '1 Year' }, { value: 'ALL', label: 'All Available' }
        ];
        ctrl.indicators = [
            { value: 'sma', label: 'SMA', detail: 'Simple moving average' }, { value: 'ema', label: 'EMA', detail: 'Exponential moving average' },
            { value: 'rsi', label: 'RSI', detail: 'Relative strength index' }, { value: 'macd', label: 'MACD', detail: 'Moving average convergence/divergence' }
        ];

        var removeListener = null;
        ctrl.$onInit = function () {
            if (AuthService.user) {
                ctrl.loading = true;
                SettingsService.activateUser(AuthService.user).finally(function () {
                    ctrl.settings = SettingsService.get();
                    ctrl.loading = false;
                });
            }
            removeListener = SettingsService.onChange(function (settings) { ctrl.settings = settings; });
        };
        ctrl.$onDestroy = function () { if (removeListener) removeListener(); };
        ctrl.hasIndicator = function (value) { return ctrl.settings.defaultIndicators.indexOf(value) >= 0; };
        ctrl.toggleIndicator = function (value) {
            var next = ctrl.settings.defaultIndicators.slice();
            var index = next.indexOf(value);
            if (index >= 0) next.splice(index, 1); else next.push(value);
            if (next.length) ctrl.settings.defaultIndicators = next;
        };
        ctrl.save = function () {
            if (ctrl.saving) return;
            ctrl.saving = true;
            ctrl.message = '';
            SettingsService.save(ctrl.settings).then(function (result) {
                ctrl.settings = result.settings;
                ctrl.message = result.localOnly ? 'Saved on this device. Sign in to sync preferences to your account.' : 'Settings saved to your account.';
                ctrl.messageType = 'success';
            }).catch(function () {
                ctrl.message = 'Settings could not be synced. Your current choices remain available on this device.';
                ctrl.messageType = 'error';
            }).finally(function () { ctrl.saving = false; });
        };
        ctrl.reset = function () {
            if (ctrl.saving) return;
            ctrl.settings = SettingsService.defaults();
            ctrl.save();
        };
    }
    SettingsController.$inject = ['SettingsService', 'AuthService'];
})();

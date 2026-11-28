(function () {
    'use strict';

    angular.module('equityLens').component('appearanceSettings', {
        templateUrl: 'app/components/settings/appearance/appearance.template.html',
        controller: AppearanceController
    });

    function AppearanceController(AppearanceService, $rootScope) {
        var ctrl = this;
        ctrl.preferences = AppearanceService.getPreferences();
        ctrl.saving = false;
        ctrl.message = '';
        ctrl.messageType = '';
        ctrl.themeOptions = [
            { value: 'dark', label: 'Dark', detail: 'The familiar EquityLens navy workspace.' },
            { value: 'black', label: 'Black Dark', detail: 'A deep black interface with high contrast.' },
            { value: 'light', label: 'Light', detail: 'A bright workspace with clear contrast.' },
            { value: 'system', label: 'System', detail: 'Follow your device appearance automatically.' }
        ];
        ctrl.accentOptions = [
            { value: 'emerald', label: 'Emerald Green', color: '#10b981' },
            { value: 'blue', label: 'Ocean Blue', color: '#2d8cf0' },
            { value: 'purple', label: 'Purple', color: '#8b5cf6' },
            { value: 'orange', label: 'Orange', color: '#f97316' },
            { value: 'cyan', label: 'Cyan', color: '#06b6d4' }
        ];
        ctrl.accentLabel = function () {
            var selected = ctrl.accentOptions.find(function (option) { return option.value === ctrl.preferences.accentColor; });
            return selected ? selected.label : 'Ocean Blue';
        };

        var unwatch = $rootScope.$on('appearance:changed', function (_event, value) {
            ctrl.preferences = value;
        });
        ctrl.$onDestroy = unwatch;

        ctrl.selectMode = function (mode) {
            ctrl.update({ themeMode: mode, accentColor: ctrl.preferences.accentColor });
        };
        ctrl.selectAccent = function (accent) {
            ctrl.update({ themeMode: ctrl.preferences.themeMode, accentColor: accent });
        };
        ctrl.restoreDefaults = function () { ctrl.update(AppearanceService.defaults(), true); };

        ctrl.update = function (value, reset) {
            ctrl.message = '';
            ctrl.messageType = '';
            ctrl.preferences = value;
            ctrl.saving = true;
            AppearanceService.save(value).then(function (result) {
                ctrl.preferences = result.preferences;
                ctrl.message = result.localOnly
                    ? 'Appearance saved on this device. Sign in to sync it to your account.'
                    : (reset ? 'Default appearance restored and saved.' : 'Appearance saved to your account.');
                ctrl.messageType = 'success';
            }).catch(function () {
                ctrl.message = 'Appearance applied and saved on this device, but account sync is unavailable.';
                ctrl.messageType = 'error';
            }).finally(function () { ctrl.saving = false; });
        };
    }

    AppearanceController.$inject = ['AppearanceService', '$rootScope'];
})();

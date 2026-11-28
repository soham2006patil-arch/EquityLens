(function () {
    'use strict';

    angular.module('equityLens')
        .component('companyFundamentals', {
            bindings: {
                symbol: '<'
            },
            templateUrl: 'app/components/fundamentals/fundamentals.template.html',
            controller: FundamentalsController
        });

    function FundamentalsController(ApiService, $routeParams) {
        var ctrl = this;
        ctrl.activeStatement = 'income'; // 'income', 'balance', 'cashflow', 'earnings'
        ctrl.periodType = 'annual'; // 'annual', 'quarterly'
        ctrl.loading = true;
        ctrl.error = null;

        ctrl.overview = null;
        ctrl.incomeData = null;
        ctrl.balanceData = null;
        ctrl.cashflowData = null;
        ctrl.earningsData = null;

        ctrl.$onInit = function () {
            ctrl.currentSymbol = ctrl.symbol || $routeParams.symbol || 'IBM';
            ctrl.loadFundamentals();
        };

        ctrl.$onChanges = function (changes) {
            if (changes.symbol && changes.symbol.currentValue) {
                ctrl.currentSymbol = changes.symbol.currentValue;
                ctrl.loadFundamentals();
            }
        };

        ctrl.loadFundamentals = function () {
            ctrl.loading = true;
            ctrl.error = null;

            Promise.all([
                ApiService.getOverview(ctrl.currentSymbol),
                ApiService.getIncomeStatement(ctrl.currentSymbol),
                ApiService.getBalanceSheet(ctrl.currentSymbol),
                ApiService.getCashFlow(ctrl.currentSymbol),
                ApiService.getEarnings(ctrl.currentSymbol)
            ]).then(function (results) {
                ctrl.overview = results[0] || {};
                ctrl.incomeData = results[1] || {};
                ctrl.balanceData = results[2] || {};
                ctrl.cashflowData = results[3] || {};
                ctrl.earningsData = results[4] || {};
                ctrl.loading = false;
            }).catch(function (err) {
                console.error('Failed to load fundamentals', err);
                ctrl.error = 'Unable to load fundamentals for ' + ctrl.currentSymbol;
                ctrl.loading = false;
            });
        };

        ctrl.getActiveReports = function () {
            var dataObj;
            if (ctrl.activeStatement === 'income') dataObj = ctrl.incomeData;
            else if (ctrl.activeStatement === 'balance') dataObj = ctrl.balanceData;
            else if (ctrl.activeStatement === 'cashflow') dataObj = ctrl.cashflowData;

            if (!dataObj) return [];

            var reports = (ctrl.periodType === 'annual')
                ? (dataObj.annualReports || [])
                : (dataObj.quarterlyReports || []);

            return reports.slice(0, 5);
        };

        ctrl.getActiveEarnings = function () {
            if (!ctrl.earningsData) return [];
            return (ctrl.periodType === 'annual')
                ? (ctrl.earningsData.annualEarnings || [])
                : (ctrl.earningsData.quarterlyEarnings || []);
        };

        ctrl.displayVal = function (val) {
            if (val === undefined || val === null || val === 'None' || val === '') {
                return 'Unavailable';
            }
            return val;
        };

        ctrl.formatMoney = function (val, currency) {
            if (val === undefined || val === null || val === 'None' || val === '') {
                return 'Unavailable';
            }
            var num = parseFloat(val);
            if (isNaN(num)) return val;
            var curr = currency || ctrl.overview.Currency || ctrl.overview.currency || 'USD';
            if (Math.abs(num) >= 1e12) return curr + ' ' + (num / 1e12).toFixed(2) + 'T';
            if (Math.abs(num) >= 1e9)  return curr + ' ' + (num / 1e9).toFixed(2) + 'B';
            if (Math.abs(num) >= 1e6)  return curr + ' ' + (num / 1e6).toFixed(2) + 'M';
            return curr + ' ' + num.toLocaleString();
        };

        ctrl.formatPercent = function (val) {
            if (val === undefined || val === null || val === 'None' || val === '') {
                return 'Unavailable';
            }
            var num = parseFloat(val);
            if (isNaN(num)) return val;
            return (num * 100).toFixed(2) + '%';
        };
    }

    FundamentalsController.$inject = ['ApiService', '$routeParams'];
})();

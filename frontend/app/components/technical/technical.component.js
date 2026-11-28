(function () {
    'use strict';

    angular.module('equityLens')
        .component('technicalAnalysis', {
            bindings: {
                symbol: '<',
                prices: '<'
            },
            templateUrl: 'app/components/technical/technical.template.html?v=2',
            controller: TechnicalAnalysisController
        });

    function TechnicalAnalysisController(ApiService, SettingsService, $routeParams, $timeout, $rootScope) {
        var ctrl = this;
        ctrl.loading = true;
        ctrl.error = null;

        // Indicator parameters
        ctrl.smaPeriod = 20;
        ctrl.emaPeriod = 20;
        ctrl.rsiPeriod = 14;
        ctrl.volatilityWindow = 20;

        ctrl.indicatorData = null;
        ctrl.selectedIndicators = SettingsService.get().defaultIndicators;
        ctrl.returnsData = null;
        ctrl.volatilityData = null;
        ctrl.drawdownData = null;

        ctrl.rsiChart = null;
        ctrl.macdChart = null;
        var removeAppearanceListener = null;

        ctrl.$onInit = function () {
            removeAppearanceListener = $rootScope.$on('appearance:changed', function () {
                if (ctrl.indicatorData) $timeout(ctrl.renderOscillatorCharts, 0);
            });
            ctrl.removeSettingsListener = SettingsService.onChange(function (settings) {
                var previous = ctrl.selectedIndicators.join(',');
                ctrl.selectedIndicators = settings.defaultIndicators || [];
                if (ctrl.sourcePrices && previous !== ctrl.selectedIndicators.join(',')) ctrl.computeAnalytics(ctrl.sourcePrices);
            });
            ctrl.currentSymbol = ctrl.symbol || $routeParams.symbol || 'IBM';
            if (ctrl.prices && ctrl.prices.length > 0) {
                ctrl.computeAnalytics(ctrl.prices);
            } else {
                ApiService.getDailyTimeSeries(ctrl.currentSymbol, 'compact')
                    .then(function (series) {
                        ctrl.computeAnalytics(series || []);
                    })
                    .catch(function (err) {
                        ctrl.error = 'Failed to load historical prices for technical calculation.';
                        ctrl.loading = false;
                    });
            }
        };

        ctrl.$onChanges = function (changes) {
            if (changes.prices && changes.prices.currentValue && changes.prices.currentValue.length > 0) {
                ctrl.computeAnalytics(changes.prices.currentValue);
            }
        };

        ctrl.$onDestroy = function () {
            if (removeAppearanceListener) removeAppearanceListener();
            if (ctrl.removeSettingsListener) ctrl.removeSettingsListener();
            if (ctrl.rsiChart) try { ctrl.rsiChart.destroy(); } catch (e) {}
            if (ctrl.macdChart) try { ctrl.macdChart.destroy(); } catch (e) {}
        };

        ctrl.computeAnalytics = function (prices) {
            if (!prices || prices.length < 5) {
                ctrl.error = 'Insufficient price history for technical calculations.';
                ctrl.loading = false;
                return;
            }

            ctrl.loading = true;
            ctrl.error = null;
            ctrl.sourcePrices = prices;

            var cleanPrices = prices.map(function (p) {
                return {
                    date: p.date,
                    open: parseFloat(p.open),
                    high: parseFloat(p.high),
                    low: parseFloat(p.low),
                    close: parseFloat(p.close),
                    volume: parseInt(p.volume || 0)
                };
            });

            Promise.all([
                ApiService.getIndicators(cleanPrices, (ctrl.selectedIndicators.length ? ctrl.selectedIndicators : ['sma']).concat(['bollinger']), {
                    smaPeriod: ctrl.smaPeriod,
                    emaPeriod: ctrl.emaPeriod,
                    rsiPeriod: ctrl.rsiPeriod
                }),
                ApiService.getReturns(cleanPrices),
                ApiService.getVolatility(cleanPrices, ctrl.volatilityWindow),
                ApiService.getDrawdown(cleanPrices)
            ]).then(function (results) {
                ctrl.indicatorData = results[0];
                ctrl.returnsData = results[1];
                ctrl.volatilityData = results[2];
                ctrl.drawdownData = results[3];
                ctrl.loading = false;

                $timeout(function () {
                    ctrl.renderOscillatorCharts();
                }, 50);
            }).catch(function (err) {
                console.error('FastAPI calculation error', err);
                ctrl.error = 'FastAPI analytics engine calculation failed. Please check Python backend status.';
                ctrl.loading = false;
            });
        };

        ctrl.isIndicatorSelected = function (name) { return ctrl.selectedIndicators.indexOf(name) >= 0; };

        ctrl.renderOscillatorCharts = function () {
            if (!window.Chart || !ctrl.indicatorData) return;

            var styles = window.getComputedStyle(document.documentElement);
            var token = function (name) { return styles.getPropertyValue(name).trim(); };
            var accent = token('--accent-primary');
            var accentRgb = token('--accent-rgb');
            var textSecondary = token('--text-secondary');
            var grid = token('--border-subtle');
            var positiveRgb = token('--positive-rgb');
            var negativeRgb = token('--negative-rgb');

            var dates = ctrl.indicatorData.dates || [];
            var sliceLen = Math.min(60, dates.length);
            var chartDates = dates.slice(dates.length - sliceLen);

            // 1. RSI Chart
            var rsiCtx = document.getElementById('rsi-chart-canvas');
            if (rsiCtx) {
                if (ctrl.rsiChart) try { ctrl.rsiChart.destroy(); } catch (e) {}
                var rsiValues = (ctrl.indicatorData.rsi || []).slice(dates.length - sliceLen);

                ctrl.rsiChart = new window.Chart(rsiCtx, {
                    type: 'line',
                    data: {
                        labels: chartDates,
                        datasets: [
                            {
                                label: 'RSI (' + ctrl.rsiPeriod + ')',
                                data: rsiValues,
                                borderColor: accent,
                                backgroundColor: 'rgba(' + accentRgb + ', 0.1)',
                                borderWidth: 2,
                                pointRadius: 0,
                                tension: 0.1,
                                fill: true
                            }
                        ]
                    },
                    options: {
                        responsive: true,
                        maintainAspectRatio: false,
                        plugins: {
                            legend: { display: false }
                        },
                        scales: {
                            x: {
                                grid: { color: grid },
                                ticks: { color: textSecondary, maxTicksLimit: 8 }
                            },
                            y: {
                                min: 0,
                                max: 100,
                                grid: { color: grid },
                                ticks: { color: textSecondary, stepSize: 20 }
                            }
                        }
                    }
                });
            }

            // 2. MACD Chart
            var macdCtx = document.getElementById('macd-chart-canvas');
            if (macdCtx && ctrl.indicatorData.macd) {
                if (ctrl.macdChart) try { ctrl.macdChart.destroy(); } catch (e) {}

                var macdData = ctrl.indicatorData.macd;
                var macdLine = (macdData.macd || []).slice(dates.length - sliceLen);
                var signalLine = (macdData.signal || []).slice(dates.length - sliceLen);
                var histogram = (macdData.histogram || []).slice(dates.length - sliceLen);

                ctrl.macdChart = new window.Chart(macdCtx, {
                    type: 'bar',
                    data: {
                        labels: chartDates,
                        datasets: [
                            {
                                type: 'line',
                                label: 'MACD (12,26)',
                                data: macdLine,
                                borderColor: accent,
                                borderWidth: 2,
                                pointRadius: 0,
                                fill: false
                            },
                            {
                                type: 'line',
                                label: 'Signal (9)',
                                data: signalLine,
                                borderColor: token('--warning'),
                                borderWidth: 1.5,
                                pointRadius: 0,
                                borderDash: [4, 4],
                                fill: false
                            },
                            {
                                type: 'bar',
                                label: 'Histogram',
                                data: histogram,
                                backgroundColor: histogram.map(function (v) {
                                    return (v >= 0) ? 'rgba(' + positiveRgb + ', 0.6)' : 'rgba(' + negativeRgb + ', 0.6)';
                                })
                            }
                        ]
                    },
                    options: {
                        responsive: true,
                        maintainAspectRatio: false,
                        plugins: {
                            legend: {
                                labels: { color: textSecondary, font: { size: 11 } }
                            }
                        },
                        scales: {
                            x: {
                                grid: { color: grid },
                                ticks: { color: textSecondary, maxTicksLimit: 8 }
                            },
                            y: {
                                grid: { color: grid },
                                ticks: { color: textSecondary }
                            }
                        }
                    }
                });
            }
        };

        ctrl.getLatest = function (arr) {
            if (!arr || arr.length === 0) return 'N/A';
            for (var i = arr.length - 1; i >= 0; i--) {
                if (arr[i] !== null && arr[i] !== undefined) {
                    return arr[i];
                }
            }
            return 'N/A';
        };

        ctrl.formatPct = function (val) {
            if (val === null || val === undefined) return 'N/A';
            return (val * 100).toFixed(2) + '%';
        };
    }

    TechnicalAnalysisController.$inject = ['ApiService', 'SettingsService', '$routeParams', '$timeout', '$rootScope'];
})();

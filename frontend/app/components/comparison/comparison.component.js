(function () {
    'use strict';

    angular.module('equityLens')
        .component('stockComparison', {
            templateUrl: 'app/components/comparison/comparison.template.html',
            controller: StockComparisonController
        });

    function StockComparisonController(ApiService, $routeParams, $timeout, $rootScope) {
        var ctrl = this;
        ctrl.symbols = [];
        ctrl.symbolInput = '';
        ctrl.loading = false;
        ctrl.error = null;

        ctrl.stockData = {}; // symbol -> { quote, overview, series, returns }
        ctrl.comparisonChart = null;

        var removeAppearanceListener = null;

        ctrl.$onInit = function () {
            removeAppearanceListener = $rootScope.$on('appearance:changed', function () {
                if (ctrl.stockData && Object.keys(ctrl.stockData).length) $timeout(ctrl.renderComparisonChart, 0);
            });
            var s1 = $routeParams.s1 || 'IBM';
            var s2 = $routeParams.s2 || 'SHOP.TRT';

            ctrl.symbols = [s1, s2];
            ctrl.runComparison();
        };

        ctrl.$onDestroy = function () {
            if (removeAppearanceListener) removeAppearanceListener();
            if (ctrl.comparisonChart) try { ctrl.comparisonChart.destroy(); } catch (e) {}
        };

        ctrl.addSymbol = function (sym) {
            var target = (sym || ctrl.symbolInput || '').trim().toUpperCase();
            if (!target) return;
            if (ctrl.symbols.indexOf(target) === -1) {
                if (ctrl.symbols.length >= 4) {
                    alert('You can compare a maximum of 4 stocks simultaneously.');
                    return;
                }
                ctrl.symbols.push(target);
                ctrl.symbolInput = '';
                ctrl.runComparison();
            }
        };

        ctrl.removeSymbol = function (sym) {
            ctrl.symbols = ctrl.symbols.filter(function (s) { return s !== sym; });
            delete ctrl.stockData[sym];
            if (ctrl.symbols.length > 0) {
                ctrl.renderComparisonChart();
            } else {
                if (ctrl.comparisonChart) try { ctrl.comparisonChart.destroy(); } catch (e) {}
            }
        };

        ctrl.runComparison = function () {
            if (ctrl.symbols.length === 0) return;
            ctrl.loading = true;
            ctrl.error = null;

            var promises = ctrl.symbols.map(function (sym) {
                return Promise.all([
                    ApiService.getQuote(sym),
                    ApiService.getOverview(sym),
                    ApiService.getDailyTimeSeries(sym, 'compact')
                ]).then(function (res) {
                    var quote = res[0];
                    var overview = res[1];
                    var rawSeries = res[2];
                    var series = Array.isArray(rawSeries)
                        ? rawSeries
                        : (rawSeries && typeof rawSeries === 'object')
                            ? Object.values(rawSeries).filter(function(x) { return x && typeof x === 'object' && x.date; })
                            : [];

                    // Compute returns via FastAPI
                    return ApiService.getReturns(series.map(function (p) {
                        return { date: p.date, open: p.open, high: p.high, low: p.low, close: p.close };
                    })).then(function (ret) {
                        ctrl.stockData[sym] = {
                            quote: quote,
                            overview: overview,
                            series: series,
                            returns: ret
                        };
                    });
                });
            });

            Promise.all(promises).then(function () {
                ctrl.loading = false;
                $timeout(function () {
                    ctrl.renderComparisonChart();
                }, 50);
            }).catch(function (err) {
                console.error('Comparison load error', err);
                ctrl.error = 'Failed to load comparison data. Please check symbol validity.';
                ctrl.loading = false;
            });
        };

        ctrl.renderComparisonChart = function () {
            var ctx = document.getElementById('comparison-chart-canvas');
            if (!ctx || !window.Chart) return;

            var styles = window.getComputedStyle(document.documentElement);
            var token = function (name) { return styles.getPropertyValue(name).trim(); };
            var chartColors = [token('--accent-primary'), token('--positive'), token('--warning'), token('--negative')];
            var textSecondary = token('--text-secondary');
            var grid = token('--border-subtle');

            if (ctrl.comparisonChart) try { ctrl.comparisonChart.destroy(); } catch (e) {}

            // Find common date range
            var datasets = [];
            var allLabels = [];

            ctrl.symbols.forEach(function (sym, idx) {
                var entry = ctrl.stockData[sym];
                if (!entry || !entry.returns) return;

                var dates = entry.returns.dates || [];
                var cumReturns = entry.returns.cumulative_returns || [];

                if (dates.length > allLabels.length) {
                    allLabels = dates.slice(dates.length - 60);
                }

                var sliceReturns = cumReturns.slice(cumReturns.length - 60).map(function (r) {
                    return r !== null ? (r * 100).toFixed(2) : 0;
                });

                datasets.push({
                    label: sym + ' Cumulative Return (%)',
                    data: sliceReturns,
                    borderColor: chartColors[idx % chartColors.length],
                    backgroundColor: 'transparent',
                    borderWidth: 2,
                    pointRadius: 0,
                    tension: 0.1
                });
            });

            ctrl.comparisonChart = new window.Chart(ctx, {
                type: 'line',
                data: {
                    labels: allLabels,
                    datasets: datasets
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    interaction: {
                        mode: 'index',
                        intersect: false
                    },
                    plugins: {
                        legend: {
                            labels: { color: token('--text-heading'), font: { size: 12 } }
                        },
                        tooltip: {
                            callbacks: {
                                label: function (context) {
                                    return context.dataset.label + ': ' + context.parsed.y + '%';
                                }
                            }
                        }
                    },
                    scales: {
                        x: {
                            grid: { color: grid },
                            ticks: { color: textSecondary, maxTicksLimit: 10 }
                        },
                        y: {
                            grid: { color: grid },
                            ticks: {
                                color: textSecondary,
                                callback: function (val) { return val + '%'; }
                            }
                        }
                    }
                }
            });
        };

        ctrl.displayVal = function (val) {
            if (val === undefined || val === null || val === 'None' || val === '') return 'Unavailable';
            return val;
        };

        ctrl.formatMoney = function (val, sym) {
            if (val === undefined || val === null || val === 'None' || val === '') return 'Unavailable';
            var num = parseFloat(val);
            if (isNaN(num)) return val;
            var ov = ctrl.stockData[sym] && ctrl.stockData[sym].overview;
            var curr = (ov && (ov.Currency || ov.currency)) || 'USD';

            if (Math.abs(num) >= 1e12) return curr + ' ' + (num / 1e12).toFixed(2) + 'T';
            if (Math.abs(num) >= 1e9)  return curr + ' ' + (num / 1e9).toFixed(2) + 'B';
            if (Math.abs(num) >= 1e6)  return curr + ' ' + (num / 1e6).toFixed(2) + 'M';
            return curr + ' ' + num.toLocaleString();
        };

        ctrl.formatPercent = function (val) {
            if (val === undefined || val === null || val === 'None' || val === '') return 'Unavailable';
            var num = parseFloat(val);
            if (isNaN(num)) return val;
            return (num * 100).toFixed(2) + '%';
        };
    }

    StockComparisonController.$inject = ['ApiService', '$routeParams', '$timeout', '$rootScope'];
})();

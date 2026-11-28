(function () {
    'use strict';

    angular.module('equityLens')
        .component('stockDetail', {
            templateUrl: 'app/components/stock-detail/stock-detail.template.html?v=2',
            controller: StockDetailController
        });

    function StockDetailController($routeParams, ApiService, WatchlistService, SettingsService, $timeout, $element, $rootScope) {
        var ctrl = this;
        ctrl.symbol = $routeParams.symbol ? decodeURIComponent($routeParams.symbol).trim() : 'IBM';
        ctrl.loading = true;
        ctrl.error = null;
        ctrl.activeTab = 'chart'; // 'chart', 'fundamentals', 'technical'
        ctrl.chartPreferences = SettingsService.get();
        ctrl.selectedRange = ctrl.chartPreferences.defaultTimeRange;
        ctrl.rangeMessage = '';

        ctrl.quote = null;
        ctrl.overview = null;
        ctrl.timeSeries = [];
        ctrl.chartInstance = null;
        ctrl.candleSeries = null;
        ctrl.volumeSeries = null;
        var chartResizeObserver = null;
        var removeAppearanceListener = null;

        ctrl.$onInit = function () {
            removeAppearanceListener = $rootScope.$on('appearance:changed', function () {
                if (ctrl.activeTab === 'chart') $timeout(ctrl.renderChart, 0);
            });
            ctrl.removeSettingsListener = SettingsService.onChange(function (settings) {
                var previousRange = ctrl.selectedRange;
                ctrl.chartPreferences = settings;
                ctrl.selectedRange = settings.defaultTimeRange;
                if (previousRange !== ctrl.selectedRange && ['6M', '1Y', 'ALL'].indexOf(ctrl.selectedRange) >= 0 && ctrl.timeSeries.length < 130) {
                    ApiService.getDailyTimeSeries(ctrl.symbol, 'full').then(function (series) {
                        ctrl.timeSeries = Array.isArray(series) ? series : Object.values(series || {}).filter(function (item) { return item && item.date; });
                        $timeout(ctrl.renderChart, 0);
                    }).catch(function () { ctrl.rangeMessage = 'The provider could not supply the selected history range. Showing the available data.'; });
                } else if (ctrl.activeTab === 'chart') {
                    $timeout(ctrl.renderChart, 0);
                }
            });
            ctrl.loadStockData();
        };

        ctrl.$onDestroy = function () {
            if (removeAppearanceListener) removeAppearanceListener();
            if (ctrl.removeSettingsListener) ctrl.removeSettingsListener();
            if (chartResizeObserver) {
                try { chartResizeObserver.disconnect(); } catch (e) {}
                chartResizeObserver = null;
            }
            if (ctrl.chartInstance) {
                try { ctrl.chartInstance.remove(); } catch (e) {}
                ctrl.chartInstance = null;
            }
        };

        ctrl.loadStockData = function () {
            ctrl.loading = true;
            ctrl.error = null;

            Promise.all([
                ApiService.getQuote(ctrl.symbol),
                ApiService.getOverview(ctrl.symbol),
                ApiService.getDailyTimeSeries(ctrl.symbol, ['6M', '1Y', 'ALL'].indexOf(ctrl.selectedRange) >= 0 ? 'full' : 'compact')
            ]).then(function (results) {
                ctrl.quote = results[0];
                ctrl.overview = results[1];
                var rawSeries = results[2];
                if (Array.isArray(rawSeries)) {
                    ctrl.timeSeries = rawSeries;
                } else if (rawSeries && typeof rawSeries === 'object') {
                    ctrl.timeSeries = Object.values(rawSeries).filter(function(x) { return x && typeof x === 'object' && x.date; });
                } else {
                    ctrl.timeSeries = [];
                }

                // Track recently viewed in localStorage
                WatchlistService.addRecentlyViewed({
                    symbol: ctrl.symbol,
                    name: (ctrl.overview && ctrl.overview.name) || (ctrl.overview && ctrl.overview.Name) || ctrl.symbol,
                    exchange: (ctrl.overview && ctrl.overview.exchange) || (ctrl.overview && ctrl.overview.Exchange) || 'GLOBAL'
                });

                ctrl.loading = false;
                $timeout(function () {
                    ctrl.renderChart();
                }, 100);
            }).catch(function (err) {
                console.error('Failed to load stock data', err);
                ctrl.error = 'Failed to load data for ' + ctrl.symbol + '. Please verify the symbol or try again.';
                ctrl.loading = false;
            });
        };

        ctrl.switchTab = function (tab) {
            ctrl.activeTab = tab;
            if (tab === 'chart') {
                $timeout(function () {
                    ctrl.renderChart();
                }, 100);
            }
        };

        ctrl.setRange = function (range) {
            ctrl.selectedRange = range;
            ctrl.renderChart();
        };

        ctrl.filterSeriesByRange = function (series, range) {
            if (!series) return [];
            if (!Array.isArray(series)) {
                if (typeof series === 'object') {
                    series = Object.values(series).filter(function(x) { return x && typeof x === 'object' && x.date; });
                } else {
                    return [];
                }
            }
            if (series.length === 0) return [];
            var count = series.length;
            if (range === '1M') count = 22;
            else if (range === '3M') count = 65;
            else if (range === '6M') count = 130;
            else if (range === '1Y') count = 250;
            else if (range === 'ALL') count = series.length;

            return series.slice(Math.max(0, series.length - count));
        };

        ctrl.renderChart = function () {
            var container = document.getElementById('tv-chart-container');
            if (!container || !window.LightweightCharts) {
                // Retry if container not yet attached to DOM
                $timeout(function () {
                    var retryContainer = document.getElementById('tv-chart-container');
                    if (retryContainer && !ctrl.chartInstance) {
                        ctrl.renderChart();
                    }
                }, 150);
                return;
            }

            // Clean up previous observer & chart
            if (chartResizeObserver) {
                try { chartResizeObserver.disconnect(); } catch (e) {}
                chartResizeObserver = null;
            }
            if (ctrl.chartInstance) {
                try { ctrl.chartInstance.remove(); } catch (e) {}
                ctrl.chartInstance = null;
            }

            // Clear container DOM
            container.innerHTML = '';

            var chartWidth = container.clientWidth > 0 ? container.clientWidth : 800;
            var chartHeight = 420;
            var styles = window.getComputedStyle(document.documentElement);
            var chartToken = function (name) { return styles.getPropertyValue(name).trim(); };
            var positive = chartToken('--positive');
            var negative = chartToken('--negative');
            var positiveRgb = chartToken('--positive-rgb');
            var negativeRgb = chartToken('--negative-rgb');

            var chart = window.LightweightCharts.createChart(container, {
                width: chartWidth,
                height: chartHeight,
                layout: {
                    background: { color: chartToken('--bg-card') },
                    textColor: chartToken('--text-secondary')
                },
                grid: {
                    vertLines: { color: ctrl.chartPreferences.showGridlines ? chartToken('--border-subtle') : 'transparent' },
                    horzLines: { color: ctrl.chartPreferences.showGridlines ? chartToken('--border-subtle') : 'transparent' }
                },
                crosshair: {
                    mode: 1
                },
                rightPriceScale: {
                    borderColor: chartToken('--border-subtle'),
                    scaleMargins: {
                        top: 0.1,
                        bottom: 0.25
                    }
                },
                timeScale: {
                    borderColor: chartToken('--border-subtle'),
                    timeVisible: false
                }
            });

            ctrl.chartInstance = chart;

            var filtered = ctrl.filterSeriesByRange(ctrl.timeSeries, ctrl.selectedRange);
            var needed = { '1M': 22, '3M': 65, '6M': 130, '1Y': 250 }[ctrl.selectedRange];
            ctrl.rangeMessage = needed && filtered.length < needed
                ? 'The provider returned ' + filtered.length + ' trading days; showing all available data for this range.' : '';

            var priceSeries;
            if (ctrl.chartPreferences.defaultChartType === 'line') {
                priceSeries = chart.addLineSeries({ color: chartToken('--accent-primary'), lineWidth: 2 });
                priceSeries.setData(filtered.map(function (d) { return { time: d.date, value: parseFloat(d.close) }; }));
            } else {
                priceSeries = chart.addCandlestickSeries({
                    upColor: positive, downColor: negative, borderVisible: true,
                    borderUpColor: positive, borderDownColor: negative, wickUpColor: positive, wickDownColor: negative
                });
                priceSeries.setData(filtered.map(function (d) {
                    var o = parseFloat(d.open), c = parseFloat(d.close);
                    return { time: d.date, open: o, high: Math.max(parseFloat(d.high), Math.max(o, c)), low: Math.min(parseFloat(d.low), Math.min(o, c)), close: c };
                }));
            }

            // Volume Series on dedicated volume scale
            if (ctrl.chartPreferences.showVolume) {
                chart.priceScale('volume').applyOptions({ scaleMargins: { top: 0.8, bottom: 0 } });
                var volumeSeries = chart.addHistogramSeries({ color: chartToken('--accent-primary'), priceFormat: { type: 'volume' }, priceScaleId: 'volume' });
                volumeSeries.setData(filtered.map(function (d) {
                    var o = parseFloat(d.open), c = parseFloat(d.close);
                    return { time: d.date, value: parseInt(d.volume || 0), color: c >= o ? 'rgba(' + positiveRgb + ', 0.4)' : 'rgba(' + negativeRgb + ', 0.4)' };
                }));
            }
            chart.timeScale().fitContent();

            // Responsive auto-resizing with ResizeObserver
            if (window.ResizeObserver) {
                chartResizeObserver = new ResizeObserver(function (entries) {
                    if (!entries || entries.length === 0 || !ctrl.chartInstance) return;
                    var w = entries[0].contentRect.width;
                    if (w > 0) {
                        try {
                            ctrl.chartInstance.applyOptions({ width: Math.floor(w) });
                        } catch (e) {}
                    }
                });
                chartResizeObserver.observe(container);
            }
        };

        ctrl.toggleWatchlist = function () {
            if (ctrl.isInWatchlist()) {
                WatchlistService.removeStock(ctrl.symbol);
            } else {
                WatchlistService.addStock({
                    symbol: ctrl.symbol,
                    name: (ctrl.overview && (ctrl.overview.name || ctrl.overview.Name)) || ctrl.symbol,
                    exchange: (ctrl.overview && (ctrl.overview.exchange || ctrl.overview.Exchange)) || 'GLOBAL',
                    country: (ctrl.overview && (ctrl.overview.country || ctrl.overview.Country)) || 'Global',
                    currency: (ctrl.overview && (ctrl.overview.currency || ctrl.overview.Currency)) || 'USD'
                });
            }
        };

        ctrl.isInWatchlist = function () {
            return WatchlistService.isInWatchlist(ctrl.symbol);
        };

        ctrl.isPositive = function (val) {
            if (!val) return false;
            var num = parseFloat(val.toString().replace('%', ''));
            return num >= 0;
        };

        ctrl.getCompanyName = function () {
            return (ctrl.overview && (ctrl.overview.name || ctrl.overview.Name)) || ctrl.symbol;
        };

        ctrl.getExchange = function () {
            return (ctrl.overview && (ctrl.overview.exchange || ctrl.overview.Exchange)) || 'GLOBAL';
        };

        ctrl.getCountry = function () {
            return (ctrl.overview && (ctrl.overview.country || ctrl.overview.Country)) || 'Global';
        };

        ctrl.getCurrency = function () {
            return (ctrl.overview && (ctrl.overview.currency || ctrl.overview.Currency)) || 'USD';
        };
    }

    StockDetailController.$inject = ['$routeParams', 'ApiService', 'WatchlistService', 'SettingsService', '$timeout', '$element', '$rootScope'];
})();

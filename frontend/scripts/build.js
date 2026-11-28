'use strict';
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const out = path.join(root, 'dist');
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(path.join(out, 'vendor'), { recursive: true });
for (const entry of ['index.html', 'app', 'assets']) {
    fs.cpSync(path.join(root, entry), path.join(out, entry), { recursive: true });
}
const vendors = {
    'angular/angular.min.js': 'angular.min.js',
    'angular-route/angular-route.min.js': 'angular-route.min.js',
    'angular-animate/angular-animate.min.js': 'angular-animate.min.js',
    'lightweight-charts/dist/lightweight-charts.standalone.production.js': 'lightweight-charts.standalone.production.js',
    'chart.js/dist/chart.umd.js': 'chart.umd.js'
};
for (const [source, target] of Object.entries(vendors)) {
    fs.copyFileSync(path.join(root, 'node_modules', source), path.join(out, 'vendor', target));
}
console.log('Built frontend/dist with application assets and pinned vendor libraries.');

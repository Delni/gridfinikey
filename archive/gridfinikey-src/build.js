// Assemble gridfinikey/index.html (+ locales, og-image) and gridfinikey-standalone.html
// Usage: SITE_URL=https://example.com/gridfinikey/ node build.js [outDir]
var fs = require('fs'),
  path = require('path');
var SITE_URL = process.env.SITE_URL || ''; // build constant: absolute base URL for social previews
var out = path.resolve(process.argv[2] || path.join(__dirname, '..'));
var rd = function (f) {
  return fs.readFileSync(path.join(__dirname, f), 'utf8');
};
var base = SITE_URL ? SITE_URL.replace(/\/?$/, '/') : '';
var T = 'Gridfinikey',
  D = 'Gridfinity bins for keycaps, designed in your browser.',
  A = 'Top view of a Gridfinity bin with keycap pockets, Cherry MX posts and label recesses';
var meta = [
  '<meta name="description" content="' + D + '">',
  '<meta property="og:type" content="website">',
  '<meta property="og:site_name" content="' + T + '">',
  '<meta property="og:title" content="' + T + '">',
  '<meta property="og:description" content="' + D + '">',
  base ? '<meta property="og:url" content="' + base + '">' : '',
  '<meta property="og:image" content="' + base + 'og-image.png">',
  '<meta property="og:image:width" content="1200">',
  '<meta property="og:image:height" content="630">',
  '<meta property="og:image:alt" content="' + A + '">',
  '<meta name="twitter:card" content="summary_large_image">',
  '<meta name="twitter:title" content="' + T + '">',
  '<meta name="twitter:description" content="' + D + '">',
  '<meta name="twitter:image" content="' + base + 'og-image.png">',
]
  .filter(Boolean)
  .join('\n');
var page = rd('page.html')
  .replace('<!--STYLE-->', function () {
    return '<style>\n' + rd('style.css') + '</style>';
  })
  .replace(/<meta name="description"[^>]*>\n?/, '')
  .replace('<!--META-->', meta);
var core = '<script id="gk">\n' + rd('core.js') + '</script>',
  app = '<script id="app">\n' + rd('app.js') + '</script>';
var locs = {};
fs.readdirSync(path.join(__dirname, 'locales')).forEach(function (f) {
  locs[f.replace('.json', '')] = JSON.parse(rd('locales/' + f));
});
var dir = path.join(out, 'gridfinikey');
fs.mkdirSync(path.join(dir, 'locales'), { recursive: true });
fs.writeFileSync(
  path.join(dir, 'index.html'),
  page
    .replace('<!--CORE-->', function () {
      return core;
    })
    .replace('<!--APP-->', function () {
      return app;
    }),
);
Object.keys(locs).forEach(function (l) {
  fs.writeFileSync(path.join(dir, 'locales', l + '.json'), JSON.stringify(locs[l], null, 1));
});
if (fs.existsSync(path.join(__dirname, 'og-image.png')))
  fs.copyFileSync(path.join(__dirname, 'og-image.png'), path.join(dir, 'og-image.png'));
var inl =
  '<script>window.GK_LOCALES=' + JSON.stringify(locs).replace(/<\//g, '<\\/') + ';</script>\n';
fs.writeFileSync(
  path.join(out, 'gridfinikey-standalone.html'),
  page
    .replace('<!--CORE-->', function () {
      return core;
    })
    .replace('<!--APP-->', function () {
      return inl + app;
    }),
);
console.log(
  'built',
  dir,
  'and gridfinikey-standalone.html',
  base ? '(absolute URLs: ' + base + ')' : '(relative URLs)',
);

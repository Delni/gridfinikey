var GK = require('./core.js');
var S0 = { nx: 3, ny: 2, nh: 1.5, kd: 4.5, clr: 0.5, wall: 2, div: 1.6, aw: 1.17, al: 4, ph: 3.8 };
var k = function (fw, x, y, rot) {
    return { t: 'k', fw: fw, name: 'k', x: x, y: y, rot: rot };
  },
  m = function (x, y, rec) {
    return { t: 'm', fw: 18, rec: rec, name: '1u', x: x, y: y };
  },
  l = function (x, y, rot) {
    return { t: 'l', p: 'plate', w: 36, h: 12, d: 1.5, fit: 0.4, x: x, y: y, rot: rot };
  };
var key = function (p) {
  return p
    .map(function (v) {
      return v.toFixed(3);
    })
    .join(',');
};
function check(name, items, S) {
  var b = GK.build(items, S),
    bad = 0;
  b.shells.forEach(function (sh, si) {
    var E = {},
      vol = 0;
    sh.forEach(function (t) {
      var a = t[0],
        b2 = t[1],
        c = t[2];
      var cr = [
        (b2[1] - a[1]) * (c[2] - a[2]) - (b2[2] - a[2]) * (c[1] - a[1]),
        (b2[2] - a[2]) * (c[0] - a[0]) - (b2[0] - a[0]) * (c[2] - a[2]),
        (b2[0] - a[0]) * (c[1] - a[1]) - (b2[1] - a[1]) * (c[0] - a[0]),
      ];
      if (Math.hypot(cr[0], cr[1], cr[2]) < 1e-9) {
        bad++;
        console.log(name, 'degenerate', si);
      }
      vol +=
        (a[0] * (b2[1] * c[2] - b2[2] * c[1]) -
          a[1] * (b2[0] * c[2] - b2[2] * c[0]) +
          a[2] * (b2[0] * c[1] - b2[1] * c[0])) /
        6;
      [
        [a, b2],
        [b2, c],
        [c, a],
      ].forEach(function (e) {
        var q = key(e[0]) + '>' + key(e[1]);
        E[q] = (E[q] || 0) + 1;
      });
    });
    var nb = 0;
    for (var q in E) {
      var p = q.split('>');
      if (E[q] != 1 || E[p[1] + '>' + p[0]] != 1) {
        if (nb++ < 3) console.log(name, 'shell', si, 'bad edge', q, E[q], E[p[1] + '>' + p[0]]);
      }
    }
    if (nb || vol <= 0) {
      bad++;
      console.log(name, 'shell', si, 'badEdges', nb, 'vol', vol);
    }
  });
  console.log(name, bad ? 'FAIL' : 'ok', b.shells.length + ' shells', b.tris + ' tris');
  return bad;
}
var f = 0;
var RIM = { lid: 'acrylic', rh: 20, pt: 3, pc: 0.2 };
f += check(
  'F rim 1x1',
  [k(18, 20.75, 20.75)],
  Object.assign(
    { nx: 1, ny: 1, nh: 1.5, kd: 4.5, clr: 0.5, wall: 2, div: 1.6, aw: 1.17, al: 4, ph: 3.8 },
    RIM,
  ),
);
f += check(
  'G rim 3x2 mixed',
  [k(118.3, 62.75, 72.25), m(90, 30, 1), l(50, 10, 0)],
  Object.assign({}, S0, RIM),
);
f += check(
  'H rim tall + thick plate',
  [k(18, 20.75, 20.75)],
  Object.assign(
    { nx: 1, ny: 1, nh: 1, kd: 4.5, clr: 0.5, wall: 2, div: 1.6, aw: 1.17, al: 4, ph: 3.8 },
    RIM,
    { pt: 6, rh: 10 },
  ),
);
f += check(
  'J bin lid 3x2',
  [k(118.3, 62.75, 72.25), m(90, 30, 1)],
  Object.assign({}, S0, { lid: 'bin', rh: 20 }),
);
f += check('K bin lid thick wall 1x1', [k(18, 20.75, 20.75)], {
  nx: 1,
  ny: 1,
  nh: 1,
  kd: 4.5,
  clr: 0.5,
  wall: 3,
  div: 1.6,
  aw: 1.17,
  al: 4,
  ph: 3.8,
  lid: 'bin',
  rh: 5,
});
f += check('L sig no magnets 2x1', [k(18, 20.75, 20.75)], {
  nx: 2,
  ny: 1,
  nh: 1.5,
  mag: false,
  kd: 4.5,
  clr: 0.5,
  wall: 2,
  div: 1.6,
  aw: 1.17,
  al: 4,
  ph: 3.8,
});
f += check('M sig off', [k(18, 20.75, 20.75)], {
  nx: 1,
  ny: 1,
  nh: 1.5,
  sig: false,
  kd: 4.5,
  clr: 0.5,
  wall: 2,
  div: 1.6,
  aw: 1.17,
  al: 4,
  ph: 3.8,
});
var ob = GK.build;
GK.build = function (i, S) {
  return GK.plate(S);
};
f += check('I plate (lid) with side grooves', [], Object.assign({}, S0, RIM));
GK.build = ob;
console.log(
  'wall()',
  GK.wall({ wall: 2, rim: true, rt: 3.5 }) === 2 && GK.wall({ wall: 2 }) === 2 ? 'ok' : 'FAIL',
);
f += check('E no magnets', [k(18, 20.75, 20.75), m(20.75, 50, 1)], {
  nx: 1,
  ny: 2,
  nh: 2,
  mag: false,
  kd: 4.5,
  clr: 0.5,
  wall: 2,
  div: 1.6,
  aw: 1.17,
  al: 4,
  ph: 3.8,
});
f += check(
  'A mixed',
  [
    k(118.3, 62.75, 72.25),
    k(27.5, 12, 40, 1),
    l(50, 10, 0),
    m(90, 30, 1),
    m(90, 52, 0),
    k(18, 11.25, 11.25),
  ],
  S0,
);
f += check('B 1x1', [k(18, 20.75, 20.75)], {
  nx: 1,
  ny: 1,
  nh: 1.5,
  kd: 4.5,
  clr: 0.5,
  wall: 2,
  div: 1.6,
  aw: 1.17,
  al: 4,
  ph: 3.8,
});
f += check('C low h clamp', [k(37.1, 40, 40), m(90, 30, 1)], {
  nx: 3,
  ny: 2,
  nh: 1,
  kd: 4.5,
  clr: 0.5,
  wall: 2,
  div: 1.6,
  aw: 1.17,
  al: 4,
  ph: 3.8,
});
f += check('D empty', [], S0);
var ok = GK.valid([k(18, 11.25, 11.25), k(18, 114.25, 72.25)], S0);
console.log('corner valid', ok);
f += ok.every(Boolean) ? 0 : 1;
console.log(f ? 'FAILED' : 'ALL PASS');
process.exit(f ? 1 : 0);

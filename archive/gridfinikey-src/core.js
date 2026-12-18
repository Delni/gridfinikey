/* Gridfinikey geometry core. No DOM access: used by the browser app and by test.js (Node).
 * GK.build(items, settings) -> closed triangle shells (body, feet, MX posts); GK.stl(shells) -> binary STL.
 * Units are millimetres. Gridfinity pitch 42 mm, bin = 42n - 0.5, base 4.75 mm. */
var GK = (function () {
  var KEYS = [
    [1, 18],
    [1.25, 22.8],
    [1.5, 27.5],
    [1.75, 32.3],
    [2, 37.1],
    [2.25, 41.8],
    [2.75, 51.4],
    [6, 113.55],
    [6.25, 118.3],
    [6.5, 122.85],
  ];
  var r4 = function (v) {
      return Math.round(v * 1e4) / 1e4;
    },
    bin = function (n) {
      return 42 * n - 0.5;
    };
  function size(it, S) {
    var w, h, d;
    if (it.t == 'k') {
      w = it.fw + S.clr;
      h = 18 + S.clr;
      d = S.kd;
    } else if (it.t == 'l') {
      w = it.w + it.fit;
      h = it.h + it.fit;
      d = it.d;
    } else {
      w = it.fw + S.clr;
      h = 18 + S.clr;
      d = it.rec;
    }
    if (it.rot) {
      var q = w;
      w = h;
      h = q;
    }
    return { w: w, h: h, d: d };
  }
  function rect(it, S) {
    var s = size(it, S);
    return { x0: it.x - s.w / 2, x1: it.x + s.w / 2, y0: it.y - s.h / 2, y1: it.y + s.h / 2 };
  }
  function sepr(a, b, d) {
    return Math.max(a.x0 - b.x1, b.x0 - a.x1, a.y0 - b.y1, b.y0 - a.y1) >= d - 1e-3;
  }
  function inside(r, S, W, D) {
    var w = wallEff(S),
      cr = Math.min(w, 1.2),
      e = 1e-3,
      R = 3.75;
    if (r.x0 < w - e || r.x1 > W - w + e || r.y0 < w - e || r.y1 > D - w + e) return false;
    return [
      [r.x0, r.y0],
      [r.x1, r.y0],
      [r.x0, r.y1],
      [r.x1, r.y1],
    ].every(function (p) {
      var cx = p[0] < R ? R : p[0] > W - R ? W - R : null,
        cy = p[1] < R ? R : p[1] > D - R ? D - R : null;
      return cx === null || cy === null || Math.hypot(p[0] - cx, p[1] - cy) <= R - cr + e;
    });
  }
  function valid(items, S) {
    var W = bin(S.nx),
      D = bin(S.ny),
      rs = items.map(function (i) {
        return rect(i, S);
      });
    return rs.map(function (r, i) {
      if (!inside(r, S, W, D)) return false;
      for (var j = 0; j < rs.length; j++) if (j != i && !sepr(r, rs[j], S.div)) return false;
      return true;
    });
  }
  function sub(a, b) {
    return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  }
  function tri(T, a, b, c, n) {
    var u = sub(b, a),
      v = sub(c, a),
      x = u[1] * v[2] - u[2] * v[1],
      y = u[2] * v[0] - u[0] * v[2],
      z = u[0] * v[1] - u[1] * v[0];
    if (x * n[0] + y * n[1] + z * n[2] < 0) T.push([a, c, b]);
    else T.push([a, b, c]);
  }
  function quad(T, a, b, c, d, n) {
    tri(T, a, b, c, n);
    tri(T, a, c, d, n);
  }
  function sl(C, a, b) {
    return C.filter(function (y) {
      return y >= a - 1e-6 && y <= b + 1e-6;
    });
  }
  function zip(T, x0, x1, L, R, z, n) {
    if (L.length < 2 && R.length < 2) return;
    var i = 0,
      j = 0,
      l0 = L[0],
      l1 = L[L.length - 1],
      r0 = R[0],
      r1 = R[R.length - 1];
    while (i < L.length - 1 || j < R.length - 1) {
      var tl = i < L.length - 1 ? (L[i + 1] - l0) / (l1 - l0 || 1) : 9,
        tr = j < R.length - 1 ? (R[j + 1] - r0) / (r1 - r0 || 1) : 9;
      if (tl <= tr) {
        tri(T, [x0, L[i], z], [x1, R[j], z], [x0, L[i + 1], z], n);
        i++;
      } else {
        tri(T, [x0, L[i], z], [x1, R[j], z], [x1, R[j + 1], z], n);
        j++;
      }
    }
  }
  function body(P, W, D, H) {
    var T = [],
      R = 3.75,
      N = 6,
      Bl = [],
      B = [],
      k,
      a,
      Z = 4.75;
    for (k = 0; k <= N; k++) {
      a = ((Math.PI / 2) * k) / N;
      Bl.push([r4(R - R * Math.cos(a)), r4(R - R * Math.sin(a))]);
    }
    B = Bl.concat(
      Bl.slice()
        .reverse()
        .map(function (p) {
          return [r4(W - p[0]), p[1]];
        }),
    );
    var xs = B.map(function (p) {
        return p[0];
      }),
      Yg = [];
    P.forEach(function (p) {
      xs.push(p.x0, p.x1);
      Yg.push(p.y0, p.y1);
    });
    xs = xs
      .filter(function (v, i, s) {
        return s.indexOf(v) == i;
      })
      .sort(function (a, b) {
        return a - b;
      });
    Yg = Yg.filter(function (v, i, s) {
      return s.indexOf(v) == i;
    }).sort(function (a, b) {
      return a - b;
    });
    function lo(x) {
      for (var i = 0; i < B.length - 1; i++)
        if (x <= B[i + 1][0] + 1e-9 && B[i + 1][0] > B[i][0])
          return B[i][1] + ((B[i + 1][1] - B[i][1]) * (x - B[i][0])) / (B[i + 1][0] - B[i][0]);
      return B[0][1];
    }
    var cols = xs.map(function (x) {
      var l = r4(lo(x)),
        h = r4(D - l);
      return {
        x: x,
        l: l,
        h: h,
        ys: [l].concat(
          Yg.filter(function (y) {
            return y > l + 1e-3 && y < h - 1e-3;
          }),
          [h],
        ),
      };
    });
    function wallX(x, ys, z0, z1, n) {
      for (var i = 0; i < ys.length - 1; i++)
        quad(T, [x, ys[i], z0], [x, ys[i + 1], z0], [x, ys[i + 1], z1], [x, ys[i], z1], n);
    }
    for (var i = 0; i < cols.length - 1; i++) {
      var c0 = cols[i],
        c1 = cols[i + 1],
        x0 = c0.x,
        x1 = c1.x;
      var act = P.filter(function (p) {
        return p.x0 <= x0 + 1e-6 && p.x1 >= x1 - 1e-6;
      }).sort(function (a, b) {
        return a.y0 - b.y0;
      });
      zip(T, x0, x1, c0.ys, c1.ys, Z, [0, 0, -1]);
      var aL = c0.l,
        aR = c1.l;
      act.forEach(function (p) {
        zip(T, x0, x1, sl(c0.ys, aL, p.y0), sl(c1.ys, aR, p.y0), H, [0, 0, 1]);
        aL = aR = p.y1;
        zip(T, x0, x1, sl(c0.ys, p.y0, p.y1), sl(c1.ys, p.y0, p.y1), p.f, [0, 0, 1]);
        quad(T, [x0, p.y0, p.f], [x1, p.y0, p.f], [x1, p.y0, H], [x0, p.y0, H], [0, 1, 0]);
        quad(T, [x0, p.y1, p.f], [x1, p.y1, p.f], [x1, p.y1, H], [x0, p.y1, H], [0, -1, 0]);
      });
      zip(T, x0, x1, sl(c0.ys, aL, c0.h), sl(c1.ys, aR, c1.h), H, [0, 0, 1]);
      quad(
        T,
        [x0, c0.l, Z],
        [x1, c1.l, Z],
        [x1, c1.l, H],
        [x0, c0.l, H],
        [c1.l - c0.l, -(x1 - x0), 0],
      );
      quad(
        T,
        [x0, c0.h, Z],
        [x1, c1.h, Z],
        [x1, c1.h, H],
        [x0, c0.h, H],
        [-(c1.h - c0.h), x1 - x0, 0],
      );
    }
    wallX(0, cols[0].ys, Z, H, [-1, 0, 0]);
    wallX(W, cols[cols.length - 1].ys, Z, H, [1, 0, 0]);
    P.forEach(function (p) {
      [
        [p.x0, 1],
        [p.x1, -1],
      ].forEach(function (e) {
        var c = cols[xs.indexOf(e[0])];
        wallX(e[0], sl(c.ys, p.y0, p.y1), p.f, H, [e[1], 0, 0]);
      });
    });
    return T;
  }
  function ear(T, P, n) {
    var V = P.slice(),
      g = 0,
      cr = function (a, b, c) {
        return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
      },
      sm = function (a, b) {
        return Math.abs(a[0] - b[0]) < 1e-9 && Math.abs(a[1] - b[1]) < 1e-9;
      };
    while (V.length > 3 && g++ < 5000) {
      var m = V.length,
        f = false;
      for (var i = 0; i < m && !f; i++) {
        var a = V[(i + m - 1) % m],
          b = V[i],
          c = V[(i + 1) % m];
        if (cr(a, b, c) <= 1e-9) continue;
        var ok = true;
        for (var j = 0; j < m && ok; j++) {
          var q = V[j];
          if (sm(q, a) || sm(q, b) || sm(q, c)) continue;
          if (cr(a, b, q) >= -1e-9 && cr(b, c, q) >= -1e-9 && cr(c, a, q) >= -1e-9) ok = false;
        }
        if (ok) {
          tri(T, a, b, c, n);
          V.splice(i, 1);
          f = true;
        }
      }
      if (!f) break;
    }
    if (V.length == 3) tri(T, V[0], V[1], V[2], n);
  }
  /* 5x7 bitmap font for the base mark (only the glyphs of "Gridfinikey v1.0"). */
  var FONT = {
    G: [' ### ', '#   #', '#    ', '# ###', '#   #', '#   #', ' ### '],
    r: ['     ', '     ', '# ## ', '##  #', '#    ', '#    ', '#    '],
    i: ['  #  ', '     ', ' ##  ', '  #  ', '  #  ', '  #  ', ' ### '],
    d: ['    #', '    #', ' ####', '#   #', '#   #', '#   #', ' ####'],
    f: ['  ## ', ' #  #', ' #   ', '###  ', ' #   ', ' #   ', ' #   '],
    n: ['     ', '     ', '# ## ', '##  #', '#   #', '#   #', '#   #'],
    k: ['#    ', '#    ', '#  # ', '# #  ', '##   ', '# #  ', '#  # '],
    e: ['     ', '     ', ' ### ', '#   #', '#####', '#    ', ' ### '],
    y: ['     ', '     ', '#   #', '#   #', ' ####', '    #', ' ### '],
    v: ['     ', '     ', '#   #', '#   #', '#   #', ' # # ', '  #  '],
    1: ['  #  ', ' ##  ', '  #  ', '  #  ', '  #  ', '  #  ', ' ### '],
    '.': ['     ', '     ', '     ', '     ', '     ', ' ##  ', ' ##  '],
    0: [' ### ', '#   #', '#  ##', '# # #', '##  #', '#   #', ' ### '],
  };
  function box(T, x0, x1, y0, y1, z0, z1) {
    var v = [
      [x0, y0, z0],
      [x1, y0, z0],
      [x1, y1, z0],
      [x0, y1, z0],
      [x0, y0, z1],
      [x1, y0, z1],
      [x1, y1, z1],
      [x0, y1, z1],
    ];
    quad(T, v[0], v[3], v[2], v[1], [0, 0, -1]);
    quad(T, v[4], v[5], v[6], v[7], [0, 0, 1]);
    quad(T, v[0], v[1], v[5], v[4], [0, -1, 0]);
    quad(T, v[2], v[3], v[7], v[6], [0, 1, 0]);
    quad(T, v[1], v[2], v[6], v[5], [1, 0, 0]);
    quad(T, v[3], v[0], v[4], v[7], [-1, 0, 0]);
  }
  /* Engraved letters (0.4 mm deep, pixel 0.4 mm). The recess floor sits at z = 0.4; the bottom layer of each window is
     rebuilt from filler boxes (z 0..0.5) that leave the letter pixels open, so the foot bottom stays flat at z = 0.
     Mirrored in x (reads correctly when the bin is flipped front-to-back). One closed shell per box. */
  function textShells(ex, cx, cy) {
    var p = 0.4,
      runs = [],
      ys = [r4(cy - 9), r4(cy - 2)];
    var wins = [[cx - 14.2, cx + 14.2]];
    [
      ['Gridfinikey', -13.0, cy - 2.4],
      ['v1.0', -13.0, cy - 5.8],
    ].forEach(function (b) {
      for (var g = 0; g < b[0].length; g++)
        for (var r = 0; r < 7; r++) {
          var row = FONT[b[0][g]][r],
            c = 0;
          while (c < 5) {
            if (row[c] != '#') {
              c++;
              continue;
            }
            var e = c;
            while (e < 5 && row[e] == '#') e++;
            var u0 = b[1] + g * 2.4 + c * p,
              u1 = b[1] + g * 2.4 + e * p;
            var y0 = r4(b[2] - (r + 1) * p),
              y1 = r4(b[2] - r * p);
            runs.push([cx - u1, cx - u0, y0, y1]);
            ys.push(y0, y1);
            c = e;
          }
        }
    });
    ys = ys
      .filter(function (v, i, s) {
        return s.indexOf(v) == i;
      })
      .sort(function (a, b) {
        return a - b;
      });
    for (var i = 0; i < ys.length - 1; i++) {
      var ya = ys[i],
        yb = ys[i + 1];
      var iv = runs
        .filter(function (r) {
          return r[2] <= ya + 1e-6 && r[3] >= yb - 1e-6;
        })
        .sort(function (a, b) {
          return a[0] - b[0];
        });
      wins.forEach(function (w) {
        var cur = w[0];
        function fill(a, b) {
          var T2 = [];
          box(T2, a, b, ya, yb, 0, 0.5);
          ex.push(T2);
        }
        iv.forEach(function (r) {
          var a = Math.max(r[0], w[0]),
            z = Math.min(r[1], w[1]);
          if (z <= a) return;
          if (a > cur + 1e-6) fill(cur, a);
          cur = Math.max(cur, z);
        });
        if (cur < w[1] - 1e-6) fill(cur, w[1]);
      });
    }
  }
  /* One foot. mag: magnet holes. ex: array to receive the base-mark shells (null = no mark). With a mark, one 0.4 mm
     recess window (continuous across x = cx) is cut into the lower half of the foot bottom: in the two lower
     quadrants of the cap it is a notch of the polygon, so no ridge is left. */
  function foot(cx, cy, mag, ex) {
    var T = [],
      rg = [
        [35.6, 0.8, 0],
        [37.2, 1.6, 0.8],
        [37.2, 1.6, 2.6],
        [41.5, 3.75, 4.75],
        [41, 3.5, 5],
      ],
      NA = 4;
    var rs = rg.map(function (g) {
      var s = g[0],
        r = g[1],
        pts = [],
        md = [
          [0, s / 2],
          [-s / 2, 0],
          [0, -s / 2],
          [s / 2, 0],
        ];
      for (var c = 0; c < 4; c++) {
        var sx = [1, -1, -1, 1][c],
          sy = [1, 1, -1, -1][c];
        for (var k = 0; k <= NA; k++) {
          var a = (c * Math.PI) / 2 + ((Math.PI / 2) * k) / NA;
          pts.push([
            cx + sx * (s / 2 - r) + r * Math.cos(a),
            cy + sy * (s / 2 - r) + r * Math.sin(a),
            g[2],
          ]);
        }
        pts.push([cx + md[c][0], cy + md[c][1], g[2]]);
      }
      return pts;
    });
    var n = rs[0].length,
      i,
      k;
    for (k = 0; k < 4; k++)
      for (i = 0; i < n; i++) {
        var a = rs[k][i],
          b = rs[k][(i + 1) % n],
          c = rs[k + 1][(i + 1) % n],
          d = rs[k + 1][i];
        var m = [(a[0] + c[0]) / 2 - cx, (a[1] + c[1]) / 2 - cy, 0];
        tri(T, a, b, c, m);
        tri(T, a, c, d, m);
      }
    for (i = 0; i < n; i++) tri(T, [cx, cy, 5], rs[4][i], rs[4][(i + 1) % n], [0, 0, 1]);
    if (!mag && !ex) {
      for (i = 0; i < n; i++) tri(T, [cx, cy, 0], rs[0][i], rs[0][(i + 1) % n], [0, 0, -1]);
      return T;
    }
    var NH = 16,
      HR = 3.25,
      HD = 2.4,
      RD = 0.4,
      C = [cx, cy, 0];
    var wx0 = cx - 14.2,
      wx1 = cx + 14.2,
      wy0 = cy - 9,
      wy1 = cy - 2;
    if (ex) {
      var Wp = [
          [wx0, wy0],
          [cx, wy0],
          [wx1, wy0],
          [wx1, wy1],
          [cx, wy1],
          [wx0, wy1],
        ],
        wc = [cx, (wy0 + wy1) / 2];
      Wp.forEach(function (a, i) {
        var b = Wp[(i + 1) % 6];
        quad(
          T,
          [a[0], a[1], 0],
          [b[0], b[1], 0],
          [b[0], b[1], RD],
          [a[0], a[1], RD],
          [wc[0] - (a[0] + b[0]) / 2, wc[1] - (a[1] + b[1]) / 2, 0],
        );
      });
      quad(T, [wx0, wy0, RD], [cx, wy0, RD], [cx, wy1, RD], [wx0, wy1, RD], [0, 0, -1]);
      quad(T, [cx, wy0, RD], [wx1, wy0, RD], [wx1, wy1, RD], [cx, wy1, RD], [0, 0, -1]);
    }
    for (var q = 0; q < 4; q++) {
      var sx = [1, -1, -1, 1][q],
        sy = [1, 1, -1, -1][q],
        P = [C, rs[0][q ? 6 * q - 1 : 23]],
        ins = [];
      for (k = 0; k < 5; k++) P.push(rs[0][6 * q + k]);
      P.push(rs[0][6 * q + 5]); /* P: C, mid_s, 5 arc points, mid_e -> indices 0..7 */
      if (mag) {
        var hx = cx + 13 * sx,
          hy = cy + 13 * sy,
          hb = [],
          ht = [];
        for (k = 0; k < NH; k++) {
          var a2 = (2 * Math.PI * k) / NH;
          hb.push([hx + HR * Math.cos(a2), hy + HR * Math.sin(a2), 0]);
          ht.push([hx + HR * Math.cos(a2), hy + HR * Math.sin(a2), HD]);
        }
        for (k = 0; k < NH; k++) {
          var k2 = (k + 1) % NH;
          quad(T, hb[k], hb[k2], ht[k2], ht[k], [
            hx - (hb[k][0] + hb[k2][0]) / 2,
            hy - (hb[k][1] + hb[k2][1]) / 2,
            0,
          ]);
          tri(T, [hx, hy, HD], ht[k], ht[k2], [0, 0, -1]);
        }
        /* bridge toward the centre for the upper quadrants; for the lower ones (recess in the way) to the bottom edge */
        var kt =
            q < 2
              ? Math.round(
                  (((Math.atan2(-sy, -sx) + 2 * Math.PI) % (2 * Math.PI)) / (2 * Math.PI)) * NH,
                ) % NH
              : 12,
          path = [];
        for (k = 0; k <= NH; k++) path.push(hb[(((kt - k) % NH) + NH) % NH]);
        ins.push([q < 2 ? 0 : q == 2 ? 6 : 2, path]);
      }
      ins.sort(function (u, v) {
        return v[0] - u[0];
      });
      ins.forEach(function (e) {
        P.splice.apply(P, [e[0] + 1, 0].concat(e[1], [P[e[0]]]));
      });
      if (ex && q == 2) P.push([cx, wy0, 0], [wx0, wy0, 0], [wx0, wy1, 0], [cx, wy1, 0]);
      if (ex && q == 3) P.splice(1, 0, [cx, wy1, 0], [wx1, wy1, 0], [wx1, wy0, 0], [cx, wy0, 0]);
      ear(T, P, [0, 0, -1]);
    }
    if (ex) textShells(ex, cx, cy);
    return T;
  }
  function post(cx, cy, f, S) {
    var T = [],
      l = S.al / 2,
      h = S.aw / 2,
      zb = f - 0.4,
      zt = f + S.ph,
      v = [
        [l, -h],
        [l, h],
        [h, h],
        [h, l],
        [-h, l],
        [-h, h],
        [-l, h],
        [-l, -h],
        [-h, -h],
        [-h, -l],
        [h, -l],
        [h, -h],
      ].map(function (p) {
        return [cx + p[0], cy + p[1]];
      });
    v.forEach(function (p, i) {
      var q = v[(i + 1) % 12];
      quad(
        T,
        [p[0], p[1], zb],
        [q[0], q[1], zb],
        [q[0], q[1], zt],
        [p[0], p[1], zt],
        [q[1] - p[1], -(q[0] - p[0]), 0],
      );
      tri(T, [cx, cy, zb], [p[0], p[1], zb], [q[0], q[1], zb], [0, 0, -1]);
      tri(T, [cx, cy, zt], [p[0], p[1], zt], [q[0], q[1], zt], [0, 0, 1]);
    });
    return T;
  }
  function wallEff(S) {
    return S.wall;
  }
  /* Rounded-rect outline inset by d (corner radius 3.75 - d, as in the Gridfinity spec), same vertex count for every d. */
  function rpoly(d, W, D, z, N) {
    N = N || 6;
    var r = Math.max(3.75 - d, 0.4),
      p = [];
    for (var c = 0; c < 4; c++) {
      var sx = [1, -1, -1, 1][c],
        sy = [1, 1, -1, -1][c];
      for (var k = 0; k <= N; k++) {
        var a = (c * Math.PI) / 2 + ((Math.PI / 2) * k) / N;
        p.push([
          W / 2 + sx * (W / 2 - d - r) + r * Math.cos(a),
          D / 2 + sy * (D / 2 - d - r) + r * Math.sin(a),
          z,
        ]);
      }
    }
    return p;
  }
  /* Closed wall ring. Outer outline fixed; inner outline offset follows prof = [[z, offset], ...] (ascending z). */
  function wring(T, W, D, prof) {
    var O = prof.map(function (p) {
        return rpoly(0, W, D, p[0]);
      }),
      I = prof.map(function (p) {
        return rpoly(p[1], W, D, p[0]);
      });
    var n = O[0].length,
      k = prof.length - 1;
    for (var i = 0; i < n; i++) {
      var j = (i + 1) % n,
        m = [(O[0][i][0] + O[0][j][0]) / 2 - W / 2, (O[0][i][1] + O[0][j][1]) / 2 - D / 2, 0];
      quad(T, O[0][i], O[0][j], O[k][j], O[k][i], m);
      quad(T, I[0][i], I[0][j], O[0][j], O[0][i], [0, 0, -1]);
      quad(T, O[k][i], O[k][j], I[k][j], I[k][i], [0, 0, 1]);
      for (var s = 0; s < k; s++)
        quad(T, I[s][i], I[s][j], I[s + 1][j], I[s + 1][i], [-m[0], -m[1], 0]);
    }
  }
  function lipW(S) {
    return Math.min(0.8, S.wall - 0.8);
  }
  /* Acrylic lid plate alone (for ordering): rounded rectangle following the bin outline, inset by outer lip + clearance. */
  function plateMesh(S) {
    var W = bin(S.nx),
      D = bin(S.ny),
      d = lipW(S) + S.pc,
      t = S.pt,
      T = [];
    var A = rpoly(d, W, D, 0, 12).map(function (p) {
      return [p[0] - d, p[1] - d, 0];
    });
    var B = A.map(function (p) {
        return [p[0], p[1], t];
      }),
      n = A.length;
    var c0 = [(W - 2 * d) / 2, (D - 2 * d) / 2, 0],
      c1 = [c0[0], c0[1], t];
    for (var i = 0; i < n; i++) {
      var j = (i + 1) % n;
      quad(T, A[i], A[j], B[j], B[i], [
        (A[i][0] + A[j][0]) / 2 - c0[0],
        (A[i][1] + A[j][1]) / 2 - c0[1],
        0,
      ]);
      tri(T, c0, A[i], A[j], [0, 0, -1]);
      tri(T, c1, B[i], B[j], [0, 0, 1]);
    }
    return {
      shells: [T],
      x: W - 2 * d,
      y: D - 2 * d,
      t: t,
      r: Math.max(3.75 - d, 0.4),
      tris: T.length,
    };
  }
  function build(items, S) {
    var W = bin(S.nx),
      D = bin(S.ny),
      H = 7 * S.nh,
      maxd = H - 4.75 - 0.8,
      lim = false,
      P = [],
      posts = [],
      sh = [];
    items.forEach(function (it) {
      var r = rect(it, S),
        d = size(it, S).d;
      if (d > maxd) {
        d = maxd;
        lim = true;
      }
      if (d > 1e-6)
        P.push({ x0: r4(r.x0), x1: r4(r.x1), y0: r4(r.y0), y1: r4(r.y1), f: r4(H - d) });
      if (it.t == 'm') posts.push(post(it.x, it.y, H - Math.max(d, 0), S));
    });
    sh.push(body(P, W, D, H));
    for (var i = 0; i < S.nx; i++)
      for (var j = 0; j < S.ny; j++) {
        var ex = i == 0 && j == 0 && S.sig !== false ? [] : null;
        sh.push(
          foot(
            W / 2 + (i - (S.nx - 1) / 2) * 42,
            D / 2 + (j - (S.ny - 1) / 2) * 42,
            S.mag !== false,
            ex,
          ),
        );
        if (ex)
          ex.forEach(function (t) {
            sh.push(t);
          });
      }
    posts.forEach(function (p) {
      sh.push(p);
    });
    var top = H,
      plate = null;
    if (S.lid == 'acrylic') {
      /* Drop-in lid: walls rise to zt; the top has a rebate (ledge + thin outer lip) the plate sits in, standing 1 mm proud. */
      var lw = lipW(S),
        zt = H + Math.max(S.rh, S.pt + 1.5),
        zl = zt - Math.max(S.pt - 1, 0.6);
      var L1 = [],
        L2 = [];
      wring(L1, W, D, [
        [H - 0.3, S.wall],
        [zl, S.wall],
      ]);
      wring(L2, W, D, [
        [zl - 0.2, lw],
        [zt, lw],
      ]);
      sh.push(L1, L2);
      top = zt;
      plate = plateMesh(S);
    } else if (S.lid == 'bin') {
      /* Gridfinity stacking lip (0.7 / 1.8 / 1.9 = 4.4 mm) on top of walls whose top is a multiple of 7 mm. */
      var zw = 7 * Math.ceil((H + S.rh) / 7),
        p1 = Math.max(2.4 - S.wall, 0.05),
        L3 = [];
      wring(L3, W, D, [
        [H - 0.3, S.wall],
        [zw, S.wall],
        [zw + p1, 2.4],
        [zw + 2.5, 2.4],
        [zw + 4.4, 0.5],
      ]);
      sh.push(L3);
      top = zw + 4.4;
    }
    var n = 0;
    sh.forEach(function (s) {
      n += s.length;
    });
    return {
      shells: sh,
      W: W,
      D: D,
      H: H,
      limited: lim,
      maxd: maxd,
      tris: n,
      top: top,
      plate: plate,
    };
  }
  function stl(sh) {
    var n = 0;
    sh.forEach(function (s) {
      n += s.length;
    });
    var b = new ArrayBuffer(84 + 50 * n),
      v = new DataView(b),
      o = 84,
      h = 'Gridfinikey STL',
      i;
    for (i = 0; i < h.length; i++) v.setUint8(i, h.charCodeAt(i));
    v.setUint32(80, n, true);
    sh.forEach(function (s) {
      s.forEach(function (t) {
        var u = sub(t[1], t[0]),
          w = sub(t[2], t[0]),
          nn = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]],
          l = Math.hypot(nn[0], nn[1], nn[2]) || 1;
        for (i = 0; i < 3; i++) v.setFloat32(o + 4 * i, nn[i] / l, true);
        for (var k = 0; k < 3; k++)
          for (i = 0; i < 3; i++) v.setFloat32(o + 12 + 12 * k + 4 * i, t[k][i], true);
        o += 50;
      });
    });
    return b;
  }
  return {
    KEYS: KEYS,
    bin: bin,
    size: size,
    rect: rect,
    sepr: sepr,
    inside: inside,
    valid: valid,
    build: build,
    stl: stl,
    wall: wallEff,
    plate: plateMesh,
  };
})();
if (typeof module != 'undefined') module.exports = GK;

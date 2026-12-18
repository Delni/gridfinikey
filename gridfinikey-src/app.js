/* Gridfinikey UI: state, 2D editor (canvas), selection/alignment tools, 3D preview (three.js), i18n, STL download.
 * Needs core.js (GK) loaded first. Translations live in locales/*.json. */
(function () {
  var L = {},
    LANGS = ['en', 'fr'];
  function loadLang(l, cb) {
    if (L[l]) return cb();
    var g = window.GK_LOCALES;
    if (g && g[l]) {
      L[l] = g[l];
      return cb();
    }
    fetch('locales/' + l + '.json')
      .then(function (r) {
        if (!r.ok) throw 0;
        return r.json();
      })
      .then(function (j) {
        L[l] = j;
        cb();
      })
      .catch(function () {
        if (l != 'en') toast('Language file not found');
        cb();
      });
  }
  var PRE = {
    plate: { n: 'PLATE', w: 36, h: 12, d: 1.5, fit: 0.4 },
    t12: { n: 'TAPE 12', w: 36, h: 12, d: 0.4, fit: 0.5 },
    t9: { n: 'TAPE 9', w: 30, h: 9, d: 0.4, fit: 0.5 },
    custom: { n: 'LABEL', w: 36, h: 12, d: 1, fit: 0.5 },
  };
  var S0 = {
      nx: 3,
      ny: 2,
      nh: 1.5,
      kd: 4.5,
      clr: 0.5,
      wall: 2,
      div: 1.6,
      aw: 1.17,
      al: 4,
      ph: 3.8,
      lid: 'none',
      rh: 20,
      pt: 3,
      pc: 0.2,
    },
    S = JSON.parse(JSON.stringify(S0)),
    items = [],
    sels = [],
    snap = true,
    touched = false,
    lang = 'en';
  function $(i) {
    return document.getElementById(i);
  }
  function sg(k) {
    try {
      return localStorage.getItem(k);
    } catch (e) {
      return null;
    }
  }
  function ss(k, v) {
    try {
      localStorage.setItem(k, v);
    } catch (e) {}
  }
  function t(k, v) {
    var s = (L[lang] && L[lang][k]) || (L.en && L.en[k]) || k;
    if (v) for (var n in v) s = s.replace('{' + n + '}', v[n]);
    return s;
  }
  function tn(k, n) {
    return t(k + '.' + new Intl.PluralRules(lang).select(n), { n: n });
  }
  function fm(v) {
    return (+(+v).toFixed(2)).toLocaleString(lang);
  }
  function dim() {
    return { W: GK.bin(S.nx), D: GK.bin(S.ny), H: 7 * S.nh };
  }
  function nm(it) {
    return it.t == 'l' ? PRE[it.p].n : it.name;
  }
  function spot(it, others) {
    var d = dim();
    for (var rot = 0; rot < 2; rot++) {
      it.rot = rot;
      var z = GK.size(it, S),
        xs = [GK.wall(S)],
        ys = [d.D - GK.wall(S) - z.h],
        v;
      others.forEach(function (o) {
        var q = GK.size(o, S);
        xs.push(o.x + q.w / 2 + S.div, o.x - q.w / 2);
        ys.push(o.y - q.h / 2 - S.div - z.h, o.y + q.h / 2 - z.h);
      });
      for (v = GK.wall(S); v <= d.W; v += 0.5) xs.push(v);
      for (v = d.D - GK.wall(S) - z.h; v >= 0; v -= 0.5) ys.push(v);
      xs = xs
        .map(function (a) {
          return Math.round(a * 1e4) / 1e4;
        })
        .sort(function (a, b) {
          return a - b;
        });
      ys = ys
        .map(function (a) {
          return Math.round(a * 1e4) / 1e4;
        })
        .sort(function (a, b) {
          return b - a;
        });
      for (var j = 0; j < ys.length; j++)
        for (var i = 0; i < xs.length; i++) {
          it.x = xs[i] + z.w / 2;
          it.y = ys[j] + z.h / 2;
          var r = GK.rect(it, S);
          if (
            GK.inside(r, S, d.W, d.D) &&
            others.every(function (o) {
              return GK.sepr(r, GK.rect(o, S), S.div);
            })
          )
            return true;
        }
    }
    return false;
  }
  function mk(a) {
    var p = a.split(':');
    if (p[0] == 'k') {
      var k = GK.KEYS.filter(function (x) {
        return x[0] == +p[1];
      })[0];
      return { t: 'k', fw: k[1], name: k[0] + 'u' };
    }
    if (p[0] == 'l') {
      var q = PRE[p[1]];
      return { t: 'l', p: p[1], w: q.w, h: q.h, d: q.d, fit: q.fit };
    }
    return { t: 'm', fw: 18, rec: 1, name: '1u' };
  }
  function add(a, quiet) {
    var it = mk(a);
    if (spot(it, items)) {
      items.push(it);
      sels = [items.length - 1];
      if (!quiet) changed();
    } else toast(t('noroom', { n: nm(it) }));
  }
  function toast(m) {
    var e = $('toast');
    e.textContent = m;
    e.hidden = false;
    clearTimeout(toast.t);
    toast.t = setTimeout(function () {
      e.hidden = true;
    }, 2600);
  }
  function sample() {
    items = [];
    [
      'k:2.25',
      'k:2',
      'k:1.75',
      'k:1.5',
      'k:1.25',
      'k:1',
      'k:1',
      'k:1',
      'k:2.75',
      'm:',
      'm:',
      'm:',
      'l:plate',
      'l:plate',
    ].forEach(function (a) {
      add(a, true);
    });
    sels = [];
    touched = false;
  }
  function save() {
    ss('gridfinikey.v1', JSON.stringify({ S: S, items: items, snap: snap, touched: touched }));
  }
  function load() {
    try {
      var o = JSON.parse(sg('gridfinikey.v1'));
      if (o && o.items) {
        S = Object.assign({}, S0, o.S);
        items = o.items;
        snap = o.snap !== false;
        touched = !!o.touched;
        items.forEach(function (i) {
          if (i.t == 'l' && !PRE[i.p]) i.p = 'custom';
        });
        return true;
      }
    } catch (e) {}
    return false;
  }
  // ---------- 2D editor
  var cv = $('cv'),
    cx = cv.getContext('2d'),
    sc = 1,
    ox = 0,
    oy = 18,
    drag = null;
  function rr(x, y, w, h, r) {
    cx.beginPath();
    cx.moveTo(x + r, y);
    cx.arcTo(x + w, y, x + w, y + h, r);
    cx.arcTo(x + w, y + h, x, y + h, r);
    cx.arcTo(x, y + h, x, y, r);
    cx.arcTo(x, y, x + w, y, r);
    cx.closePath();
  }
  function draw() {
    var d = dim(),
      cs = getComputedStyle(document.documentElement),
      c = function (n) {
        return cs.getPropertyValue(n).trim();
      },
      pw = cv.parentNode.clientWidth || 600,
      dpr = window.devicePixelRatio || 1;
    sc = Math.min((pw - 24) / d.W, 520 / d.D, 6);
    var h = Math.round(d.D * sc + 36);
    cv.style.height = h + 'px';
    cv.width = pw * dpr;
    cv.height = h * dpr;
    cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ox = (pw - d.W * sc) / 2;
    var X = function (x) {
        return ox + x * sc;
      },
      Y = function (y) {
        return oy + (d.D - y) * sc;
      };
    cx.fillStyle = c('--canvas');
    cx.fillRect(0, 0, pw, h);
    rr(ox, oy, d.W * sc, d.D * sc, 3.75 * sc);
    cx.fillStyle = c('--panel');
    cx.fill();
    cx.strokeStyle = c('--ink');
    cx.lineWidth = 1.5;
    cx.stroke();
    cx.setLineDash([4, 4]);
    cx.strokeStyle = c('--line');
    cx.lineWidth = 1;
    var i;
    for (i = 1; i < S.nx; i++) {
      cx.beginPath();
      cx.moveTo(X(42 * i - 0.25), oy);
      cx.lineTo(X(42 * i - 0.25), oy + d.D * sc);
      cx.stroke();
    }
    for (i = 1; i < S.ny; i++) {
      cx.beginPath();
      cx.moveTo(ox, Y(42 * i - 0.25));
      cx.lineTo(ox + d.W * sc, Y(42 * i - 0.25));
      cx.stroke();
    }
    rr(
      X(GK.wall(S)),
      Y(d.D - GK.wall(S)),
      (d.W - 2 * GK.wall(S)) * sc,
      (d.D - 2 * GK.wall(S)) * sc,
      Math.max(0, 3.75 - GK.wall(S)) * sc,
    );
    cx.stroke();
    cx.setLineDash([]);
    cx.fillStyle = c('--muted');
    cx.font = '11px "IBM Plex Mono",monospace';
    cx.textAlign = 'center';
    cx.fillText(fm(d.W) + ' mm', ox + (d.W * sc) / 2, 12);
    var ok = GK.valid(items, S);
    items.forEach(function (it, i) {
      var r = GK.rect(it, S),
        bad = !ok[i],
        col = bad ? '--bad' : it.t == 'k' ? '--accent' : it.t == 'l' ? '--label' : '--stem',
        wk = bad ? '--bw' : it.t == 'k' ? '--aw' : it.t == 'l' ? '--lw' : '--sw';
      var x = X(r.x0),
        y = Y(r.y1),
        w = (r.x1 - r.x0) * sc,
        hh = (r.y1 - r.y0) * sc;
      rr(x, y, w, hh, 1.5 * sc);
      cx.fillStyle = c(wk);
      cx.fill();
      cx.strokeStyle = c(col);
      cx.lineWidth = sels.indexOf(i) >= 0 ? 3 : 1.5;
      if (it.t == 'm' && it.rec <= 0) cx.setLineDash([4, 3]);
      cx.stroke();
      cx.setLineDash([]);
      if (it.t == 'k') {
        rr(x + 2 * sc, y + 2 * sc, w - 4 * sc, hh - 4 * sc, 2 * sc);
        cx.lineWidth = 1;
        cx.stroke();
      }
      if (it.t == 'm') {
        var a = S.aw * sc,
          l = S.al * sc,
          mx = x + w / 2,
          my = y + hh / 2;
        cx.fillStyle = c(col);
        cx.fillRect(mx - l / 2, my - a / 2, l, a);
        cx.fillRect(mx - a / 2, my - l / 2, a, l);
      } else {
        cx.fillStyle = c(col);
        cx.font = '500 ' + Math.max(9, Math.min(13, sc * 3)) + 'px "IBM Plex Mono",monospace';
        cx.textAlign = 'center';
        cx.textBaseline = 'middle';
        cx.fillText(nm(it), x + w / 2, y + hh / 2);
        cx.textBaseline = 'alphabetic';
      }
    });
    if (sels.length > 1) {
      var b = bb(sels);
      cx.setLineDash([5, 3]);
      cx.strokeStyle = c('--accent');
      cx.lineWidth = 1;
      cx.strokeRect(X(b.x0), Y(b.y1), (b.x1 - b.x0) * sc, (b.y1 - b.y0) * sc);
      cx.setLineDash([]);
    }
    if (rb) {
      cx.setLineDash([3, 3]);
      cx.strokeStyle = c('--ink');
      cx.lineWidth = 1;
      cx.strokeRect(
        X(Math.min(rb.a.x, rb.b.x)),
        Y(Math.max(rb.a.y, rb.b.y)),
        Math.abs(rb.a.x - rb.b.x) * sc,
        Math.abs(rb.a.y - rb.b.y) * sc,
      );
      cx.setLineDash([]);
    }
    return ok;
  }
  function pt(e) {
    var b = cv.getBoundingClientRect(),
      d = dim();
    return { x: (e.clientX - b.left - ox) / sc, y: d.D - (e.clientY - b.top - oy) / sc };
  }
  function hit(p) {
    for (var i = items.length - 1; i >= 0; i--) {
      var r = GK.rect(items[i], S);
      if (p.x >= r.x0 && p.x <= r.x1 && p.y >= r.y0 && p.y <= r.y1) return i;
    }
    return -1;
  }
  function sn(c, sz, wl, wh, nb) {
    var th = 7 / sc,
      best = th,
      dd = 0,
      lo = c - sz / 2,
      hi = c + sz / 2;
    function q(v, e) {
      var a = Math.abs(v - e);
      if (a < best) {
        best = a;
        dd = e - v;
      }
    }
    q(lo, wl);
    q(hi, wh);
    q(c, (wl + wh) / 2);
    nb.forEach(function (n) {
      q(lo, n[1] + S.div);
      q(hi, n[0] - S.div);
      q(lo, n[0]);
      q(hi, n[1]);
    });
    return c + dd;
  }
  var rb = null;
  function one() {
    return sels.length == 1 ? sels[0] : -1;
  }
  function bb(ix) {
    var b = { x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9 };
    ix.forEach(function (i) {
      var r = GK.rect(items[i], S);
      b.x0 = Math.min(b.x0, r.x0);
      b.y0 = Math.min(b.y0, r.y0);
      b.x1 = Math.max(b.x1, r.x1);
      b.y1 = Math.max(b.y1, r.y1);
    });
    return b;
  }
  cv.addEventListener('pointerdown', function (e) {
    cv.focus();
    var p = pt(e),
      i = hit(p),
      mod = e.shiftKey || e.ctrlKey || e.metaKey;
    if (i >= 0) {
      var k = sels.indexOf(i);
      if (mod) {
        if (k >= 0) sels.splice(k, 1);
        else sels.push(i);
      } else if (k < 0) sels = [i];
      if (sels.indexOf(i) >= 0) {
        drag = {
          p: p,
          o: sels.map(function (j) {
            return { j: j, x: items[j].x, y: items[j].y };
          }),
        };
        cv.setPointerCapture(e.pointerId);
      }
    } else {
      if (!mod) sels = [];
      rb = { a: p, b: p, base: sels.slice() };
      cv.setPointerCapture(e.pointerId);
    }
    renderSel();
    draw();
  });
  cv.addEventListener('pointermove', function (e) {
    var p = pt(e);
    if (rb) {
      rb.b = p;
      var x0 = Math.min(rb.a.x, p.x),
        x1 = Math.max(rb.a.x, p.x),
        y0 = Math.min(rb.a.y, p.y),
        y1 = Math.max(rb.a.y, p.y);
      sels = rb.base.slice();
      items.forEach(function (it, i) {
        var r = GK.rect(it, S);
        if (r.x1 >= x0 && r.x0 <= x1 && r.y1 >= y0 && r.y0 <= y1 && sels.indexOf(i) < 0)
          sels.push(i);
      });
      draw();
      return;
    }
    if (!drag) return;
    var d = dim(),
      dx = p.x - drag.p.x,
      dy = p.y - drag.p.y,
      b = { x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9 };
    drag.o.forEach(function (o) {
      var z = GK.size(items[o.j], S);
      b.x0 = Math.min(b.x0, o.x - z.w / 2);
      b.x1 = Math.max(b.x1, o.x + z.w / 2);
      b.y0 = Math.min(b.y0, o.y - z.h / 2);
      b.y1 = Math.max(b.y1, o.y + z.h / 2);
    });
    var gw = b.x1 - b.x0,
      gh = b.y1 - b.y0,
      mx = (b.x0 + b.x1) / 2 + dx,
      my = (b.y0 + b.y1) / 2 + dy;
    if (snap && !e.altKey) {
      var o2 = items
        .filter(function (_, i) {
          return sels.indexOf(i) < 0;
        })
        .map(function (q) {
          return GK.rect(q, S);
        });
      mx = sn(
        mx,
        gw,
        GK.wall(S),
        d.W - GK.wall(S),
        o2.map(function (r) {
          return [r.x0, r.x1];
        }),
      );
      my = sn(
        my,
        gh,
        GK.wall(S),
        d.D - GK.wall(S),
        o2.map(function (r) {
          return [r.y0, r.y1];
        }),
      );
    } else {
      mx = Math.round(mx * 2) / 2;
      my = Math.round(my * 2) / 2;
    }
    var ddx = mx - (b.x0 + b.x1) / 2,
      ddy = my - (b.y0 + b.y1) / 2;
    drag.o.forEach(function (o) {
      items[o.j].x = o.x + ddx;
      items[o.j].y = o.y + ddy;
    });
    touched = true;
    upd(true);
  });
  cv.addEventListener('pointerup', function () {
    if (drag || rb) {
      drag = null;
      rb = null;
      renderSel();
      draw();
    }
  });
  cv.addEventListener('keydown', function (e) {
    var k = e.key,
      st = e.shiftKey ? 5 : 0.5,
      h = true;
    if ((e.ctrlKey || e.metaKey) && (k == 'a' || k == 'A'))
      ((h = 2),
        (sels = items.map(function (_, i) {
          return i;
        })));
    else if (k == 'Escape') ((h = 2), (sels = []));
    else if (!sels.length) return;
    else if (k.indexOf('Arrow') == 0) {
      var dx = k == 'ArrowLeft' ? -st : k == 'ArrowRight' ? st : 0,
        dy = k == 'ArrowUp' ? st : k == 'ArrowDown' ? -st : 0;
      sels.forEach(function (i) {
        items[i].x += dx;
        items[i].y += dy;
      });
    } else if (k == 'r' || k == 'R') act('rot');
    else if (k == 'd' || k == 'D') act('dup');
    else if (k == 'Delete' || k == 'Backspace') act('del');
    else h = false;
    if (h) {
      e.preventDefault();
      if (h === true) touched = true;
      changed();
    }
  });
  function act(a) {
    if (!sels.length) return;
    touched = true;
    if (a == 'rot')
      sels.forEach(function (i) {
        items[i].rot = items[i].rot ? 0 : 1;
      });
    else if (a == 'del') {
      items = items.filter(function (_, i) {
        return sels.indexOf(i) < 0;
      });
      sels = [];
    } else if (a == 'dup') {
      var ns = [],
        miss = 0,
        n0 = nm(items[sels[0]]);
      sels.slice().forEach(function (i) {
        var n = JSON.parse(JSON.stringify(items[i]));
        if (spot(n, items)) {
          items.push(n);
          ns.push(items.length - 1);
        } else miss++;
      });
      if (miss) toast(t('noroom', { n: n0 }));
      if (ns.length) sels = ns;
    }
    changed();
  }
  function tool(a) {
    var ix = sels.slice(),
      d = dim();
    if (!ix.length) return;
    touched = true;
    var R =
      ix.length > 1
        ? bb(ix)
        : { x0: GK.wall(S), x1: d.W - GK.wall(S), y0: GK.wall(S), y1: d.D - GK.wall(S) };
    if (a.charAt(0) == 'a')
      ix.forEach(function (i) {
        var it = items[i],
          r = GK.rect(it, S);
        if (a == 'aL') it.x += R.x0 - r.x0;
        else if (a == 'aR') it.x += R.x1 - r.x1;
        else if (a == 'aCH') it.x += (R.x0 + R.x1) / 2 - (r.x0 + r.x1) / 2;
        else if (a == 'aT') it.y += R.y1 - r.y1;
        else if (a == 'aB') it.y += R.y0 - r.y0;
        else if (a == 'aCV') it.y += (R.y0 + R.y1) / 2 - (r.y0 + r.y1) / 2;
      });
    else if (a == 'row' || a == 'dh') {
      var o = ix.sort(function (p, q) {
          return items[p].x - items[q].x;
        }),
        r0 = GK.rect(items[o[0]], S),
        x = r0.x1,
        gap = S.div;
      if (a == 'dh') {
        var rl = GK.rect(items[o[o.length - 1]], S),
          sw = 0;
        o.forEach(function (i) {
          var r = GK.rect(items[i], S);
          sw += r.x1 - r.x0;
        });
        gap = (rl.x1 - r0.x0 - sw) / (o.length - 1);
      }
      o.slice(1).forEach(function (i) {
        var it = items[i],
          r = GK.rect(it, S);
        it.x += x + gap - r.x0;
        x += gap + (r.x1 - r.x0);
      });
    } else if (a == 'col' || a == 'dv') {
      var o3 = ix.sort(function (p, q) {
          return items[q].y - items[p].y;
        }),
        s0 = GK.rect(items[o3[0]], S),
        y = s0.y0,
        g2 = S.div;
      if (a == 'dv') {
        var sl2 = GK.rect(items[o3[o3.length - 1]], S),
          sh = 0;
        o3.forEach(function (i) {
          var r = GK.rect(items[i], S);
          sh += r.y1 - r.y0;
        });
        g2 = (s0.y1 - sl2.y0 - sh) / (o3.length - 1);
      }
      o3.slice(1).forEach(function (i) {
        var it = items[i],
          r = GK.rect(it, S);
        it.y += y - g2 - r.y1;
        y -= g2 + (r.y1 - r.y0);
      });
    } else if (a == 'cgh') {
      var b = bb(ix);
      ix.forEach(function (i) {
        items[i].x += d.W / 2 - (b.x0 + b.x1) / 2;
      });
    } else if (a == 'cgv') {
      var b2 = bb(ix);
      ix.forEach(function (i) {
        items[i].y += d.D / 2 - (b2.y0 + b2.y1) / 2;
      });
    }
    changed();
  }
  var AL = [
    ['aL', 'M2 1v14', 'x="4" y="3" width="10" height="3"', 'x="4" y="9" width="6" height="3"'],
    ['aCH', 'M8 1v14', 'x="3" y="3" width="10" height="3"', 'x="5" y="9" width="6" height="3"'],
    ['aR', 'M14 1v14', 'x="2" y="3" width="10" height="3"', 'x="6" y="9" width="6" height="3"'],
    ['aT', 'M1 2h14', 'x="3" y="4" width="3" height="10"', 'x="9" y="4" width="3" height="6"'],
    ['aCV', 'M1 8h14', 'x="3" y="3" width="3" height="10"', 'x="9" y="5" width="3" height="6"'],
    ['aB', 'M1 14h14', 'x="3" y="2" width="3" height="10"', 'x="9" y="6" width="3" height="6"'],
  ];
  function tools(multi) {
    var h =
      '<h2 style="margin:12px 0 6px">' +
      t('align') +
      '</h2><div class="act" style="margin:0">' +
      AL.map(function (a) {
        return (
          '<button data-tool="' +
          a[0] +
          '" title="' +
          t(a[0]) +
          '" aria-label="' +
          t(a[0]) +
          '" style="padding:5px 8px;line-height:0"><svg width="16" height="16" viewBox="0 0 16 16"><path d="' +
          a[1] +
          '" stroke="currentColor" stroke-width="1.5" fill="none"/><rect ' +
          a[2] +
          ' fill="currentColor"/><rect ' +
          a[3] +
          ' fill="currentColor"/></svg></button>'
        );
      }).join('') +
      '</div>';
    if (multi)
      h +=
        '<div class="act">' +
        ['row', 'col']
          .concat(sels.length > 2 ? ['dh', 'dv'] : [], ['cgh', 'cgv'])
          .map(function (k) {
            return '<button data-tool="' + k + '">' + t(k) + '</button>';
          })
          .join('') +
        '</div>';
    return h;
  }
  function acts() {
    return (
      '<div class="act"><button data-act="rot">' +
      t('rot') +
      '</button><button data-act="dup">' +
      t('dup') +
      '</button><button data-act="del" class="dg">' +
      t('del') +
      '</button></div>'
    );
  }
  // ---------- panels
  function fld(k, lab, v, st) {
    return (
      '<label>' +
      lab +
      '<input type="number" step="' +
      (st || 0.1) +
      '" data-f="' +
      k +
      '" value="' +
      +(+v).toFixed(3) +
      '"></label>'
    );
  }
  function renderSel() {
    var el = $('sel');
    if (!sels.length) {
      el.innerHTML = '<p class="mut">' + t('selEmpty') + '</p>';
      return;
    }
    if (sels.length > 1) {
      el.innerHTML =
        '<p style="margin:0"><b>' +
        t('nsel', { n: sels.length }) +
        '</b></p>' +
        tools(true) +
        acts();
      return;
    }
    var it = items[sels[0]],
      z = GK.size(it, S),
      h =
        '<p style="margin:0 0 8px"><b>' +
        nm(it) +
        '</b> <span class="mono mut">' +
        fm(z.w) +
        '×' +
        fm(z.h) +
        '</span></p><div class="g2">' +
        fld('x', 'X', it.x) +
        fld('y', 'Y', it.y);
    if (it.t == 'l') {
      h +=
        '<label>' +
        t('lb.other', { n: '' }).trim() +
        '<select data-p="p">' +
        Object.keys(PRE)
          .map(function (k) {
            return (
              '<option value="' +
              k +
              '"' +
              (k == it.p ? ' selected' : '') +
              '>' +
              t(k) +
              '</option>'
            );
          })
          .join('') +
        '</select></label>' +
        fld('w', t('pw'), it.w) +
        fld('h', t('ph2'), it.h) +
        fld('d', t('thk'), it.d) +
        fld('fit', t('fit'), it.fit);
    }
    if (it.t == 'm') {
      h +=
        '<label>' +
        t('size') +
        '<select data-p="u">' +
        [
          [1, 18],
          [1.25, 22.8],
          [1.5, 27.5],
          [1.75, 32.3],
        ]
          .map(function (k) {
            return (
              '<option value="' +
              k[1] +
              '"' +
              (k[1] == it.fw ? ' selected' : '') +
              '>' +
              k[0] +
              'u</option>'
            );
          })
          .join('') +
        '</select></label>' +
        fld('rec', t('rec'), it.rec);
    }
    h += '</div>';
    if (it.t == 'l')
      h +=
        '<div class="note">' +
        t('recn', { w: fm(z.w), h: fm(z.h), d: fm(it.d) }) +
        (it.p == 'plate' ? '<br>' + t('pn', { w: fm(it.w), h: fm(it.h), d: fm(it.d) }) : '') +
        '</div>';
    if (it.t == 'm') h += '<div class="note">' + t('mxn', { h: fm(S.ph) }) + '</div>';
    h += tools(false) + acts();
    el.innerHTML = h;
  }
  $('sel').addEventListener('input', function (e) {
    var f = e.target.getAttribute('data-f');
    if (!f || one() < 0) return;
    var v = parseFloat(e.target.value);
    if (!isFinite(v)) return;
    items[one()][f] = v;
    touched = true;
    upd(true);
  });
  $('sel').addEventListener('change', function (e) {
    var p = e.target.getAttribute('data-p');
    if (!p || one() < 0) return;
    var it = items[one()];
    touched = true;
    if (p == 'p') {
      var q = PRE[e.target.value];
      it.p = e.target.value;
      it.w = q.w;
      it.h = q.h;
      it.d = q.d;
      it.fit = q.fit;
    } else {
      it.fw = +e.target.value;
      it.name =
        GK.KEYS.filter(function (k) {
          return k[1] == it.fw;
        })[0][0] + 'u';
    }
    changed();
  });
  $('sel').addEventListener('click', function (e) {
    var a = e.target.closest('[data-act]'),
      tl = e.target.closest('[data-tool]');
    if (a) act(a.getAttribute('data-act'));
    else if (tl) tool(tl.getAttribute('data-tool'));
  });
  document.querySelectorAll('[data-s]').forEach(function (i) {
    i.addEventListener('input', function () {
      var v = parseFloat(i.value),
        k = i.getAttribute('data-s');
      if (!isFinite(v)) return;
      if (k == 'nx' || k == 'ny') v = Math.max(1, Math.min(7, Math.round(v)));
      if (k == 'nh') v = Math.max(1, Math.min(8, Math.round(v * 2) / 2));
      S[k] = v;
      touched = true;
      upd(true);
    });
  });
  function sync() {
    $('mag').checked = S.mag !== false;
    $('sig').checked = S.sig !== false;
    $('lid').value = S.lid || 'none';
    $('lidf').hidden = !S.lid || S.lid == 'none';
    $('acf').hidden = S.lid != 'acrylic';
    document.querySelectorAll('[data-s]').forEach(function (i) {
      i.value = S[i.getAttribute('data-s')];
    });
  }
  function pal() {
    var h = '';
    GK.KEYS.forEach(function (k) {
      h +=
        '<button data-a="k:' +
        k[0] +
        '" title="' +
        t('key') +
        ' ' +
        k[0] +
        'u (' +
        fm(k[1]) +
        ' × 18 mm)">' +
        k[0] +
        'u</button>';
    });
    $('pk').innerHTML = h;
    $('pl').innerHTML = Object.keys(PRE)
      .map(function (k) {
        return '<button data-a="l:' + k + '">' + t(k) + '</button>';
      })
      .join('');
    $('pm').textContent = '✚ ' + t('mx');
  }
  $('add').addEventListener('click', function (e) {
    var a = e.target.closest('[data-a]');
    if (a) {
      touched = true;
      add(a.getAttribute('data-a'));
    }
  });
  $('lid').addEventListener('change', function (e) {
    S.lid = e.target.value;
    touched = true;
    changed();
  });
  $('sig').addEventListener('change', function (e) {
    S.sig = e.target.checked;
    touched = true;
    upd(true);
  });
  $('mag').addEventListener('change', function (e) {
    S.mag = e.target.checked;
    touched = true;
    upd(true);
  });
  $('snap').addEventListener('change', function (e) {
    snap = e.target.checked;
    save();
  });
  $('au').onclick = function () {
    var old = items.slice().sort(function (a, b) {
      var A = GK.size(a, S),
        B = GK.size(b, S);
      return B.w * B.h - A.w * A.h;
    });
    items = [];
    old.forEach(function (it) {
      it.rot = 0;
      if (spot(it, items)) items.push(it);
      else {
        items.push(it);
        toast(t('noroom', { n: nm(it) }));
      }
    });
    sels = [];
    touched = true;
    changed();
  };
  $('cl').onclick = function () {
    items = [];
    sels = [];
    touched = true;
    changed();
  };
  // ---------- status + 3D
  var ren,
    scn,
    cam,
    ctl,
    mesh,
    tm,
    lastKey = '';
  function msg(s) {
    var p = $('ph3');
    if (p) p.textContent = s;
  }
  function status(ok) {
    var d = dim(),
      n = ok.filter(function (v) {
        return !v;
      }).length,
      c = { k: 0, m: 0, l: 0 };
    items.forEach(function (i) {
      c[i.t]++;
    });
    $('cW').textContent = 'W ' + fm(d.W);
    $('cD').textContent = 'D ' + fm(d.D);
    $('cH').textContent = 'H ' + fm(d.H);
    $('bt').textContent = S.nx + '×' + S.ny + '×' + fm(S.nh);
    $('sc').textContent = [tn('kc', c.k), tn('mx', c.m), tn('lb', c.l)].join(' · ');
    var p = $('sp');
    p.textContent = n ? tn('conf', n) : t('ready');
    p.className = 'pill' + (n ? ' bad' : '');
    var e = $('se');
    e.hidden = touched;
    e.textContent = t('exs');
    e.className = 'pill';
    $('ex').disabled = !!n;
    $('ex').title = n ? t('fix') : '';
    $('hn').textContent = n ? t('confh') : t('hint');
  }
  function init3() {
    var box = $('v3');
    if (!window.THREE || !THREE.OrbitControls) {
      msg(t('nothree'));
      return;
    }
    try {
      ren = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch (e) {
      ren = null;
      msg(t('nogl'));
      return;
    }
    scn = new THREE.Scene();
    cam = new THREE.PerspectiveCamera(35, 1, 1, 3000);
    cam.up.set(0, 0, 1);
    scn.add(new THREE.HemisphereLight(0xffffff, 0x667799, 0.75));
    var a = new THREE.DirectionalLight(0xffffff, 0.8);
    a.position.set(1, -1, 2);
    scn.add(a);
    var b = new THREE.DirectionalLight(0xffffff, 0.4);
    b.position.set(-1, 1, 0.5);
    scn.add(b);
    ctl = new THREE.OrbitControls(cam, ren.domElement);
    ctl.enableDamping = true;
    box.appendChild(ren.domElement);
    var p = $('ph3');
    if (p && p.parentNode) p.parentNode.removeChild(p);
    size3();
    (function loop() {
      requestAnimationFrame(loop);
      ctl.update();
      ren.render(scn, cam);
    })();
  }
  function size3() {
    if (!ren) return;
    var b = $('v3');
    ren.setPixelRatio(window.devicePixelRatio || 1);
    ren.setSize(b.clientWidth, b.clientHeight);
    cam.aspect = b.clientWidth / b.clientHeight;
    cam.updateProjectionMatrix();
  }
  function fit() {
    if (!ren) return;
    var d = dim(),
      m = Math.max(d.W, d.D) * 1.4 + d.H;
    ctl.target.set(d.W / 2, d.D / 2, d.H / 2);
    cam.position.set(d.W / 2, d.D / 2 - m * 0.8, m * 0.75);
    ctl.update();
  }
  function tok(n) {
    return getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  }
  function upd3() {
    clearTimeout(tm);
    tm = setTimeout(function () {
      var m = GK.build(items, S);
      $('s3').textContent = [
        t('tris', { n: m.tris.toLocaleString(lang) }),
        t('base'),
        S.mag !== false ? 'Ø6.5 magnets' : '',
        'Keycap floor ' + fm(m.H - S.kd) + ' mm',
        m.plate
          ? t('pinfo', {
              x: fm(m.plate.x),
              y: fm(m.plate.y),
              t: fm(m.plate.t),
              r: fm(m.plate.r),
              h: fm(m.top),
            })
          : S.lid == 'bin'
            ? t('lipinfo', { h: fm(m.top) })
            : '',
      ]
        .filter(Boolean)
        .join(' · ');
      var l = $('sl');
      l.hidden = !m.limited;
      l.textContent = t('lim', { n: fm(m.maxd) });
      if (!ren) return;
      var pos = new Float32Array(m.tris * 9),
        o = 0;
      m.shells.forEach(function (s) {
        s.forEach(function (q) {
          for (var k = 0; k < 3; k++) {
            pos[o++] = q[k][0];
            pos[o++] = q[k][1];
            pos[o++] = q[k][2];
          }
        });
      });
      var g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      if (mesh) {
        scn.remove(mesh);
        mesh.geometry.dispose();
      } else {
      }
      var mat = mesh
        ? mesh.material
        : new THREE.MeshStandardMaterial({
            color: tok('--model'),
            flatShading: true,
            side: THREE.DoubleSide,
            roughness: 0.7,
            metalness: 0,
          });
      mesh = new THREE.Mesh(g, mat);
      scn.add(mesh);
      var key = S.nx + '/' + S.ny + '/' + S.nh;
      if (key != lastKey) {
        lastKey = key;
        fit();
      }
    }, 90);
  }
  function theme() {
    draw();
    if (mesh) mesh.material.color.set(tok('--model'));
  }
  // ---------- glue
  function upd(keepSel) {
    save();
    var ok = draw();
    status(ok);
    upd3();
    var bt = $('bt');
    if (!keepSel) renderSel();
  }
  function changed() {
    sync();
    renderSel();
    upd();
  }
  $('rv').onclick = fit;
  $('xp').onclick = function () {
    var p = GK.plate(S),
      b = new Blob([GK.stl(p.shells)], { type: 'model/stl' }),
      a = document.createElement('a');
    a.href = URL.createObjectURL(b);
    a.download =
      'gridfinikey-plate-' + p.x.toFixed(1) + 'x' + p.y.toFixed(1) + 'x' + p.t.toFixed(1) + '.stl';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () {
      URL.revokeObjectURL(a.href);
    }, 2000);
  };
  $('ab').onclick = function () {
    $('dlg').showModal();
  };
  $('dc').onclick = function () {
    $('dlg').close();
  };
  $('dlg').addEventListener('click', function (e) {
    if (e.target === this) this.close();
  });
  $('ex').onclick = function () {
    var m = GK.build(items, S),
      b = new Blob([GK.stl(m.shells)], { type: 'model/stl' }),
      a = document.createElement('a');
    a.href = URL.createObjectURL(b);
    a.download = 'gridfinikey-' + S.nx + 'x' + S.ny + 'x' + S.nh + '.stl';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () {
      URL.revokeObjectURL(a.href);
    }, 2000);
  };
  var i3 = 0;
  function setLang(l) {
    loadLang('en', function () {
      loadLang(l, function () {
        lang = l;
        ss('gridfinikey.lang', l);
        document.documentElement.lang = l;
        document.querySelectorAll('[data-i18n]').forEach(function (e) {
          e.textContent = t(e.getAttribute('data-i18n'));
        });
        document.querySelectorAll('[data-i18n-html]').forEach(function (e) {
          e.innerHTML = t(e.getAttribute('data-i18n-html'));
        });
        document.querySelectorAll('[data-i18n-aria]').forEach(function (e) {
          e.setAttribute('aria-label', t(e.getAttribute('data-i18n-aria')));
        });
        document.querySelectorAll('[data-l]').forEach(function (b) {
          b.setAttribute('aria-pressed', b.getAttribute('data-l') == l);
        });
        if (!i3) {
          i3 = 1;
          init3();
        }
        pal();
        changed();
      });
    });
  }
  document.querySelectorAll('[data-l]').forEach(function (b) {
    b.onclick = function () {
      setLang(b.getAttribute('data-l'));
    };
  });
  window.addEventListener('resize', function () {
    draw();
    size3();
  });
  if (window.matchMedia)
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', theme);
  new MutationObserver(theme).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme'],
  });
  if (!load()) sample();
  $('snap').checked = snap;
  var sl = sg('gridfinikey.lang');
  setLang(sl == 'fr' ? 'fr' : 'en');
})();

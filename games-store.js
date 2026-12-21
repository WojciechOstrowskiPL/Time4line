/* Historia wyników gier – tylko na tym urządzeniu (localStorage), osobno dla każdego konta. */
(function () {
  var W = window; try { if (window.parent && window.parent.__T4L_UID) W = window.parent; } catch (e) {}
  var uid = function () { return W.__T4L_UID || 'anon'; };
  var key = function () { return 't4l-games-' + uid(); };
  var MAX = 600;
  function load() { try { var d = JSON.parse(localStorage.getItem(key())); if (d && Array.isArray(d.h)) return d; } catch (e) {} return { on: true, h: [] }; }
  function save(d) { try { localStorage.setItem(key(), JSON.stringify(d)); return true; } catch (e) { return false; } }
  window.T4LG = {
    enabled: function () { return load().on !== false; },
    setEnabled: function (on) { var d = load(); d.on = !!on; save(d); },
    add: function (e) { var d = load(); if (d.on === false) return false; e.t = Date.now(); d.h.push(e); if (d.h.length > MAX) d.h = d.h.slice(-MAX); return save(d); },
    list: function (g) { return load().h.filter(function (x) { return !g || x.g === g; }); },
    count: function () { return load().h.length; },
    best: function (g) { return load().h.filter(function (x) { return x.g === g; }).reduce(function (m, x) { return Math.max(m, x.s || 0); }, 0); },
    clear: function () { var d = load(); d.h = []; save(d); }
  };
})();

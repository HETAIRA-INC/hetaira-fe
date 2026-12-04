// age-gate.js - "you must be at least 18" screen shown before ANY page content.
// Load in <head> right after config.js (synchronously), on every public page that shows archive content.
//
// How it works
//   * Not confirmed yet: <html> gets class "age-locked" immediately (before first paint) which hides everything in <body>
//     except the gate, so nothing flashes. The gate is built when <body> exists.
//   * "Enter" stores a confirmation in this browser (localStorage, falling back to sessionStorage) and removes the gate.
//     It is remembered for AGE_GATE.days; bump AGE_GATE.version in config.js to ask everyone again.
//   * "Leave" goes to AGE_GATE.exitUrl (replace(), so Back does not return to the gate).
//   * Settings live in config.js (APP_CONFIG.AGE_GATE). On localhost only, ?agegate=0 turns it off for development.
//
// This is a self-declaration ("I am 18+"), the same as most adult sites' entry screen. It is NOT identity or age assurance.
(function () {
  'use strict';
  var cfg = Object.assign({ enabled: true, minAge: 18, days: 30, version: 1, exitUrl: 'https://www.google.com' }, (window.APP_CONFIG || {}).AGE_GATE);
  if (!cfg.enabled) return;

  var KEY = 'hetaira:age';
  function stored() {
    var stores = [window.localStorage, window.sessionStorage];
    for (var i = 0; i < stores.length; i++) {
      try {
        var v = JSON.parse(stores[i].getItem(KEY));
        // valid = same policy version, not in the future, not older than `days`
        if (v && v.v === cfg.version && v.t <= Date.now() + 60000 && Date.now() - v.t < cfg.days * 864e5) return true;
      } catch (e) { /* storage blocked or corrupt entry: treat as not confirmed */ }
    }
    return false;
  }
  function remember() {
    var v = JSON.stringify({ v: cfg.version, t: Date.now() });
    try { window.localStorage.setItem(KEY, v); return; } catch (e) { /* private mode */ }
    try { window.sessionStorage.setItem(KEY, v); } catch (e) { /* nothing works: the gate simply shows again on the next page */ }
  }
  if (stored()) return;

  var root = document.documentElement;
  root.classList.add('age-locked');

  var css = document.createElement('style');
  css.id = 'ageGateStyle';
  css.textContent =
    'html.age-locked,html.age-locked body{overflow:hidden!important}' +
    'html.age-locked body>*:not(#ageGate){display:none!important}' +
    '#ageGate{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;padding:24px;overflow:auto;' +
    'background:radial-gradient(ellipse at 50% 35%,rgba(255,0,127,.16),transparent 60%),radial-gradient(ellipse at 80% 90%,rgba(0,240,255,.09),transparent 55%),#060308;' +
    'color:#e6e0e8;font-family:"Rajdhani",system-ui,-apple-system,"Segoe UI",sans-serif;text-align:center}' +
    '#ageGate::before{content:"";position:absolute;inset:0;pointer-events:none;opacity:.5;' +
    'background-image:linear-gradient(rgba(255,0,127,.06) 1px,transparent 1px),linear-gradient(90deg,rgba(255,0,127,.06) 1px,transparent 1px);background-size:44px 44px}' +
    '#ageGate .age-inner{position:relative;max-width:560px;width:100%;padding:48px 28px;border:1px solid rgba(255,0,127,.35);background:rgba(10,4,12,.82);' +
    'clip-path:polygon(0 0,calc(100% - 22px) 0,100% 22px,100% 100%,22px 100%,0 calc(100% - 22px));box-shadow:0 0 60px rgba(255,0,127,.12)}' +
    '#ageGate .age-brand{margin:0 0 18px;font-family:"Orbitron","Rajdhani",sans-serif;font-weight:900;font-size:clamp(2.6rem,11vw,4.6rem);line-height:1;letter-spacing:4px;' +
    'color:#ff007f;text-shadow:0 0 28px rgba(255,0,127,.55)}' +
    '#ageGate .age-lead{margin:0 0 30px;font-size:clamp(1.1rem,3.6vw,1.35rem);line-height:1.6;color:#f1ecf3}' +
    '#ageGate .age-actions{display:flex;flex-wrap:wrap;gap:14px;justify-content:center;margin-bottom:22px}' +
    '#ageGate .age-btn{display:inline-flex;align-items:center;justify-content:center;min-width:150px;min-height:50px;padding:0 30px;cursor:pointer;text-decoration:none;' +
    'font-family:"Orbitron","Rajdhani",sans-serif;font-weight:700;font-size:.9rem;letter-spacing:3px;text-transform:uppercase;border:1px solid;' +
    'transition:background .2s,box-shadow .2s,color .2s}' +
    '#ageGate .age-enter{background:#ff007f;border-color:#ff007f;color:#fff;box-shadow:0 0 22px rgba(255,0,127,.35)}' +
    '#ageGate .age-enter:hover{background:#ff2e97;box-shadow:0 0 34px rgba(255,0,127,.6)}' +
    '#ageGate .age-leave{background:transparent;border-color:rgba(255,255,255,.28);color:#c9bfcc}' +
    '#ageGate .age-leave:hover{border-color:#00f0ff;color:#00f0ff}' +
    '#ageGate .age-btn:focus-visible{outline:3px solid #00f0ff;outline-offset:3px}' +
    '#ageGate .age-fine{margin:0;font-size:.82rem;line-height:1.5;color:#a38896}';
  document.head.appendChild(css);

  function build() {
    var gate = document.createElement('div');
    gate.id = 'ageGate';
    gate.setAttribute('role', 'dialog');
    gate.setAttribute('aria-modal', 'true');
    gate.setAttribute('aria-labelledby', 'ageTitle');
    gate.setAttribute('aria-describedby', 'ageText');
    gate.innerHTML =
      '<main class="age-inner">' +
        '<h1 class="age-brand" id="ageTitle">Hetaira</h1>' +
        '<p class="age-lead" id="ageText">This site contains adult material<br>you must be at least ' + cfg.minAge + ' years of age.</p>' +
        '<div class="age-actions">' +
          '<button type="button" class="age-btn age-enter" id="ageEnter">Enter</button>' +
          '<a class="age-btn age-leave" id="ageLeave" href="' + String(cfg.exitUrl).replace(/"/g, '&quot;') + '" rel="noopener noreferrer">Leave</a>' +
        '</div>' +
        '<p class="age-fine">By entering you confirm that you are at least ' + cfg.minAge + ' (or the age of majority where you live) and that you want to see adult content. ' +
        'Your answer is stored only in this browser.</p>' +
      '</main>';
    document.body.appendChild(gate);

    var enter = gate.querySelector('#ageEnter'), leave = gate.querySelector('#ageLeave');
    enter.addEventListener('click', function () {
      remember();
      gate.remove(); css.remove(); root.classList.remove('age-locked');
      document.removeEventListener('keydown', trap, true);
      window.dispatchEvent(new CustomEvent('hetaira:age-confirmed'));
    });
    leave.addEventListener('click', function (e) { e.preventDefault(); window.location.replace(cfg.exitUrl); });

    // keep keyboard focus inside the dialog (Tab / Shift+Tab), Escape never dismisses it
    function trap(e) {
      if (e.key === 'Tab') {
        var a = document.activeElement;
        if (e.shiftKey && a === enter) { e.preventDefault(); leave.focus(); }
        else if (!e.shiftKey && a === leave) { e.preventDefault(); enter.focus(); }
        else if (a !== enter && a !== leave) { e.preventDefault(); enter.focus(); }
      } else if (e.key === 'Escape') e.preventDefault();
    }
    document.addEventListener('keydown', trap, true);
    enter.focus();
  }
  if (document.body) build(); else document.addEventListener('DOMContentLoaded', build);
})();

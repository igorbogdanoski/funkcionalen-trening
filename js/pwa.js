/* Инсталација, офлајн-статус и ажурирања (заедничко за index.html и esej.html). */
(() => {
  'use strict';
  const isHttp = location.protocol.startsWith('http');
  const btn = document.getElementById('btnInstall');
  const say = (m, b, f, ms) => (window.ftToast ? window.ftToast(m, b, f, ms) : null);
  let deferred = null;

  addEventListener('beforeinstallprompt', e => {
    e.preventDefault(); deferred = e;
    if (btn) btn.hidden = false;
  });
  if (btn) btn.addEventListener('click', async () => {
    if (deferred) {
      deferred.prompt();
      try { await deferred.userChoice; } catch (e) { /* откажано */ }
      deferred = null; btn.hidden = true;
    } else {
      location.href = (document.getElementById('instaliraj') ? '' : 'index.html') + '#instaliraj';
    }
  });
  addEventListener('appinstalled', () => { if (btn) btn.hidden = true; say('Апликацијата е инсталирана.'); });

  // iPhone/iPad немаат автоматски прозорец за инсталација: копчето води до упатството
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) && !navigator.standalone;
  if (ios && btn && isHttp) btn.hidden = false;

  const net = () => document.documentElement.classList.toggle('offline', !navigator.onLine);
  addEventListener('online', () => { net(); say('Повторно сте на интернет.'); });
  addEventListener('offline', () => { net(); say('Нема интернет — страницата работи офлајн.'); });
  net();

  if (!('serviceWorker' in navigator) || !isHttp) return;
  let updating = false;
  navigator.serviceWorker.register('sw.js').then(reg => {
    const ask = w => say('Достапна е нова верзија на страницата.', 'Ажурирај', () => { updating = true; w.postMessage('skipWaiting'); }, 20000);
    if (reg.waiting && navigator.serviceWorker.controller) ask(reg.waiting);
    // проверка за нова верзија кога корисникот ќе се врати на страницата
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && navigator.onLine) reg.update().catch(() => {}); });
    reg.addEventListener('updatefound', () => {
      const w = reg.installing;
      if (!w) return;
      w.addEventListener('statechange', () => {
        if (w.state !== 'installed') return;
        if (navigator.serviceWorker.controller) ask(w);
        else say('Страницата е зачувана за користење без интернет.');
      });
    });
  }).catch(() => { /* service worker не е достапен */ });
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (updating) location.reload(); });
})();

/* "Sign in" page (login.html). Strings: shared/login-strings.js (window.LOGIN_STRINGS). The page explains what the
   optional account is for; its button opens the same account panel as the header button (EDU.account.open →
   shared/account.js). Opened from a downloaded folder (file://) there is no sign-in: the page says so. */
(function () {
  'use strict';
  var N = Number(window.EDU_TOOLS) || (window.EDU_CATALOG || []).length;
  EDU.init({ slug: 'login', title: 'page_title', nav: 'login', strings: window.LOGIN_STRINGS, waKey: 'wa_login', sharePath: 'login.html' });
  var $ = EDU.$, t = EDU.t;
  function setHref(sel, href) { var e = $(sel); if (e) e.href = href; }
  function setMeta(name, value) { var m = document.querySelector('meta[name="' + name + '"]'); if (m) m.setAttribute('content', value); }

  function render() {
    var L = '?lang=' + EDU.lang, online = EDU.account.online(), who = EDU.account.hint();
    $('#signin-txt').textContent = t(who ? 'account_btn' : 'signin_btn');
    $('#signin').hidden = !online;
    $('#offline-note').hidden = online;
    $('#a1').textContent = t('a1', { n: EDU.fmt(N) });
    setHref('#browse', 'index.html' + L);
    setHref('#privacy', EDU.ROOT + 'legal/privacy.html' + L + '#account');
    document.title = t('doc_title');
    setMeta('description', t('doc_desc'));
  }
  $('#signin').addEventListener('click', function () { EDU.account.open({ updates: true }); });
  EDU.account.onChange(render);
  EDU.onLang(render);
  render();
  /* a link like login.html#open (from emails or other pages) opens the panel straight away */
  if (location.hash === '#open' && EDU.account.online()) EDU.account.open({ updates: true });
})();

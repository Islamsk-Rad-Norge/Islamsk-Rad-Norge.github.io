// Språk og utseende settes før siden tegnes, så ingenting blinker. ?lang=nb|en|ar og ?theme=lys|natt går foran lagret valg.
(function () {
  var q = new URLSearchParams(location.search), r = document.documentElement;
  function pick(name, allowed, fallback) {
    var v = q.get(name);
    try { v = allowed.indexOf(v) > -1 ? v : localStorage.getItem('oa-' + name); } catch (e) { /* lagring er sperret */ }
    return allowed.indexOf(v) > -1 ? v : fallback;
  }
  r.lang = pick('lang', ['nb', 'en', 'ar'], 'nb');
  r.dir = r.lang === 'ar' ? 'rtl' : 'ltr';
  r.dataset.theme = pick('theme', ['lys', 'natt'], 'lys');
})();

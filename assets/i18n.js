/* =========================================================
   PORTFOLIO I18N — English source markup stays in index.html;
   zh-CN and zh-TW dictionaries replace only text/attributes.
   ========================================================= */
(function () {
  'use strict';

  var STORAGE_KEY = 'portfolio-lang';
  var SUPPORTED = ['en', 'zh-CN', 'zh-TW'];
  var dictionaries = {};
  var current = 'en';
  var units = [];
  var loadVersion = 0;
  var pendingLanguage = null;

  function normaliseLang(value) {
    if (!value) return null;
    var lang = String(value).toLowerCase().replace('_', '-');
    if (lang === 'zh' || lang === 'zh-cn' || lang === 'zh-hans' || lang === 'zh-sg') return 'zh-CN';
    if (lang === 'zh-tw' || lang === 'zh-hk' || lang === 'zh-mo' || lang === 'zh-hant') return 'zh-TW';
    if (lang.indexOf('zh-') === 0) return /tw|hk|mo|hant/i.test(lang) ? 'zh-TW' : 'zh-CN';
    if (lang.indexOf('en') === 0) return 'en';
    return null;
  }

  function initialLanguage() {
    try {
      var saved = normaliseLang(localStorage.getItem(STORAGE_KEY));
      if (saved) return saved;
    } catch (_) { /* storage may be unavailable */ }
    var languages = navigator.languages && navigator.languages.length
      ? navigator.languages : [navigator.language];
    for (var i = 0; i < languages.length; i++) {
      var match = normaliseLang(languages[i]);
      if (match) return match;
    }
    return 'en';
  }

  function normalised(source) {
    return (source || '').replace(/\s+/g, ' ').trim();
  }

  function elementPath(el) {
    var parts = [];
    var node = el;
    while (node && node.nodeType === 1 && node !== document.documentElement) {
      if (node.id) {
        parts.unshift('#' + node.id);
        break;
      }
      var index = 1;
      var sibling = node.previousElementSibling;
      while (sibling) { index++; sibling = sibling.previousElementSibling; }
      parts.unshift(node.tagName.toLowerCase() + ':nth-child(' + index + ')');
      node = node.parentElement;
    }
    return parts.join(' > ');
  }

  function addUnit(kind, source, el, attribute) {
    if (!source || !source.trim()) return;
    units.push({
      kind: kind, source: source, key: normalised(source),
      el: el, attribute: attribute || null,
      path: attribute ? elementPath(el) : null
    });
  }

  function collect() {
    var base = 'h1,h2,h3,h4,h5,p,li,summary,figcaption,dt,dd,a,button,blockquote';
    var extra = [
      '.ch-kicker', '.hero-tags > span', '.kw > span', '.tags > span', '.case-tags > span',
      '[data-label]', '.fhead > span', '.panel-stats > span', '.layer strong', '.layer small',
      '.diagram-core strong', '.diagram-core small', '.corner', '.q',
      '.cmp--cat .head', '.rowlab', '.ia-node b', '.ia-node small',
      '.matrix .col', '.matrix .lab', '.score .l', '.stats .v', '.stats .l',
      '#lbLabel', '.cigp-loop .n', '.cigp-raw [role="columnheader"]', '.cigp-raw b[role="cell"]',
      '.cigp-raw span[role="cell"]', '.stp-quad-y', '.stp-quad-x', '.stp-row-l',
      '.next-kicker', '.next-meta', '.silver-map-point b', '.silver-curve',
      '.silver-tags span', '.silver-pain-core', '.stp-facts .v', '.stp-facts .l'
    ].join(',');
    var nodes = Array.prototype.slice.call(document.querySelectorAll(base + ',' + extra))
      .filter(function (el) { return !el.closest('#langSwitch'); });
    var block = 'h1,h2,h3,h4,h5,p,li,summary,figcaption,dt,dd,blockquote';
    var kept = nodes.filter(function (el) { return !el.querySelector(block); });
    kept = kept.filter(function (el) {
      return !kept.some(function (other) { return other !== el && other.contains(el); });
    });

    kept.forEach(function (el) {
      addUnit('html', el.innerHTML, el, null);
    });

    document.querySelectorAll('[data-label]').forEach(function (el) {
      addUnit('attr:data-label', el.getAttribute('data-label'), el, 'data-label');
    });
    document.querySelectorAll('img[alt]').forEach(function (el) {
      addUnit('attr:alt', el.getAttribute('alt'), el, 'alt');
    });
    document.querySelectorAll('[aria-label]').forEach(function (el) {
      if (el.closest('#langSwitch')) return;
      addUnit('attr:aria-label', el.getAttribute('aria-label'), el, 'aria-label');
    });

    var title = document.querySelector('title');
    if (title) addUnit('text', title.textContent, title, null);
    var description = document.querySelector('meta[name="description"]');
    if (description) {
      addUnit('meta:description', description.getAttribute('content'), description, 'content');
    }
  }

  function translateUnit(unit, lang) {
    if (lang === 'en') return unit.source;
    var dict = dictionaries[lang];
    if (!dict) return unit.source;
    var entry = dict[unit.kind + '|' + unit.key] || dict[unit.key];
    if (!entry) return unit.source;
    if (typeof entry === 'string') return entry;
    return lang === 'zh-CN' ? entry[0] : entry[1];
  }

  function captureReadingAnchor() {
    var view = document.querySelector('.view:not([hidden])');
    if (!view) return null;
    var header = document.getElementById('shell');
    var offset = (header ? header.getBoundingClientRect().height : 0) + 140;
    var sections = Array.prototype.slice.call(view.querySelectorAll('section[id], header[id]'));
    var currentSection = null;
    sections.forEach(function (section) {
      if (section.getBoundingClientRect().top <= offset) currentSection = section;
    });
    if (!currentSection) return null;
    return { id: currentSection.id, top: currentSection.getBoundingClientRect().top };
  }

  function restoreReadingAnchor(anchor) {
    if (!anchor || !anchor.id) return;
    var section = document.getElementById(anchor.id);
    if (!section) return;
    var delta = section.getBoundingClientRect().top - anchor.top;
    if (Math.abs(delta) > 1) window.scrollBy(0, delta);
  }

  function loadFonts(lang) {
    var family = lang === 'zh-CN' ? 'Noto+Sans+SC' : 'Noto+Sans+TC';
    var id = 'zhFont-' + lang;
    if (lang === 'en' || document.getElementById(id)) return;
    var link = document.createElement('link');
    link.id = id;
    link.rel = 'stylesheet';
    link.href = 'https://fonts.googleapis.com/css2?family=' + family +
      ':wght@400;500;600;700&display=swap';
    document.head.appendChild(link);
  }

  function apply(lang, options) {
    loadFonts(lang);
    var anchor = captureReadingAnchor();
    current = SUPPORTED.indexOf(lang) >= 0 ? lang : 'en';
    var root = document.documentElement;
    root.setAttribute('lang', current);
    root.setAttribute('data-lang', current);

    units.forEach(function (unit) {
      var value = translateUnit(unit, current);
      if (unit.kind === 'html') {
        if (unit.el.innerHTML !== value) unit.el.innerHTML = value;
      } else if (unit.kind === 'text') {
        if (unit.el.textContent !== value) unit.el.textContent = value;
      } else if (unit.kind === 'meta:description') {
        if (unit.el.getAttribute(unit.attribute) !== value) {
          unit.el.setAttribute(unit.attribute, value);
        }
      } else if (unit.attribute) {
        var target = unit.el;
        if ((!target || !target.isConnected) && unit.path) {
          target = document.querySelector(unit.path);
          if (target) unit.el = target;
        }
        if (target && target.getAttribute(unit.attribute) !== value) {
          target.setAttribute(unit.attribute, value);
        }
      }
    });

    document.querySelectorAll('#langSwitch button').forEach(function (button) {
      var selected = button.getAttribute('data-lang') === current;
      button.setAttribute('aria-pressed', selected ? 'true' : 'false');
    });
    var switcher = document.getElementById('langSwitch');
    if (switcher) {
      var label = current === 'zh-CN' ? '语言选择'
        : current === 'zh-TW' ? '語言選擇' : 'Language';
      switcher.setAttribute('aria-label', label);
    }

    try { localStorage.setItem(STORAGE_KEY, current); } catch (_) {}
    if (anchor) restoreReadingAnchor(anchor);
    else if (options && options.initial && location.hash.indexOf('/') > 0) {
      var activeView = document.querySelector('.view:not([hidden])');
      var viewName = activeView ? activeView.getAttribute('data-view') : 'home';
      var target = document.getElementById(viewName + '-' + location.hash.slice(1).split('/')[1]);
      if (target) {
        var header = document.getElementById('shell');
        var y = target.getBoundingClientRect().top + window.pageYOffset -
          ((header ? header.getBoundingClientRect().height : 0) + 24);
        window.scrollTo(0, Math.max(0, y));
      }
    }
    document.dispatchEvent(new CustomEvent('portfolio:langchange', {
      detail: { lang: current, initial: !!(options && options.initial) }
    }));
  }

  function loadDictionary(lang) {
    if (lang === 'en' || dictionaries[lang]) return Promise.resolve();
    if (pendingLanguage === lang && dictionaries[lang + ':promise']) {
      return dictionaries[lang + ':promise'];
    }
    var file = lang === 'zh-CN' ? 'assets/i18n-zh-cn.js' : 'assets/i18n-zh-tw.js';
    var promise = new Promise(function (resolve, reject) {
      var script = document.createElement('script');
      script.src = file + '?v=20261208-4';
      script.async = true;
      script.onload = function () {
        var globalName = lang === 'zh-CN'
          ? '__PORTFOLIO_I18N_ZH_CN__' : '__PORTFOLIO_I18N_ZH_TW__';
        dictionaries[lang] = window[globalName] || {};
        delete window[globalName];
        delete dictionaries[lang + ':promise'];
        resolve();
      };
      script.onerror = function () {
        script.remove();
        delete dictionaries[lang + ':promise'];
        reject(new Error('Unable to load language: ' + lang));
      };
      document.head.appendChild(script);
    });
    dictionaries[lang + ':promise'] = promise;
    return promise;
  }

  function setLanguage(lang, options) {
    lang = normaliseLang(lang) || 'en';
    var version = ++loadVersion;
    pendingLanguage = lang;
    loadDictionary(lang).then(function () {
      if (version !== loadVersion) return;
      pendingLanguage = null;
      apply(lang, options);
    }).catch(function (error) {
      if (version !== loadVersion) return;
      pendingLanguage = null;
      if (window.console) console.warn(error.message);
      apply('en', options);
    });
  }

  collect();
  var initial = initialLanguage();
  if (initial === 'en') apply('en', { initial: true });
  else setLanguage(initial, { initial: true });

  document.getElementById('langSwitch').addEventListener('click', function (event) {
    var button = event.target.closest('button[data-lang]');
    if (!button) return;
    setLanguage(button.getAttribute('data-lang'));
  });

  /* Exposed for verification and non-UI integrations. */
  window.portfolioI18n = {
    setLanguage: setLanguage,
    getLanguage: function () { return current; },
    getUnits: function () { return units; }
  };
})();

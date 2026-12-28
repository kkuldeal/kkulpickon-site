/* 꿀픽온 공통 계산기 UI 헬퍼 (calculator-ui.js) — v15
   - 여러 계산기에서 함께 쓰는 UI 동작만 모은 파일(계산 로직·정책 데이터는 site.js의 KP.KKP_DATA / KP.calc*).
   - 제공: KPUI.toast(msg) / KPUI.copyText(text) / KPUI.shareText(data, fallbackText) / KPUI.bindActions(opts) / KPUI.bindTabs(opts)
   - 공유: navigator.share를 지원하면 기기 공유 시트를 열고, 없거나 실패하면 결과 복사로 안내한다.
     카카오톡 SDK는 앱키가 없으므로 쓰지 않는다(가짜 SDK 구현 금지). 모바일에서는 기기 공유 시트에서
     카카오톡을 고르거나, 복사한 내용을 카카오톡에 붙여넣어 공유한다.
   - 사용 예:
       KPUI.bindActions({
         copyBtn: document.getElementById('xx-copy'),
         shareBtn: document.getElementById('xx-share'),
         resetBtn: document.getElementById('xx-reset'),
         statusEl: document.getElementById('xx-status'),
         getCopyText: function () { return buildShareText(); },
         getShareData: function () { return { title: '...', text: buildShareText(), url: location.href }; },
         onReset: function () { resetInputs(); render(); }
       });
*/
(function (root) {
  'use strict';

  var toastTimer = null;

  function ensureToast() {
    var el = document.getElementById('kpui-toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'kpui-toast';
      el.className = 'calc-toast';
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      document.body.appendChild(el);
    }
    return el;
  }

  function toast(message, ms) {
    if (typeof document === 'undefined') return;
    var el = ensureToast();
    el.textContent = message;
    el.classList.add('is-show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('is-show'); }, ms || 2600);
  }

  /* http·구형 모바일 브라우저용 복사 fallback (textarea + execCommand) */
  function legacyCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '0';
    ta.style.left = '-9999px';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    try { ta.focus(); ta.select(); ta.setSelectionRange(0, text.length); } catch (e) {}
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    document.body.removeChild(ta);
    return ok;
  }

  function copyText(text) {
    text = text == null ? '' : String(text);
    if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText &&
        (typeof window === 'undefined' || window.isSecureContext !== false)) {
      return navigator.clipboard.writeText(text).then(function () { return true; }, function () {
        return legacyCopy(text);
      });
    }
    return Promise.resolve(legacyCopy(text));
  }

  /* 반환값: 'shared' | 'cancelled' | 'copied' | 'failed' */
  function shareText(data, fallbackText) {
    data = data || {};
    var full = fallbackText || data.text || '';
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      var payload = { title: data.title || '', text: data.text || '', url: data.url || '' };
      try {
        if (typeof navigator.canShare === 'function' && !navigator.canShare(payload)) {
          payload = { title: data.title || '', text: (data.text || '') + (data.url ? '\n' + data.url : '') };
        }
        return navigator.share(payload).then(function () { return 'shared'; }, function (err) {
          if (err && err.name === 'AbortError') return 'cancelled';
          return copyText(full).then(function (ok) { return ok ? 'copied' : 'failed'; });
        });
      } catch (e) { /* 아래 복사 fallback으로 */ }
    }
    return copyText(full).then(function (ok) { return ok ? 'copied' : 'failed'; });
  }

  function bindActions(opts) {
    opts = opts || {};
    var statusEl = opts.statusEl || null;
    function setStatus(msg) { if (statusEl) statusEl.textContent = msg; }

    if (opts.copyBtn) {
      opts.copyBtn.addEventListener('click', function () {
        var text = typeof opts.getCopyText === 'function' ? opts.getCopyText() : '';
        copyText(text).then(function (ok) {
          if (ok) {
            toast('계산 결과를 복사했어요. 카카오톡·메모 등에 붙여넣어 보세요.');
            setStatus('계산 결과를 복사했어요.');
          } else {
            toast('복사가 되지 않았어요. 화면의 금액을 길게 눌러 복사해 주세요.');
            setStatus('복사하지 못했어요.');
          }
        });
      });
    }

    if (opts.shareBtn) {
      opts.shareBtn.addEventListener('click', function () {
        var data = typeof opts.getShareData === 'function' ? opts.getShareData() : { title: '', text: '', url: '' };
        var fallback = typeof opts.getCopyText === 'function' ? opts.getCopyText() : (data.text || '') + (data.url ? '\n' + data.url : '');
        shareText(data, fallback).then(function (res) {
          if (res === 'shared') { toast('공유 화면을 열었어요.'); setStatus('공유 화면을 열었어요.'); }
          else if (res === 'copied') {
            toast('이 기기는 공유 기능이 없어 결과를 복사했어요. 카카오톡 등에 붙여넣어 공유하세요.', 3600);
            setStatus('공유 기능 대신 결과를 복사했어요.');
          } else if (res === 'cancelled') { setStatus('공유를 취소했어요.'); }
          else { toast('공유·복사가 되지 않았어요. 화면을 길게 눌러 복사해 주세요.'); setStatus('공유하지 못했어요.'); }
        });
      });
    }

    if (opts.resetBtn) {
      opts.resetBtn.addEventListener('click', function () {
        if (typeof opts.onReset === 'function') opts.onReset();
        toast('입력을 처음 상태로 되돌렸어요.');
        setStatus('입력을 초기화했어요.');
      });
    }
  }

  /* 모드 전환 탭(role=tablist) — 탭 버튼과 패널을 연결한다.
     opts: { tabs: [버튼...], attr: 'data-bp-mode'(선택), panelFor: function(tab){return 패널 el},
             onChange: function(mode){...} }
     각 탭은 aria-controls로 패널 id를 가리킨다. 좌우/위아래 화살표·Home·End 키를 지원한다.
     반환값: { activate: function(tab, focus), tabs: [...] } */
  function bindTabs(opts) {
    opts = opts || {};
    var tabs = (opts.tabs || []).filter(function (t) { return !!t; });
    if (!tabs.length) return null;
    var attr = opts.attr || 'data-mode';

    function panelOf(tab) {
      if (typeof opts.panelFor === 'function') return opts.panelFor(tab);
      var id = tab.getAttribute('aria-controls');
      return id ? document.getElementById(id) : null;
    }
    function activate(tab, focus) {
      tabs.forEach(function (t) {
        var on = (t === tab);
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        t.classList.toggle('is-active', on);
        t.tabIndex = on ? 0 : -1;
        var panel = panelOf(t);
        if (panel) panel.hidden = !on;
      });
      if (focus && typeof tab.focus === 'function') tab.focus();
      if (typeof opts.onChange === 'function') opts.onChange(tab.getAttribute(attr) || '');
    }

    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { activate(t); });
      t.addEventListener('keydown', function (e) {
        var k = e.key, next = -1;
        if (k === 'ArrowRight' || k === 'ArrowDown') next = (i + 1) % tabs.length;
        else if (k === 'ArrowLeft' || k === 'ArrowUp') next = (i - 1 + tabs.length) % tabs.length;
        else if (k === 'Home') next = 0;
        else if (k === 'End') next = tabs.length - 1;
        if (next >= 0) { e.preventDefault(); activate(tabs[next], true); }
      });
    });

    var initial = tabs.filter(function (t) { return t.getAttribute('aria-selected') === 'true'; })[0] || tabs[0];
    activate(initial);
    return { activate: activate, tabs: tabs };
  }

  root.KPUI = { toast: toast, copyText: copyText, shareText: shareText, bindActions: bindActions, bindTabs: bindTabs };
})(typeof window !== 'undefined' ? window : this);

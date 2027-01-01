/* 꿀픽온 v18 스크립트 (dist/assets/v18.js)
   · 홈 검색·분류 보기 + 계산기 7종(기초연금 + 6종) 렌더 — site.js · calculator-ui.js 는 건드리지 않는다.
   · 홈: 실시간 검색 필터 · ?cat= 분류 보기
   · 기초연금 계산기(v18-calcstool): calcstool.com/ko/basic-pension-calculator 동일 구조 —
     가구 유형·사는 곳·본인 소득·재산·기타 소득 입력을 기본 화면에 바로 노출(탭 없음),
     2026년 확정 기준 수급 판정 히어로 + 영수증, 2027년 예상 범위 영수증, 기준표 행 강조
     계산 로직은 site.js 공개 API(KP.calcBasicPension / KP.calcBasicPension2026)를 그대로 쓴다. */
(function () {
  'use strict';

  function $(id) { return document.getElementById(id); }
  function $all(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }
  function comma(n) { return String(Math.round(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }

  /* =================================================================
     1) 홈 화면
     ================================================================= */
  var homeMain = document.querySelector('.v18-main');
  if (homeMain && $('search-form')) {
    var form = $('search-form');
    var input = $('site-search');
    var clearBtn = $('search-clear');
    var statusEl = $('search-status');
    var emptyEl = $('search-empty');
    var emptyQ = $('search-empty-q');
    var resetBtn = $('search-reset');
    var heroBox = $('hero');
    var toolCards = $all('.v18-tool-card', homeMain);
    var guideCards = $all('.v18-guide-card', homeMain);
    var blockCats = $('block-categories');
    var blockCalcs = $('block-calculators');
    var blockGuides = $('block-guides');
    var calcTitle = $('calc-title');
    var guideTitle = $('guide-title');
    var pageNav = $('guide-pagination');
    var PAGE_SIZE = 6;
    var tabs = $all('.tabs .tab, .mobile-menu .m-tab');
    var CAT_NAME = { welfare: '지원금·복지', tax: '세금·환급', work: '월급·퇴직', life: '생활비·절약', tools: '혜택 계산기' };
    var catView = null;

    /* 홈 대표 계산기: 고정 4개 + 한국 시간 기준 시즌별 4개.
       전체 카드와 검색 데이터는 DOM에 유지하고, 검색/분류 보기에서는 제한하지 않는다. */
    var toolGrid = blockCalcs && blockCalcs.querySelector('.v18-tool-grid');
    var toolMode = '';
    var featuredMonthKey = '';
    var FIXED_HOME_TOOLS = [
      '/tools/basic-pension-calc.html',
      '/tools/severance-pay-calc.html',
      '/tools/salary-2027-calc.html',
      '/tools/electricity-calc.html'
    ];
    var SEASON_HOME_TOOLS = [
      { months: [1, 2], urls: ['/tools/minimum-wage-calc.html', '/tools/heating-electricity-calc.html', '/tools/pension-calc.html', '/tools/marriage-calc.html'] },
      { months: [3, 4, 5], urls: ['/tools/freelancer-calc.html', '/tools/pension-calc.html', '/tools/minimum-wage-calc.html', '/tools/appliance-electricity-calc.html'] },
      { months: [6, 7, 8], urls: ['/tools/ac-electricity-calc.html', '/tools/appliance-electricity-calc.html', '/tools/energy-efficiency-calc.html', '/tools/freelancer-calc.html'] },
      { months: [9, 10, 11], urls: ['/tools/appliance-electricity-calc.html', '/tools/energy-efficiency-calc.html', '/tools/pension-calc.html', '/tools/onnuri-calc.html'] },
      { months: [12], urls: ['/tools/pension-calc.html', '/tools/heating-electricity-calc.html', '/tools/minimum-wage-calc.html', '/tools/marriage-calc.html'] }
    ];
    function koreaCalendar(date) {
      // UTC+9 is used as fallback for browsers lacking IANA time-zone support.
      try {
        var parts = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Seoul', year: 'numeric', month: 'numeric' }).formatToParts(date);
        return { year: Number(parts.find(function (p) { return p.type === 'year'; }).value), month: Number(parts.find(function (p) { return p.type === 'month'; }).value) };
      } catch (e) {
        var kst = new Date(date.getTime() + 9 * 60 * 60 * 1000);
        return { year: kst.getUTCFullYear(), month: kst.getUTCMonth() + 1 };
      }
    }
    function restoreToolOrder() {
      if (toolGrid && toolMode === 'featured') toolCards.forEach(function (card) { toolGrid.appendChild(card); });
      toolMode = 'all';
    }
    function renderFeaturedTools(date) {
      if (!toolGrid) return;
      var kst = koreaCalendar(date || new Date());
      var key = kst.year + '-' + kst.month;
      if (toolMode === 'featured' && featuredMonthKey === key) return;
      var season = SEASON_HOME_TOOLS.find(function (s) { return s.months.indexOf(kst.month) !== -1; });
      var seasonalUrls = season ? season.urls.slice() : [];
      // The existing marriage tool compares the 2026 tax credit to a 2027 proposal.
      // Keep it featured for the 2026 year-end filing in Jan–Feb 2027 only;
      // do not keep advertising an expired scheme on future year-ends.
      var marriageAvailable = kst.year === 2026 && kst.month === 12 || kst.year === 2027 && kst.month <= 2;
      if (!marriageAvailable) {
        seasonalUrls = seasonalUrls.map(function (url) {
          return url === '/tools/marriage-calc.html' ? '/tools/appliance-electricity-calc.html' : url;
        });
      }
      var selected = [];
      var cardByUrl = new Map();
      toolCards.forEach(function (card) { cardByUrl.set(card.getAttribute('href'), card); });
      function select(card) {
        if (card && selected.length < 8 && selected.indexOf(card) === -1) selected.push(card);
      }
      FIXED_HOME_TOOLS.concat(seasonalUrls).forEach(function (url) { select(cardByUrl.get(url)); });
      // Future deletions never leave an empty slot if another current calculator exists.
      // Prefer evergreen calculators to year-specific marriage comparisons.
      toolCards.filter(function (card) { return marriageAvailable || card.getAttribute('href') !== '/tools/marriage-calc.html'; }).forEach(select);
      toolCards.forEach(select);
      var remaining = toolCards.filter(function (card) { return selected.indexOf(card) === -1; });
      selected.concat(remaining).forEach(function (card) {
        card.hidden = selected.indexOf(card) === -1;
        toolGrid.appendChild(card);
      });
      toolMode = 'featured';
      featuredMonthKey = key;
    }
    function refreshFeaturedMonth() {
      if (!catView && !String(input.value || '').trim()) renderFeaturedTools(new Date());
    }

    /* 핵심 가이드 — 최신순(data-date 내림차순) 정렬 (같은 날짜는 기존 순서 유지) */
    var guideGrid = guideCards.length ? guideCards[0].parentNode : null;
    if (guideGrid) {
      guideCards.slice().sort(function (a, b) {
        var da = a.getAttribute('data-date') || '';
        var db = b.getAttribute('data-date') || '';
        if (da === db) return 0;
        return da < db ? 1 : -1;
      }).forEach(function (c) { guideGrid.appendChild(c); });
      guideCards = $all('.v18-guide-card', homeMain);
    }

    function isAfter(a, b) {
      return !!(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_PRECEDING);
    }

    /* 계산기 섹션을 가이드 섹션 앞(기본·혜택 계산기) 또는 뒤(관련 계산기)로 이동 */
    function placeCalcsAfterGuides() {
      if (blockCalcs && blockGuides && blockCalcs.parentNode === blockGuides.parentNode && !isAfter(blockCalcs, blockGuides)) {
        blockGuides.parentNode.insertBefore(blockCalcs, blockGuides.nextSibling);
      }
    }
    function placeCalcsBeforeGuides() {
      if (blockCalcs && blockGuides && blockCalcs.parentNode === blockGuides.parentNode && isAfter(blockCalcs, blockGuides)) {
        blockGuides.parentNode.insertBefore(blockCalcs, blockGuides);
      }
    }

    function matches(card, tokens) {
      var hay = (card.getAttribute('data-search') || '').toLowerCase();
      for (var i = 0; i < tokens.length; i++) {
        if (hay.indexOf(tokens[i]) === -1) return false;
      }
      return true;
    }

    /* All article links remain in the HTML. Pagination applies to the filtered set. */
    function pageUrl(page) {
      var qs = new URLSearchParams();
      if (catView) qs.set('cat', catView);
      else if (String(input.value || '').trim()) qs.set('q', String(input.value).trim());
      if (page > 1) qs.set('page', String(page));
      return window.location.pathname + (qs.toString() ? '?' + qs.toString() : '');
    }

    function renderGuidePage(cards, wantedPage) {
      var totalPages = Math.max(1, Math.ceil(cards.length / PAGE_SIZE));
      var requested = Number(wantedPage);
      var page = Number.isInteger(requested) && requested > 0 ? Math.min(requested, totalPages) : 1;
      guideCards.forEach(function (c) { c.hidden = true; });
      cards.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).forEach(function (c) { c.hidden = false; });
      if (!pageNav) return;
      pageNav.textContent = '';
      pageNav.hidden = totalPages < 2;
      if (pageNav.hidden) return;

      function addLink(label, target, ariaLabel, active, disabled) {
        var el = document.createElement(disabled ? 'span' : 'a');
        el.className = 'v22-page-link' + (active ? ' is-current' : '') + (disabled ? ' is-disabled' : '');
        el.textContent = label;
        if (disabled) el.setAttribute('aria-disabled', 'true');
        else el.href = pageUrl(target) + '#block-guides';
        el.setAttribute('aria-label', ariaLabel);
        if (active) el.setAttribute('aria-current', 'page');
        pageNav.appendChild(el);
      }
      addLink('‹', page - 1, '이전 페이지', false, page === 1);
      var numbers = [];
      if (totalPages <= 7) {
        for (var i = 1; i <= totalPages; i++) numbers.push(i);
      } else if (page <= 4) {
        numbers = [1, 2, 3, 4, 5, 6, null, totalPages];
      } else if (page >= totalPages - 3) {
        numbers = [1, null, totalPages - 5, totalPages - 4, totalPages - 3, totalPages - 2, totalPages - 1, totalPages];
      } else {
        numbers = [1, null, page - 1, page, page + 1, null, totalPages];
      }
      numbers.forEach(function (n) {
        if (n === null) {
          var dots = document.createElement('span');
          dots.className = 'v22-page-dots';
          dots.textContent = '…';
          dots.setAttribute('aria-hidden', 'true');
          pageNav.appendChild(dots);
        } else addLink(String(n), n, n + ' 페이지', page === n, false);
      });
      addLink('›', page + 1, '다음 페이지', false, page === totalPages);
    }

    function syncSearchUrl() {
      try { window.history.replaceState(null, '', pageUrl(1)); } catch (e) {}
    }

    function applyFilter(wantedPage) {
      if (catView) return; /* 분류 보기에서는 검색창이 숨겨져 있음 */
      var q = String(input.value || '').trim();
      var tokens = q.toLowerCase().split(/\s+/).filter(function (t) { return t.length > 0; });
      var searching = tokens.length > 0;
      clearBtn.hidden = !searching;

      if (!searching) {
        renderFeaturedTools();
        renderGuidePage(guideCards, wantedPage);
        if (blockCalcs) blockCalcs.hidden = false;
        if (blockGuides) blockGuides.hidden = false;
        if (blockCats) blockCats.hidden = false;

        statusEl.textContent = '';
        emptyEl.hidden = true;
        return;
      }

      restoreToolOrder();
      var nT = 0, nG = 0;
      toolCards.forEach(function (c) { var ok = matches(c, tokens); c.hidden = !ok; if (ok) nT++; });
      var matchedGuides = guideCards.filter(function (c) { return matches(c, tokens); });
      nG = matchedGuides.length;
      renderGuidePage(matchedGuides, wantedPage);
      if (blockCats) blockCats.hidden = true;
      if (blockCalcs) blockCalcs.hidden = (nT === 0);
      if (blockGuides) blockGuides.hidden = (nG === 0);

      statusEl.textContent = (nT + nG === 0) ? '' : '\u2018' + q + '\u2019 검색 결과';
      if (nT + nG === 0) {
        emptyQ.textContent = '\u2018' + q + '\u2019';
        emptyEl.hidden = false;
      } else {
        emptyEl.hidden = true;
      }
    }

    function applyCatView(cat, wantedPage) {
      catView = (cat && Object.prototype.hasOwnProperty.call(CAT_NAME, cat)) ? cat : null;
      var isCat = !!catView;
      if (heroBox) heroBox.hidden = isCat;
      if (emptyEl) emptyEl.hidden = true;
      if (statusEl) statusEl.textContent = '';
      if (blockCats) blockCats.hidden = isCat;
      homeMain.classList.toggle('is-catview', isCat);

      tabs.forEach(function (t) {
        var on = (t.getAttribute('data-tab') || 'all') === (catView || 'all');
        t.classList.toggle('active', on);
        if (on) t.setAttribute('aria-current', 'page'); else t.removeAttribute('aria-current');
      });

      if (!isCat) {
        placeCalcsBeforeGuides();
        renderFeaturedTools();
        renderGuidePage(guideCards, wantedPage);
        if (blockCalcs) blockCalcs.hidden = false;
        if (blockGuides) blockGuides.hidden = false;
        if (calcTitle) calcTitle.textContent = '알아두면 유용한 계산기';
        if (guideTitle) guideTitle.textContent = '생활경제 가이드';

        return;
      }

      restoreToolOrder();
      var name = CAT_NAME[catView];
      if (catView === 'tools') {
        placeCalcsBeforeGuides();
        toolCards.forEach(function (c) { c.hidden = false; });
        if (blockCalcs) blockCalcs.hidden = false;
        if (blockGuides) blockGuides.hidden = true;
        if (pageNav) pageNav.hidden = true;
        if (calcTitle) calcTitle.textContent = '혜택 계산기';
        if (guideTitle) guideTitle.textContent = name;

        return;
      }

      var matchingCategory = guideCards.filter(function (c) { return c.getAttribute('data-cat') === catView; });
      renderGuidePage(matchingCategory, wantedPage);
      if (blockGuides) blockGuides.hidden = false;
      if (guideTitle) guideTitle.textContent = name;

      /* 해당 카테고리 글 아래에 관련 계산기 섹션을 붙여 빈 화면을 줄인다 */
      var nT = 0;
      toolCards.forEach(function (c) {
        var cats = (c.getAttribute('data-cats') || '').split(/\s+/);
        var ok = cats.indexOf(catView) !== -1;
        c.hidden = !ok;
        if (ok) nT++;
      });
      if (blockCalcs) {
        if (nT > 0) {
          placeCalcsAfterGuides();
          blockCalcs.hidden = false;
          if (calcTitle) calcTitle.textContent = '관련 계산기';

        } else {
          blockCalcs.hidden = true;
        }
      }
    }

    function filterFromInput() { applyFilter(1); syncSearchUrl(); }
    form.addEventListener('submit', function (e) { e.preventDefault(); filterFromInput(); if (input.blur) input.blur(); });
    input.addEventListener('input', filterFromInput);
    input.addEventListener('search', filterFromInput);
    clearBtn.addEventListener('click', function () { input.value = ''; filterFromInput(); input.focus(); });
    resetBtn.addEventListener('click', function () { input.value = ''; filterFromInput(); input.focus(); });

    // Also update when a previously opened tab returns after a month boundary.
    window.addEventListener('pageshow', refreshFeaturedMonth);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) refreshFeaturedMonth(); });

    try {
      var params = new URLSearchParams(window.location.search);
      var cat0 = params.get('cat');
      var q0 = params.get('q');
      var initialPage = params.get('page') || 1;
      if (cat0 && Object.prototype.hasOwnProperty.call(CAT_NAME, cat0)) applyCatView(cat0, initialPage);
      else {
        if (q0) input.value = q0;
        applyFilter(initialPage);
      }
    } catch (e) { applyFilter(1); }
  }

  /* =================================================================
     2) 기초연금 계산기 — calcstool.com/ko/basic-pension-calculator 동일 구조
        · 가구 유형·사는 곳·소득·재산 입력을 기본 화면에 바로 노출(탭 없음)
        · 결과 카드: 2026년 확정 기준 수급 판정(히어로 + 영수증) + 2027년 예상 범위 영수증
        · 2027년 기준표에서 선택한 소득 구간 행을 강조
        계산 로직은 site.js 공개 API(KP.calcBasicPension / KP.calcBasicPension2026)를 그대로 쓴다. */
  var bpOut = $('bp-out');
  if (bpOut && window.KP && typeof window.KP.calcBasicPension === 'function' && typeof window.KP.calcBasicPension2026 === 'function') {
    var bpHouseSel = $('bp-house-select');
    var bpAreaSel = $('bp-area-select');
    var bpTierSel = $('bp-tier-select');
    var bpField = {
      work: $('bp-work'), pub: $('bp-public'), other: $('bp-other'), a: $('bp-a'),
      general: $('bp-general'), finance: $('bp-finance'), debt: $('bp-debt')
    };
    var BP_HOUSE_LABEL = { single: '단독가구', couple1: '부부 1인 수급', couple2: '부부 2인 수급' };
    var BP_TIER_LABEL = { t1: '하위 30% 이하', t2: '30% 초과~45% 이하', t3: '45% 초과~70% 이하' };

    function bpNum(el) {
      if (!el) return 0;
      var v = Number(String(el.value).replace(/,/g, ''));
      return isFinite(v) && v > 0 ? v : 0;
    }

    function bpRow(dt, dd, small, rowCls, smallCls) {
      return '<div class="calc-receipt-row' + (rowCls ? ' ' + rowCls : '') + '">' +
        '<dt>' + dt + '</dt><dd>' + dd + (small ? '<small' + (smallCls ? ' class="' + smallCls + '"' : '') + '>' + small + '</small>' : '') + '</dd></div>';
    }

    /* 금액 범위 — 좁은 화면에서 '~' 뒤에서 줄이 바뀔 수 있게 <wbr>를 넣는다 */
    function bpRange(min, max) {
      return comma(min) + '~<wbr>' + comma(max) + '원';
    }

    function bpState() {
      var house = bpHouseSel ? bpHouseSel.value : 'single';
      var area = bpAreaSel ? bpAreaSel.value : 'metro';
      var tier = bpTierSel ? bpTierSel.value : 'unknown';
      if (tier !== 't1' && tier !== 't2' && tier !== 't3') tier = 'unknown';
      var r26 = window.KP.calcBasicPension2026({
        house: house, area: area,
        work: bpNum(bpField.work), publicPension: bpNum(bpField.pub), other: bpNum(bpField.other), aAmount: bpNum(bpField.a),
        general: bpNum(bpField.general), finance: bpNum(bpField.finance), debt: bpNum(bpField.debt)
      });
      var r27 = window.KP.calcBasicPension(house, tier);
      return { house: house, area: area, tier: tier, r26: r26, r27: r27 };
    }

    /* --- 2026년 확정 기준 히어로 (연한 아이스네이비 + 핵심만!) --- */
    function bpHeroHtml(st) {
      var r = st.r26;
      var houseText = BP_HOUSE_LABEL[r.house] || BP_HOUSE_LABEL.single;
      var badge = r.eligible ? '수급 가능' : '선정기준액 초과';
      var badgeCls = r.eligible ? 'is-fixed' : 'is-warn';
      var amount = r.eligible ? comma(r.monthlyTotal) : '0';
      return '<div class="v18-bp-badge-row">' +
        '<span class="calc-badge ' + badgeCls + '">' + badge + '</span>' +
        '</div>' +
        '<section class="calc-hero v18-hero-soft" aria-label="핵심 계산 결과">' +
        '<p class="calc-hero-amount"><span class="calc-hero-num">월 ' + amount + '</span><span class="calc-hero-unit">원</span></p>' +
        '<p class="calc-hero-meta">' + houseText + '</p>' +
        '</section>';
    }

    /* --- 2026년 확정 기준: 소득인정액·수급 판정 --- */
    function bp2026DlHtml(st) {
      var r = st.r26;
      var houseText = BP_HOUSE_LABEL[r.house] || BP_HOUSE_LABEL.single;
      var rows = '';
      rows += bpRow('소득인정액', comma(r.incomeRecognized) + '원', '', 'is-strong', '');
      rows += bpRow('소득평가액', comma(r.incomeEval) + '원', '', 'is-sub', '');
      rows += bpRow('재산의 소득환산액', comma(r.propertyEval) + '원', '', 'is-sub', '');
      rows += bpRow('선정기준액', comma(r.criteria) + '원', '', '', '');
      if (r.eligible) {
        rows += bpRow('수급 판정', '수급 가능', '', 'is-up', '');
      } else {
        rows += bpRow('수급 판정', '대상 아님', '', '', '');
      }
      var recTxt, recSmall;
      if (!r.eligible) { recTxt = '해당 없음'; recSmall = '선정기준액 초과'; }
      else if (r.house === 'couple2') { recTxt = '합계 ' + comma(r.monthlyTotal) + '원'; recSmall = '1인당 ' + comma(r.perPerson) + '원 · 각 20% 감액'; }
      else if (r.house === 'couple1') { recTxt = '본인 ' + comma(r.monthlyTotal) + '원'; recSmall = '배우자 제외 · 20% 감액 없음'; }
      else { recTxt = '본인 ' + comma(r.monthlyTotal) + '원'; recSmall = ''; }
      rows += bpRow('받는 사람별', recTxt, recSmall, '', '');
      return '<p class="v18-rcap">2026년 확정 기준 · 수급 판정</p>' +
        '<dl class="calc-receipt v18-receipt" aria-label="2026년 확정 기준 소득인정액과 수급 판정">' + rows + '</dl>';
    }

    /* --- 2027년 예상: 1~3월 동결 · 4월 이후 개정안(유형별 또는 범위) · 연간 · 소급 --- */
    function bp2027DlHtml(st) {
      var r = st.r27;
      var two = r.twoRecipients;
      var rows = '';
      var janSmall = two ? '1인당 ' + comma(r.janEach) + '원 · 동결'
        : (r.house === 'couple1' ? '20% 감액 없음 · 동결' : '2026년과 동일');
      if (r.unknown) {
        rows += bpRow('2027년 4월 이후 (월)', bpRange(r.aprMinTotal, r.aprMaxTotal), '소득 구간에 따라', '', '');
        rows += bpRow('2027년 1~3월 (월)', comma(r.janTotal) + '원', janSmall, '', '');
        rows += bpRow('2027년 연간 예상', bpRange(r.annualMin, r.annualMax),
          '2026년 ' + comma(r.annual2026) + '원 대비 최대 +' + comma(r.annualUpMax) + '원', 'is-strong', '');
        rows += bpRow('1~3월 물가 소급 (예상)', comma(r.retroMax) + '원',
          two ? '하위 45% 이하 · 1인당 27,270원' : '하위 45% 이하', '', '');
      } else {
        var aprSmall;
        if (r.tier === 't3') {
          aprSmall = two ? '1인당 ' + comma(r.aprEach) + '원 · 변동 없음' : '변동 없음 (동결)';
        } else {
          aprSmall = '1~3월보다 +' + comma(r.monthlyUp) + '원' + (two ? ' · 1인당 ' + comma(r.aprEach) + '원' : '');
        }
        rows += bpRow('2027년 4월 이후 (월)', comma(r.aprTotal) + '원', aprSmall, '', r.tier === 't3' ? '' : 'v18-delta-up');
        rows += bpRow('2027년 1~3월 (월)', comma(r.janTotal) + '원', janSmall, '', '');
        rows += bpRow('2027년 연간 예상', comma(r.annual) + '원',
          r.annualUp > 0 ? '2026년 대비 +' + comma(r.annualUp) + '원' : '2026년과 동일', 'is-strong', '');
        if (r.tier === 't3') {
          rows += bpRow('1~3월 물가 소급 (예상)', '해당 없음', '하위 45% 초과', '', '');
        } else {
          rows += bpRow('1~3월 물가 소급 (예상)', comma(r.retroTotal) + '원',
            two ? '하위 45% 이하 · 1인당 27,270원' : '하위 45% 이하', '', '');
        }
      }
      var cap = '2027년 예상 · 개정안 통과 전' + (r.unknown ? ' · 소득 구간에 따른 범위' : ' · ' + BP_TIER_LABEL[r.tier]);
      return '<p class="v18-rcap">' + cap + '</p>' +
        '<dl class="calc-receipt v18-receipt" aria-label="2027년 예상 수령액">' + rows + '</dl>';
    }

    function bpNoteHtml(st) {
      var html = '';
      if (!st.r26.eligible) {
        html += '<p class="v18-out-warn">2026년 확정 기준으로는 선정기준액을 넘어서 수급 대상이 아니에요. 2027년 선정기준액이 법정 고시 기한(2026년 12월 31일) 뒤 확정되면 복지로 모의계산으로 다시 확인해 보세요.</p>';
      }
      html += '<p class="v18-out-note">2026년 확정 기준 판정이며, 2027년 4월 이후 금액은 개정안(의안 2224166) 통과 전 예상치예요. 실제 수령액은 국민연금공단 조사로 확정돼요.</p>';
      return html;
    }

    function renderBp() {
      var st = bpState();
      bpOut.innerHTML = bpHeroHtml(st) + bp2026DlHtml(st) + bp2027DlHtml(st) + bpNoteHtml(st);
      if (window.KKULResultDetails) window.KKULResultDetails.fold(bpOut);
      var tierRows = $all('tr[data-bp-tier]');
      tierRows.forEach(function (tr) {
        tr.classList.toggle('is-active', !st.r27.unknown && tr.getAttribute('data-bp-tier') === st.tier);
      });
    }

    [bpHouseSel, bpAreaSel, bpTierSel].forEach(function (el) {
      if (el) el.addEventListener('change', renderBp);
    });
    [bpField.work, bpField.pub, bpField.other, bpField.a, bpField.general, bpField.finance, bpField.debt].forEach(function (el) {
      if (!el) return;
      el.addEventListener('input', renderBp);
      el.addEventListener('change', renderBp);
    });

    renderBp();
  }
})();

/* =====================================================================
   꿀픽온 v18 계산기 6종 스크립트 (v18-calcs.js)
   · 영구 UI/UX 표준(2026-12-27 확정): 초간결 단일 컬럼 입력 카드 +
     연한 아이스네이비(#F1F5FA) 결과 박스 + 영수증식 가로줄
   · 계산 로직은 site.js 공개 API(KP.calc*)를 그대로 쓴다. (수치 변경 없음)
   · v18.js = preview-v18.js(홈·기초연금) + 이 파일(v18-calcs.js) 순서로 합쳐진다.
   ===================================================================== */
(function () {
  'use strict';
  if (!window.KP) return;
  var KP = window.KP;

  function $(id) { return document.getElementById(id); }
  function $all(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }
  function comma(n) { return String(Math.round(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function numOf(el, fb) {
    if (!el) return fb;
    var raw = String(el.value).replace(/,/g, '').trim();
    if (raw === '') return fb;
    var v = Number(raw);
    return isFinite(v) ? v : fb;
  }
  function clampV(v, min, max, fb) {
    var n = Number(v);
    if (!isFinite(n)) return fb;
    if (n < min) return min;
    if (n > max) return max;
    return n;
  }
  function row(dt, dd, small, cls, smallCls) {
    return '<div class="calc-receipt-row' + (cls ? ' ' + cls : '') + '">' +
      '<dt>' + dt + '</dt><dd>' + dd +
      (small ? '<small' + (smallCls ? ' class="' + smallCls + '"' : '') + '>' + small + '</small>' : '') +
      '</dd></div>';
  }
  function badgeRow(text, cls) {
    return '<div class="v18-badge-row"><span class="calc-badge ' + (cls || 'is-plain') + '">' + text + '</span></div>';
  }
  function hero(num, meta, unit) {
    return '<section class="calc-hero v18-hero-soft" aria-label="핵심 계산 결과">' +
      '<p class="calc-hero-amount"><span class="calc-hero-num">' + num + '</span><span class="calc-hero-unit">' + (unit || '원') + '</span></p>' +
      '<p class="calc-hero-meta">' + meta + '</p>' +
      '</section>';
  }
  function receipt(label, rows) {
    return '<dl class="calc-receipt v18-receipt" aria-label="' + label + '">' + rows.join('') + '</dl>';
  }

  /* =================================================================
     A) 2027년 최저임금 주휴수당·실수령액 (KP.calcMinimumWage)
     ================================================================= */
  var mwOut = $('mw2-out');
  if (mwOut) {
    var mwRate = $('mw2-rate'), mwHours = $('mw2-hours'), mwHoliday = $('mw2-holiday'), mwMeal = $('mw2-meal');
    var mwFamily = $('mw2-family'), mwKids = $('mw2-kids'), mwOther = $('mw2-other'), mwRatio = $('mw2-ratio');
    var mwPen = $('mw2-ins-pen'), mwHealth = $('mw2-ins-health'), mwEmp = $('mw2-ins-emp');
    var mwTouched = false;

    var renderMw = function () {
      var hours = Math.round(clampV(numOf(mwHours, 20), 5, 40, 20));
      var auto = KP.calcMinimumWage(hours, {});
      if (!mwTouched) {
        if (mwPen) mwPen.checked = auto.autoPen;
        if (mwHealth) mwHealth.checked = auto.autoHealth;
        if (mwEmp) mwEmp.checked = auto.autoEmp;
      }
      var r = KP.calcMinimumWage(hours, {
        rate: numOf(mwRate, 10700),
        meal: mwMeal ? mwMeal.value : 'none',
        other: numOf(mwOther, 0),
        holidayMet: (mwHoliday ? mwHoliday.value : 'met') === 'met',
        family: numOf(mwFamily, 1),
        kids: numOf(mwKids, 0),
        ratio: Number(mwRatio ? mwRatio.value : 100),
        ins: {
          pen: mwPen ? mwPen.checked : auto.autoPen,
          health: mwHealth ? mwHealth.checked : auto.autoHealth,
          emp: mwEmp ? mwEmp.checked : auto.autoEmp
        }
      });

      var badge = '월 실수령 예상', bcls = 'is-fixed';
      if (r.hours < 15) { badge = '주휴수당 없음 · 주 ' + r.hours + '시간'; bcls = 'is-plain'; }
      else if (!r.holidayEligible) { badge = '주휴수당 미충족'; bcls = 'is-warn'; }

      var meta = '주 ' + r.hours + '시간 · 세전 월 ' + comma(r.gross) + '원' + (r.holidayH > 0 ? ' · 주휴 ' + r.holidayH + '시간' : '');
      var rows = [
        row('주휴수당', r.holidayH > 0 ? comma(r.holidayPay) + '원' : '없음',
          r.holidayH > 0 ? '주휴 ' + r.holidayH + '시간 · 주급 ' + comma(r.weeklyPay) + '원' : (r.hours < 15 ? '주 15시간 미만' : '요건 미충족'), '', ''),
        row('월평균 세전 환산액', comma(r.gross) + '원', '월 ' + r.monthHr + '시간 · 시급 ' + comma(r.rate) + '원', '', ''),
        row('4대보험 (근로자)', '-' + comma(r.ins) + '원',
          '국민연금 ' + comma(r.pension) + ' · 건강 ' + comma(r.health) + ' · 장기요양 ' + comma(r.ltc) + ' · 고용 ' + comma(r.emp), '', ''),
        row('소득세·지방소득세', '-' + comma(r.tax) + '원',
          '공제대상가족 ' + r.family + '명' + (r.kids > 0 ? ' · 자녀 ' + r.kids + '명' : '') + ' · 원천징수 ' + r.ratio + '%', '', ''),
        row('예상 월 실수령액', comma(r.net) + '원', '', 'is-strong', ''),
        row('2026년 같은 조건 (세전)', comma(r.gross26) + '원', '2027년 +' + comma(r.diff26) + '원', '', ''),
        row('연간 예상', '세전 ' + comma(r.annualGross) + '원', '실수령 ' + comma(r.annualNet) + '원', '', '')
      ];

      mwOut.innerHTML = badgeRow(badge, bcls) + hero('월 ' + comma(r.net), meta) +
        receipt('2027년 최저임금 계산 결과', rows) +
        (r.belowMin ? '<p class="v18-out-warn">입력한 시급 ' + comma(r.rate) + '원은 2027년 최저임금 10,700원보다 낮아요.</p>' : '') +
        '<p class="v18-out-note">4대보험·소득세는 예상치예요. 장기요양 0.9994%는 2026.12.22 국무회의 의결값으로 공포 확인이 필요하고, 소득세는 2026년 개정 간이세액표 기준이에요.</p>';
      if (window.KKULResultDetails) window.KKULResultDetails.fold(mwOut);
    };

    [mwRate, mwHours, mwOther, mwFamily, mwKids].forEach(function (el) {
      if (!el) return;
      el.addEventListener('input', renderMw);
      el.addEventListener('change', renderMw);
    });
    [mwHoliday, mwMeal, mwRatio].forEach(function (el) {
      if (el) el.addEventListener('change', renderMw);
    });
    [mwPen, mwHealth, mwEmp].forEach(function (el) {
      if (!el) return;
      el.addEventListener('change', function () { mwTouched = true; renderMw(); });
    });
    $all('.v18-preset[data-hours]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (mwHours) mwHours.value = btn.getAttribute('data-hours');
        renderMw();
      });
    });
    if (mwHours) mwHours.addEventListener('blur', function () {
      mwHours.value = Math.round(clampV(numOf(mwHours, 20), 5, 40, 20));
      renderMw();
    });
    renderMw();
  }

  /* =================================================================
     B) 2027년 월급 4대보험 변동 (KP.calcSalary2027)
     ================================================================= */
  var scOut = $('sc2-out');
  if (scOut) {
    var scSalary = $('sc2-salary');

    var renderSc = function () {
      var man = Math.round(clampV(numOf(scSalary, 300), 50, 2000, 300));
      var r = KP.calcSalary2027(man);
      var d = r.diff;
      var badge = d > 0 ? '2027년 1월부터 월 +' + comma(d) + '원' : '변동 없음';
      var bcls = d > 0 ? 'is-est' : 'is-plain';

      var line = function (label, key) {
        var delta = r.y27[key] - r.y26[key];
        return row(label, comma(r.y27[key]) + '원',
          '2026년 ' + comma(r.y26[key]) + '원' + (delta === 0 ? ' · 변동 없음' : '보다 +' + comma(delta) + '원'),
          '', delta > 0 ? 'v18-delta-up' : '');
      };
      var rows = [
        line('국민연금 (5.0%)', 'pension'),
        line('건강보험 (3.595%)', 'health'),
        line('장기요양 (13.90%)', 'ltc'),
        line('고용보험 (0.9%)', 'emp'),
        row('2027년 월 합계', comma(r.y27.total) + '원',
          '2026년 ' + comma(r.y26.total) + '원 · 월 +' + comma(d) + '원 · 연 +' + comma(r.annualDiff) + '원', 'is-strong', ''),
        row('2026년 월 합계', comma(r.y26.total) + '원', '국민연금 4.75% · 장기요양 13.14%', '', '')
      ];

      scOut.innerHTML = badgeRow(badge, bcls) + hero('월 ' + comma(r.y27.total), '2027년 4대보험 본인 부담 · 월급 ' + KP.formatWon(r.salaryMan)) +
        receipt('2027년 4대보험 변동 계산 결과', rows) +
        (r.capped ? '<p class="v18-out-warn">국민연금은 기준소득월액 상한 659만 원까지만 부과돼요.</p>' : '') +
        '<p class="v18-out-note">2026.12.27 확인 기준이에요. 장기요양 0.9994%는 2026.12.22 국무회의 의결(2027년 1월분부터) 기준이고, 각 보험료는 10원 미만을 버려 실제 급여명세서와 몇 원 차이가 날 수 있어요.</p>';
      if (window.KKULResultDetails) window.KKULResultDetails.fold(scOut);
    };

    if (scSalary) {
      scSalary.addEventListener('input', renderSc);
      scSalary.addEventListener('change', renderSc);
      scSalary.addEventListener('blur', function () {
        scSalary.value = Math.round(clampV(numOf(scSalary, 300), 50, 2000, 300));
        renderSc();
      });
    }
    $all('.v18-preset[data-salary]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (scSalary) scSalary.value = btn.getAttribute('data-salary');
        renderSc();
      });
    });
    renderSc();
  }

  /* =================================================================
     C) 프리랜서 원천징수 3.3% → 2.2% (KP.calcFreelancer)
     ================================================================= */
  var fcOut = $('fc2-out');
  if (fcOut) {
    var fcAmount = $('fc2-amount'), fcJob = $('fc2-job');

    var renderFc = function () {
      var amount = Math.round(clampV(numOf(fcAmount, 500), 0, 2000, 500));
      var job = fcJob ? fcJob.value : 'general';
      var r = KP.calcFreelancer(amount, job);
      var d = r.netDiff;

      var badge, bcls;
      if (r.excluded) { badge = '3.3% 유지'; bcls = 'is-plain'; }
      else if (d > 0) { badge = '실수령 +' + comma(d) + '원'; bcls = 'is-fixed'; }
      else { badge = '차이 없음'; bcls = 'is-plain'; }

      var rows = [
        row('지급액', KP.formatWon(r.amountMan), r.jobLabel + (r.excluded ? ' · 3.3% 유지' : ' · 2.2%'), '', ''),
        row('2026년 원천징수 (3.3%)', comma(r.tax26) + '원', '소득세 ' + comma(r.income26) + '원 + 지방소득세 ' + comma(r.local26) + '원', '', ''),
        row('2027년 원천징수 (' + (r.excluded ? '3.3%' : '2.2%') + ')', comma(r.tax27) + '원', '소득세 ' + comma(r.income27) + '원 + 지방소득세 ' + comma(r.local27) + '원', '', ''),
        row('원천징수 차이', r.taxDiff !== 0 ? '-' + comma(r.taxDiff) + '원' : '0원', r.taxDiff !== 0 ? '2027년에 덜 떼는 세금' : '2026년과 같음', '', ''),
        row('2027년 실수령액', comma(r.net27) + '원', d > 0 ? '2026년보다 +' + comma(d) + '원' : '2026년과 같음', 'is-strong', d > 0 ? 'v18-delta-up' : ''),
        row('2026년 실수령액', comma(r.net26) + '원', '2026년 12월 31일까지 지급분', '', '')
      ];

      fcOut.innerHTML = badgeRow(badge, bcls) +
        hero(comma(r.net27), '지급액 ' + KP.formatWon(r.amountMan) + ' · ' + (r.excluded ? r.jobLabel : '2027년 1월 이후 지급')) +
        receipt('프리랜서 원천징수 계산 결과', rows) +
        (r.excluded ? '<p class="v18-out-warn">' + r.jobLabel + '은 2027년에도 3.3%가 그대로 유지돼요.</p>' : '') +
        '<p class="v18-out-note">2027년 2.2%는 미리 떼는 세금만 줄어드는 거라 5월 종합소득세 총 세액은 그대로예요. 기준은 일한 날이 아니라 지급일이에요.</p>';
      if (window.KKULResultDetails) window.KKULResultDetails.fold(fcOut);
    };

    if (fcAmount) {
      fcAmount.addEventListener('input', renderFc);
      fcAmount.addEventListener('change', renderFc);
      fcAmount.addEventListener('blur', function () {
        fcAmount.value = Math.round(clampV(numOf(fcAmount, 500), 0, 2000, 500));
        renderFc();
      });
    }
    if (fcJob) fcJob.addEventListener('change', renderFc);
    $all('.v18-preset[data-amount]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (fcAmount) fcAmount.value = btn.getAttribute('data-amount');
        renderFc();
      });
    });
    renderFc();
  }

  /* =================================================================
     D) 연금저축·IRP 세액공제 (KP.calcPension)
     ================================================================= */
  var pcOut = $('pc2-out');
  if (pcOut) {
    var pcPension = $('pc2-pension'), pcIrp = $('pc2-irp'), pcBand = $('pc2-band'), pcTax = $('pc2-tax');

    var renderPc = function () {
      var p = Math.round(clampV(numOf(pcPension, 460), 0, 900, 460));
      var i = Math.round(clampV(numOf(pcIrp, 0), 0, 900, 0));
      var taxRaw = pcTax ? String(pcTax.value).replace(/,/g, '').trim() : '';
      var taxVal = taxRaw === '' ? null : Number(taxRaw);
      if (taxVal !== null && (!isFinite(taxVal) || taxVal < 0)) taxVal = null;
      var r = KP.calcPension(p, i, pcBand ? pcBand.value : 'low', taxVal);
      var rateLabel = r.rate === 0.165 ? '16.5%' : '13.2%';
      var bandLabel = r.band === 'low' ? '총급여 5,500만 원 이하' : '총급여 5,500만 원 초과';

      var badge, bcls;
      if (r.hasTax && r.cappedByTax) { badge = '결정세액 한도 ' + KP.formatWon(r.effective); bcls = 'is-warn'; }
      else if (r.qualified >= 900) { badge = '900만 원 한도 달성'; bcls = 'is-fixed'; }
      else if (r.qualified <= 0) { badge = '납입 전'; bcls = 'is-plain'; }
      else { badge = '한도 채우면 +' + KP.formatWon(r.extra); bcls = 'is-est'; }

      var rows = [
        row('공제 대상 금액', KP.formatWon(r.qualified), '연금저축 ' + KP.formatWon(r.pensionCounted) + ' · IRP·DC ' + KP.formatWon(r.irpCounted), '', ''),
        row('세액공제율', rateLabel, bandLabel + ' · 지방소득세 포함', '', ''),
        row('최대 세액공제 효과', KP.formatWon(r.credit), '낼 세금이 충분할 때', 'is-strong', ''),
        row('연금저축 남은 한도', KP.formatWon(r.pensionLeft), '연금저축 단독 한도 600만 원', '', ''),
        row('합산 남은 한도', KP.formatWon(r.totalLeft), r.totalLeft > 0 ? 'IRP·DC로 채우면 +' + KP.formatWon(r.extra) : '900만 원 한도 달성', '', '')
      ];
      if (r.hasTax) {
        rows.push(row('결정세액 기준 실제 공제', KP.formatWon(r.effective),
          r.cappedByTax ? '결정세액 ' + KP.formatWon(r.tax) + '에서 멈춤 · ' + KP.formatWon(r.unusedCredit) + ' 이월 없음'
            : '결정세액 ' + KP.formatWon(r.tax) + ' 안에서 모두 적용', '', ''));
      } else {
        rows.push(row('결정세액 기준 실제 공제', '결정세액 미입력', '올해 예상 결정세액을 넣으면 실제 적용액을 계산해요', '', ''));
      }

      pcOut.innerHTML = badgeRow(badge, bcls) +
        hero(comma(Math.round(r.credit * 10000)), '최대 세액공제 효과 · ' + rateLabel + ' · 지방소득세 포함') +
        receipt('연금저축·IRP 세액공제 계산 결과', rows) +
        (r.pensionExcess > 0 ? '<p class="v18-out-warn">연금저축에 600만 원을 넘겨 넣은 ' + KP.formatWon(r.pensionExcess) + '은 세액공제 대상이 아니에요.</p>' : '') +
        (r.irpExcess > 0 ? '<p class="v18-out-warn">IRP·DC 납입액 중 ' + KP.formatWon(r.irpExcess) + '은 합산 한도 900만 원을 넘어 공제에서 빠져요.</p>' : '') +
        '<p class="v18-out-note">세액공제는 결정세액에서 빼는 금액이라 낼 세금이 없으면 효과도 0원이에요. 실제 환급액은 기납부세액에 따라 달라져요.</p>';
      if (window.KKULResultDetails) window.KKULResultDetails.fold(pcOut);
    };

    [pcPension, pcIrp, pcTax].forEach(function (el) {
      if (!el) return;
      el.addEventListener('input', renderPc);
      el.addEventListener('change', renderPc);
      el.addEventListener('blur', renderPc);
    });
    if (pcBand) pcBand.addEventListener('change', renderPc);
    $all('.v18-preset[data-pension]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (pcPension) pcPension.value = btn.getAttribute('data-pension');
        if (pcIrp) pcIrp.value = btn.getAttribute('data-irp');
        renderPc();
      });
    });
    renderPc();
  }

  /* =================================================================
     E) 디지털 온누리 혜택 (KP.calcOnnuri)
     ================================================================= */
  var oncOut = $('onc-out');
  if (oncOut) {
    var oncAmount = $('onc-amount'), oncPlace = $('onc-place');

    var renderOnc = function () {
      var amount = Math.round(clampV(numOf(oncAmount, 50), 1, 100, 50));
      var place = oncPlace ? oncPlace.value : 'market';
      var r = KP.calcOnnuri(amount, place);
      var d = Math.round(r.diff * 10000);
      var totalRate = Math.round((0.05 + r.refundRate) * 100);
      var badge = d > 0 ? '2027년 +' + comma(d) + '원' : '혜택 0원';
      var bcls = d > 0 ? 'is-est' : 'is-plain';

      var rows = [
        row('지금 구매 (2026년)', '최종 부담 ' + KP.formatWon(r.finalNow), '할인 없음 · 액면가 구매', '', ''),
        row('2027년 결제가', KP.formatWon(r.payAtBuy27), '선할인 5% · ' + KP.formatWon(r.discount27) + ' 할인', '', ''),
        row('2027년 환급', '+' + KP.formatWon(r.refund27), r.placeLabel + ' · ' + r.refundText + ' 즉시 환급', '', ''),
        row('2027년 최종 부담', KP.formatWon(r.final27), '결제가에서 환급을 뺀 금액', '', ''),
        row('2027년 혜택', KP.formatWon(r.benefit27), '지금 구매보다 +' + comma(d) + '원', 'is-strong', ''),
        row('2026년 7% 할인 (종료)', KP.formatWon(r.benefit26), '12월 24일 오후 3시 예산 소진 종료', '', '')
      ];

      oncOut.innerHTML = badgeRow(badge, bcls) +
        hero(comma(Math.round(r.benefit27 * 10000)), r.placeLabel + ' · 선할인 5% + 환급 ' + r.refundText + ' = ' + totalRate + '%') +
        receipt('디지털 온누리 혜택 계산 결과', rows) +
        '<p class="v18-out-note">2026년 7% 할인은 12월 24일 오후 3시 예산 소진으로 종료됐고, 2027년 1월 1일 이후 구매분부터 환급 대상이에요. 환급률은 2026.12.23 중기부 발표 기준이에요.</p>';
      if (window.KKULResultDetails) window.KKULResultDetails.fold(oncOut);
    };

    if (oncAmount) {
      oncAmount.addEventListener('input', renderOnc);
      oncAmount.addEventListener('change', renderOnc);
      oncAmount.addEventListener('blur', function () {
        oncAmount.value = Math.round(clampV(numOf(oncAmount, 50), 1, 100, 50));
        renderOnc();
      });
    }
    if (oncPlace) oncPlace.addEventListener('change', renderOnc);
    $all('.v18-preset[data-amount]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (oncAmount) oncAmount.value = btn.getAttribute('data-amount');
        renderOnc();
      });
    });
    renderOnc();
  }

  /* =================================================================
     F) 혼인세액공제 vs 혼인지원금 (KP.calcMarriage)
     ================================================================= */
  var mvOut = $('mv2-out');
  if (mvOut) {
    var mvMe = $('mv2-me'), mvSp = $('mv2-sp'), mvMeOther = $('mv2-me-other'), mvSpOther = $('mv2-sp-other');

    var renderMv = function () {
      var me = Math.round(clampV(numOf(mvMe, 80), 0, 5000, 80));
      var sp = Math.round(clampV(numOf(mvSp, 20), 0, 5000, 20));
      var meO = clampV(numOf(mvMeOther, 0), 0, 5000, 0);
      var spO = clampV(numOf(mvSpOther, 0), 0, 5000, 0);
      var r = KP.calcMarriage(me, sp, meO, spO);

      var badge = r.credit26 > 0 ? '확정 · 2026년 12월 신고' : '공제 효과 0원';
      var bcls = r.credit26 > 0 ? 'is-fixed' : 'is-plain';

      var partRow = function (label, part) {
        var note = '소득세 ' + KP.formatWon(part.incomeTax) + ' + 지방 ' + KP.formatWon(part.localTax);
        if (part.tax <= 0) note = '낼 세금 없음';
        else if (part.remain <= 0) note = '다른 세액공제로 남은 세액 없음';
        else if (part.capped) note += ' · 남은 세액 ' + KP.formatWon(part.remain) + ' 한도';
        return row(label, KP.formatWon(part.total), note, '', '');
      };
      var diff = Math.abs(r.diff);
      var rows = [
        partRow('본인 공제', r.a),
        partRow('배우자 공제', r.b),
        row('2026년 혼인세액공제 합계', KP.formatWon(r.credit26), '2027년 1~2월 연말정산 때 차감', 'is-strong', ''),
        row('2027년 혼인지원금 (정부안)', KP.formatWon(r.grant27), '미확정 · 건강가정기본법 개정안 심사 중', '', ''),
        row('두 제도 차이', diff > 0 ? KP.formatWon(diff) : '0원', r.grant27 >= r.credit26 ? '지원금이 더 크지만 미확정' : '혼인세액공제가 더 큼', '', '')
      ];

      var tip = KP.marriageTip(r) || '';
      mvOut.innerHTML = badgeRow(badge, bcls) +
        hero(comma(Math.round(r.credit26 * 10000)), '2026년 혼인세액공제 · 본인 ' + KP.formatWon(r.a.total) + ' + 배우자 ' + KP.formatWon(r.b.total)) +
        receipt('혼인세액공제·혼인지원금 비교 결과', rows) +
        '<p class="v18-out-note">2027년 혼인지원금은 정부안(부부 100만 원)이며 근거 법안(의안 2222265)이 국회 심사 중이라 지급이 확정되지 않았어요. 미확정 지원금을 근거로 신고 시기를 추천하지 않아요.</p>' +
        (tip ? '<p class="v18-out-note">' + tip + '</p>' : '');
      if (window.KKULResultDetails) window.KKULResultDetails.fold(mvOut);
    };

    [mvMe, mvSp, mvMeOther, mvSpOther].forEach(function (el) {
      if (!el) return;
      el.addEventListener('input', renderMv);
      el.addEventListener('change', renderMv);
      el.addEventListener('blur', renderMv);
    });
    $all('.v18-preset[data-me]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (mvMe) mvMe.value = btn.getAttribute('data-me');
        if (mvSp) mvSp.value = btn.getAttribute('data-sp');
        renderMv();
      });
    });
    renderMv();
  }

  /* =================================================================
     G) 퇴직금 · 퇴직소득세 (v19) — 근로자퇴직급여 보장법·소득세법 제48조/제55조
        · 1일 평균임금 = 퇴직 전 3개월 임금총액(상여·연차 3/12 포함) ÷ 3개월 총일수
        · 법정 퇴직금 = 1일 평균임금 × 30일 × 재직일수 ÷ 365 (1년 미만·주 15시간 미만 제외)
        · 세법상 근속연수 = 1년 미만 기간 있으면 1년으로 올림
        · 근속연수공제 → 환산급여 → 환산급여공제 → 기본세율 → × 근속연수 ÷ 12 → 지방세 10%
     ================================================================= */
  var svOut = $('sv-out');
  if (svOut) {
    var svHire = $('sv-hire'), svLeave = $('sv-leave'), svPay = $('sv-pay');
    var svBonus = $('sv-bonus'), svLeavePay = $('sv-leavepay'), svWeekly = $('sv-weekly'), svOrdinary = $('sv-ordinary');

    function svDate(str) {
      var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(str || ''));
      if (!m) return null;
      var y = Number(m[1]), mo = Number(m[2]), d = Number(m[3]);
      var dt = new Date(Date.UTC(y, mo - 1, d));
      if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return null;
      return dt;
    }
    function svDays(a, b) { return Math.round((b.getTime() - a.getTime()) / 86400000); }
    function svSubMonths(d, m) {
      var first = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - m, 1));
      var yy = first.getUTCFullYear(), mm = first.getUTCMonth();
      var lastDay = new Date(Date.UTC(yy, mm + 1, 0)).getUTCDate();
      return new Date(Date.UTC(yy, mm, Math.min(d.getUTCDate(), lastDay)));
    }
    function svAnniv(d, k) {
      var y = d.getUTCFullYear() + k, mo = d.getUTCMonth();
      var lastDay = new Date(Date.UTC(y, mo + 1, 0)).getUTCDate();
      return new Date(Date.UTC(y, mo, Math.min(d.getUTCDate(), lastDay)));
    }
    function svTaxYears(hire, leave) {
      var y = leave.getUTCFullYear() - hire.getUTCFullYear();
      if (svAnniv(hire, y).getTime() > leave.getTime()) y -= 1;
      if (y < 0) y = 0;
      return svAnniv(hire, y).getTime() === leave.getTime() ? y : y + 1;
    }
    function svTaxBase(amount) {
      var br = [[14000000, 0.06, 0], [50000000, 0.15, 1260000], [88000000, 0.24, 5760000],
        [150000000, 0.35, 15440000], [300000000, 0.38, 19940000], [500000000, 0.40, 25940000],
        [1000000000, 0.42, 35940000], [Infinity, 0.45, 65940000]];
      for (var i = 0; i < br.length; i++) {
        if (amount <= br[i][0]) return Math.max(0, amount * br[i][1] - br[i][2]);
      }
      return 0;
    }
    function svFmtDate(d) { return d.getUTCFullYear() + '.' + (d.getUTCMonth() + 1) + '.' + d.getUTCDate(); }

    var renderSv = function () {
      var hire = svDate(svHire ? svHire.value : ''), leave = svDate(svLeave ? svLeave.value : '');
      var payMan = Math.round(clampV(numOf(svPay, 900), 0, 200000, 900));
      var bonusMan = Math.round(clampV(numOf(svBonus, 0), 0, 200000, 0));
      var leaveMan = Math.round(clampV(numOf(svLeavePay, 0), 0, 100000, 0));
      var weeklyOk = (svWeekly ? svWeekly.value : 'over') !== 'under';

      if (!hire || !leave) {
        svOut.innerHTML = badgeRow('날짜를 확인해 주세요', 'is-warn') + hero('0', '입사일과 퇴사일을 입력하면 바로 계산돼요') +
          '<p class="v18-out-warn">입사일과 퇴사일을 날짜 형식으로 입력해 주세요.</p>';
        return;
      }
      if (svDays(hire, leave) < 0) {
        svOut.innerHTML = badgeRow('날짜 확인 필요', 'is-warn') + hero('0', '퇴사일이 입사일보다 빨라요') +
          '<p class="v18-out-warn">퇴사일은 입사일 이후여야 해요. 퇴사일에는 마지막 근무일 다음 날을 넣어 주세요.</p>';
        return;
      }

      var days = svDays(hire, leave);
      var start3 = svSubMonths(leave, 3);
      var days3 = svDays(start3, leave);
      var total3 = payMan * 10000 + (bonusMan * 10000) * 3 / 12 + (leaveMan * 10000) * 3 / 12;
      var avg = days3 > 0 ? total3 / days3 : 0;
      var oneYear = svAnniv(hire, 1).getTime() <= leave.getTime();
      var ok = oneYear && weeklyOk;
      var ordinaryRaw = svOrdinary ? Number(svOrdinary.value) : 0;
      var ordinary = isFinite(ordinaryRaw) && ordinaryRaw > 0 ? Math.min(100000000, ordinaryRaw) : 0;
      var wageBasis = Math.max(avg, ordinary);
      var sev = ok ? Math.round(wageBasis * 30 * days / 365) : 0;

      var taxYears = ok ? svTaxYears(hire, leave) : 0;
      var dedYears = 0, hwan = 0, dedHwan = 0, taxBaseAmt = 0, hwanTax = 0, tax = 0, local = 0, totalTax = 0, net = 0;
      if (ok) {
        if (taxYears <= 5) dedYears = 1000000 * taxYears;
        else if (taxYears <= 10) dedYears = 5000000 + 2000000 * (taxYears - 5);
        else if (taxYears <= 20) dedYears = 15000000 + 2500000 * (taxYears - 10);
        else dedYears = 40000000 + 3000000 * (taxYears - 20);
        dedYears = Math.min(dedYears, sev);
        hwan = taxYears > 0 ? (sev - dedYears) * 12 / taxYears : 0;
        if (hwan <= 8000000) dedHwan = hwan;
        else if (hwan <= 70000000) dedHwan = 8000000 + (hwan - 8000000) * 0.6;
        else if (hwan <= 100000000) dedHwan = 45200000 + (hwan - 70000000) * 0.55;
        else if (hwan <= 300000000) dedHwan = 61700000 + (hwan - 100000000) * 0.45;
        else dedHwan = 151700000 + (hwan - 300000000) * 0.35;
        taxBaseAmt = Math.max(0, hwan - dedHwan);
        hwanTax = svTaxBase(taxBaseAmt);
        tax = Math.round(hwanTax / 12 * taxYears);
        local = Math.round(tax * 0.1);
        totalTax = tax + local;
        net = sev - totalTax;
      }

      var badge, bcls;
      if (!weeklyOk) { badge = '주 15시간 미만 · 적용 제외'; bcls = 'is-warn'; }
      else if (!oneYear) { badge = '1년 미만 · 지급 의무 없음'; bcls = 'is-warn'; }
      else { badge = '법정 퇴직금 지급 대상'; bcls = 'is-fixed'; }

      var meta = ok
        ? '예상 세전 퇴직금 ' + comma(sev) + '원 · 근속 ' + taxYears + '년(' + comma(days) + '일)'
        : '재직 ' + comma(days) + '일 · ' + (weeklyOk ? '계속근로 1년 미만' : '4주 평균 주 15시간 미만');

      var lastDay = new Date(leave.getTime() - 86400000);
      var rows = [
        row('1일 평균임금', comma(Math.round(avg)) + '원',
          '3개월 임금 ' + comma(total3) + '원 ÷ ' + days3 + '일 (' + svFmtDate(start3) + '~' + svFmtDate(lastDay) + ')', '', ''),
        row('적용 1일 임금', comma(Math.round(wageBasis)) + '원', ordinary > 0 ? '평균임금과 입력한 통상임금 중 큰 값 적용' : '통상임금 미입력 · 평균임금 기준 추정', '', ''),
        row('예상 퇴직금 (세전)', comma(sev) + '원',
          ok ? '적용 1일 임금 × 30일 × ' + comma(days) + '일 ÷ 365'
             : (weeklyOk ? '계속근로 1년 미만 · 법정 지급 의무 없음' : '주 15시간 미만 · 퇴직급여제도 적용 제외'), '', ''),
        row('근속연수공제', comma(dedYears) + '원',
          taxYears ? '세법상 근속연수 ' + taxYears + '년 (1년 미만 기간은 1년으로 올림)' : '지급 대상 아님', '', ''),
        row('환산급여', comma(Math.round(hwan)) + '원',
          taxYears ? '환산급여공제 ' + comma(Math.round(dedHwan)) + '원 차감 → 과세표준 ' + comma(Math.round(taxBaseAmt)) + '원' : '—', '', ''),
        row('퇴직소득세', comma(tax) + '원',
          taxYears ? '환산산출세액 ' + comma(Math.round(hwanTax)) + '원 × ' + taxYears + '년 ÷ 12' : '—', '', ''),
        row('지방소득세', comma(local) + '원', taxYears ? '퇴직소득세의 10%' : '—', '', ''),
        row('예상 실수령액', comma(net) + '원',
          ok ? '세전 퇴직금 − 세금 ' + comma(totalTax) + '원' : '지급 대상 아님', 'is-strong', '')
      ];

      var irpHtml = '';
      if (ok) {
        var irpRows = [
          row('IRP 이전 시 세금', '0원', '퇴직소득세 과세이연 · 퇴직일 현재 연금계좌 또는 퇴직 후 60일 이내 입금', '', ''),
          row('연금수령 10년 이하', totalTax > 0 ? '약 ' + comma(Math.round(totalTax * 0.7)) + '원' : '0원',
            '30% 감면(원천징수세율 70%) · 10~20년 40% · 20년 초과 50%', '', '')
        ];
        irpHtml = '<p class="v18-rcap">IRP·연금계좌로 받으면 (세액 이연 참고)</p>' +
          receipt('IRP 세액 이연 참고', irpRows);
      }

      var warn = '';
      if (!weeklyOk) warn = '<p class="v18-out-warn">4주간을 평균하여 1주간의 소정근로시간이 15시간 미만이면 퇴직급여제도 적용 제외 대상이에요. (근로자퇴직급여 보장법 제4조)</p>';
      else if (!oneYear) warn = '<p class="v18-out-warn">계속근로기간이 1년 미만이면 법정 퇴직금 지급 의무가 없어요. 다만 회사 취업규칙·근로계약에서 더 유리하게 정했다면 받을 수 있어요.</p>';

      if (ok && !ordinary) warn += '<p class="v18-out-warn">통상임금이 미입력되어 평균임금만으로 계산한 예상치입니다. 1일 통상임금이 더 높다면 입력하여 다시 계산하세요.</p>';
      var note = '<p class="v18-out-note">실제 퇴직금·세액은 회사 급여명세서·고용노동부·국세청에서 확인하세요. 입력한 통상임금이 평균임금보다 높으면 통상임금을 적용합니다. 상여금·연차수당은 조건을 충족하는 연간 금액의 3개월분(× 3/12)으로 단순화하여 반영합니다.</p>';

      svOut.innerHTML = badgeRow(badge, bcls) + hero(comma(net), meta) +
        receipt('퇴직금·퇴직소득세 계산 결과', rows) + irpHtml + warn + note;
      if (window.KKULResultDetails) window.KKULResultDetails.fold(svOut);
    };

    [svHire, svLeave, svPay, svBonus, svLeavePay, svWeekly, svOrdinary].forEach(function (el) {
      if (!el) return;
      el.addEventListener('input', renderSv);
      el.addEventListener('change', renderSv);
    });
    [svPay, svBonus, svLeavePay].forEach(function (el) {
      if (!el) return;
      el.addEventListener('blur', function () {
        var fb = el === svPay ? 900 : 0;
        var max = el === svLeavePay ? 100000 : 200000;
        el.value = Math.round(clampV(numOf(el, fb), 0, max, fb));
        renderSv();
      });
    });
    $all('.v18-preset[data-hire]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (svHire) svHire.value = btn.getAttribute('data-hire');
        if (svLeave) svLeave.value = btn.getAttribute('data-leave');
        if (svPay) svPay.value = btn.getAttribute('data-pay');
        if (svBonus) svBonus.value = btn.getAttribute('data-bonus') || '0';
        if (svLeavePay) svLeavePay.value = btn.getAttribute('data-leavepay') || '0';
        if (svWeekly) svWeekly.value = btn.getAttribute('data-weekly') || 'over';
        if (svOrdinary) svOrdinary.value = '';
        renderSv();
      });
    });
    renderSv();
  }
})();


/* V55 — UI only. Future calculator pages using the standard sections are
   normalized to result + comparison / related tools / official sources / FAQ. */
(function () {
  'use strict';
  if (!document.body.classList.contains('v26-calc')) return;
  var column = document.querySelector('main > .v18-col.v18-slim');
  if (!column) return;
  var tools = column.querySelector('section[aria-labelledby$="-tools-title"]');
  var sources = column.querySelector('section[aria-labelledby$="-src-title"]');
  if (tools && sources && tools.parentNode === sources.parentNode &&
      (sources.compareDocumentPosition(tools) & Node.DOCUMENT_POSITION_FOLLOWING)) {
    sources.parentNode.insertBefore(tools, sources);
  }
})();


/* V56 — count actual calculator links in each generated directory section.
   No manually maintained totals: newly generated cards are included automatically. */
(function () {
  'use strict';
  function initializeToolCounts() {
    document.querySelectorAll('.kkul-tool-groups').forEach(function (root) {
      function updateCounts() {
        var sections = new Map();
        root.querySelectorAll('.kkul-tool-group[id]').forEach(function (section) {
          sections.set(section.id, section);
        });
        root.querySelectorAll('.kkul-tool-group-nav a[href^="#"]').forEach(function (link) {
          var section = sections.get(link.getAttribute('href').slice(1));
          if (!section) return;
          var urls = new Set();
          section.querySelectorAll('.v18-tool-grid .v18-tool-card[href]').forEach(function (card) {
            try {
              var url = new URL(card.getAttribute('href'), document.baseURI);
              if (url.origin === location.origin && url.pathname.startsWith('/tools/')) {
                urls.add(url.pathname);
              }
            } catch (e) { /* Ignore malformed URLs; never break calculator navigation. */ }
          });
          var count = link.querySelector('.kkul-tool-count');
          if (!count) {
            count = document.createElement('span');
            count.className = 'kkul-tool-count';
            link.appendChild(count);
          }
          var total = String(urls.size);
          if (count.textContent !== total) count.textContent = total;
          var title = section.querySelector('h2');
          if (title) {
            var label = title.textContent.trim() + ' 계산기 ' + total + '개';
            if (link.getAttribute('aria-label') !== label) link.setAttribute('aria-label', label);
          }
        });
      }
      updateCounts();
      // Also handles future client-side insertion/removal without hardcoded totals.
      if (typeof MutationObserver !== 'undefined') {
        var observer = new MutationObserver(updateCounts);
        observer.observe(root, {childList: true, subtree: true, attributes: true, attributeFilter: ['href']});
      }
    });
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initializeToolCounts, {once: true});
  } else {
    initializeToolCounts();
  }
})();

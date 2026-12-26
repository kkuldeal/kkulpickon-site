/* 꿀픽온 (kkulpickon.com) v9 - category filter, calculators, checklist */
(function (root) {
  'use strict';

  var TABS = ['all', 'welfare', 'tax', 'life', 'tools'];
  var TAB_COPY = {
    all: ['최근 글', '지금 챙겨야 할 지원금·세금·생활 절약 정보만 모았어요.'],
    welfare: ['지원금·복지', '몰라서 못 받거나 기간 놓쳐 사라지는 지원금, 미리 챙겨 드려요.'],
    tax: ['세금·금융', '복잡한 세금·공제·금융 혜택, 한 푼이라도 더 아끼는 기준을 알려 드려요.'],
    life: ['생활·꿀팁', '바뀌는 할인·환급 혜택과 일상에서 바로 써먹는 절약 팁을 담았어요.'],
    tools: ['혜택 계산기', '내 금액만 넣으면 유불리를 바로 비교해 드려요.']
  };
  var ONNURI_PLACES = {
    market: { label: '전통시장', refund: 0.05, refundText: '5%' },
    local: { label: '비수도권 골목', refund: 0.03, refundText: '3%' },
    metro: { label: '수도권 골목', refund: 0.02, refundText: '2%' }
  };

  function clampNum(v, min, max, fallback) {
    var n = Number(v);
    if (!isFinite(n)) return fallback;
    if (n < min) return min;
    if (n > max) return max;
    return n;
  }
  function comma(n) {
    return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }
  function formatWon(man) {
    var won = Math.round(Number(man) * 10000);
    var neg = won < 0;
    won = Math.abs(won);
    var manPart = Math.floor(won / 10000);
    var rest = won % 10000;
    var out;
    if (manPart > 0 && rest === 0) out = comma(manPart) + '만 원';
    else if (manPart > 0) out = comma(manPart) + '만 ' + comma(rest) + '원';
    else out = comma(rest) + '원';
    return (neg ? '-' : '') + out;
  }

  /* 디지털 온누리: 금액(만 원), 사용처 -> 2026년 7% vs 2027년 5% + 환급 */
  function calcOnnuri(amountMan, placeKey) {
    var amount = clampNum(amountMan, 0, 100, 0);
    var p = ONNURI_PLACES[placeKey] || ONNURI_PLACES.market;
    var benefit26 = amount * 0.07;
    var pay26 = amount - benefit26;
    var discount27 = amount * 0.05;
    var refund27 = amount * p.refund;
    var benefit27 = discount27 + refund27;
    var payAtBuy27 = amount - discount27;
    var final27 = payAtBuy27 - refund27;
    return {
      amount: amount, placeKey: placeKey, placeLabel: p.label,
      refundRate: p.refund, refundText: p.refundText,
      pay26: pay26, benefit26: benefit26,
      discount27: discount27, refund27: refund27,
      payAtBuy27: payAtBuy27, final27: final27, benefit27: benefit27,
      diff: benefit27 - benefit26
    };
  }
  function onnuriVerdict(r) {
    var d = Math.round(r.diff * 10000);
    if (d > 0) {
      return '2027년에 사는 게 ' + comma(d) + '원 더 유리해요. ' + r.placeLabel + '에서 쓸 금액이라면 2027년 1월 1일 이후 5% 할인·환급 구조로 사는 편이 낫고, 2026년 7% 할인은 12월 24일 오후 3시 조기 종료됐어요.';
    }
    if (d === 0) {
      return '두 시기의 혜택이 같아요(2026년 7%, 2027년 5%+' + r.refundText + '). 다만 2026년 7% 할인은 12월 24일 오후 3시 예산 소진으로 조기 종료돼, 지금은 액면가로만 살 수 있어요.';
    }
    return '2026년 7% 할인 기준으로는 지금 사는 게 ' + comma(-d) + '원 더 유리했지만, 7% 할인은 12월 24일 오후 3시 조기 종료됐어요.';
  }

  /* 혼인세액공제(지방소득세 포함) vs 2027년 혼인지원금(부부 100만 원, 법안 통과 가정) */
  function calcMarriage(myTaxMan, spouseTaxMan) {
    var me = clampNum(myTaxMan, 0, 5000, 0);
    var sp = clampNum(spouseTaxMan, 0, 5000, 0);
    function one(tax) {
      var incomeTax = Math.min(tax, 50);
      var localTax = incomeTax * 0.10;
      return { incomeTax: incomeTax, localTax: localTax, total: incomeTax + localTax, capped: tax < 50 };
    }
    var a = one(me);
    var b = one(sp);
    var credit26 = a.total + b.total;
    var grant27 = 100;
    return {
      me: me, sp: sp, a: a, b: b,
      credit26: credit26, grant27: grant27, diff: grant27 - credit26
    };
  }
  function marriageVerdict(r) {
    var d = Math.round(r.diff * 10000);
    if (d > 0) return '2027년 1월 이후 신고가 ' + formatWon(r.diff) + ' 더 유리해요. 단, 2027년 혼인지원금은 근거 법안이 통과돼야 실제로 지급돼요.';
    if (d < 0) return '2026년 12월 31일까지 신고하는 쪽이 ' + formatWon(-r.diff) + ' 더 유리해요. 창구 마감 전에 접수하세요.';
    return '두 시기의 혜택이 비슷해요. 12월 신고는 법이 이미 시행 중이라 확정된 혜택이에요.';
  }
  function marriageTip(r) {
    var tips = [];
    if (r.me > 0 && r.sp <= 0) {
      tips.push('배우자 산출세액이 0원이면 배우자 몫 50만 원은 0원이에요(이월 불가). 대신 배우자의 연간 소득금액이 100만 원 이하(근로소득만 있으면 총급여 500만 원 이하)라면 12월 31일까지 신고할 때 배우자 기본공제 150만 원을 받을 수 있어요. 과세표준 1,400만~5,000만 원(세율 15%) 구간이면 소득세 22만 5,000원, 개인지방소득세까지 25만 원 안팎이 함께 줄어요.');
    } else if (r.me <= 0 && r.sp > 0) {
      tips.push('본인 산출세액이 0원이면 본인 몫 50만 원은 0원이에요(이월 불가). 대신 본인의 연간 소득금액이 100만 원 이하(근로소득만 있으면 총급여 500만 원 이하)라면 12월 31일까지 신고할 때 배우자 쪽에서 기본공제 150만 원을 받을 수 있어요. 과세표준 1,400만~5,000만 원(세율 15%) 구간이면 소득세 22만 5,000원, 개인지방소득세까지 25만 원 안팎이에요.');
    } else if (r.me <= 0 && r.sp <= 0) {
      tips.push('두 사람 모두 산출세액이 0원이면 12월 신고로 돌려받는 금액은 0원이에요. 1월 신고가 유리해 보이지만, 건강가정기본법 개정안이 통과돼야 혼인지원금을 받을 수 있어요.');
    }
    if (r.me > 0 && r.me < 50) tips.push('본인 산출세액이 50만 원보다 적어서 공제가 ' + formatWon(r.a.total) + '에서 멈춰요.');
    if (r.sp > 0 && r.sp < 50) tips.push('배우자 산출세액이 50만 원보다 적어서 공제가 ' + formatWon(r.b.total) + '에서 멈춰요.');
    return tips.join(' ');
  }

  /* 연금저축·IRP 세액공제: 연금저축 납입(만 원), IRP·DC 추가납입(만 원), band('low' 16.5% / 'high' 13.2%) */
  function calcPension(pensionMan, irpMan, band) {
    var pension = clampNum(pensionMan, 0, 900, 0);
    var irp = clampNum(irpMan, 0, 900, 0);
    var isHigh = band === 'high';
    var rate = isHigh ? 0.132 : 0.165;
    var pensionCounted = Math.min(pension, 600);
    var irpCounted = Math.min(irp, 900 - pensionCounted);
    var qualified = pensionCounted + irpCounted;
    var credit = qualified * rate;
    var extra = (900 - qualified) * rate;
    var pensionLeft = Math.max(0, 600 - pension);
    var totalLeft = Math.max(0, 900 - qualified);
    var addPension = Math.min(pensionLeft, totalLeft);
    var addIrp = Math.max(0, totalLeft - addPension);
    return {
      pension: pension, irp: irp, band: isHigh ? 'high' : 'low', rate: rate,
      pensionCounted: pensionCounted, irpCounted: irpCounted, qualified: qualified,
      credit: credit, extra: extra,
      pensionLeft: pensionLeft, totalLeft: totalLeft,
      addPension: addPension, addIrp: addIrp,
      pensionExcess: Math.max(0, pension - pensionCounted),
      irpExcess: Math.max(0, irp - irpCounted)
    };
  }
  function pensionVerdict(r) {
    var rateText = r.rate === 0.165 ? '16.5%' : '13.2%';
    if (r.qualified >= 900) {
      return '900만 원 한도를 꽉 채웠어요. 지방소득세를 포함해 세금이 약 ' + formatWon(r.credit) + ' 줄어들어요. 결정세액이 0원이면 환급은 없어요.';
    }
    if (r.qualified <= 0) {
      return '아직 공제 대상 납입액이 없어요. 연금저축 600만 원, IRP를 더하면 900만 원까지 ' + rateText + '로 돌려받아요.';
    }
    var parts = [];
    if (r.addPension > 0 && r.addIrp > 0) {
      parts.push('연금저축에 ' + formatWon(r.addPension) + '을 더 넣으면 ' + formatWon(r.addPension * r.rate) + '을 더 돌려받아요.');
      parts.push('IRP에 ' + formatWon(r.addIrp) + '을 더해 900만 원을 채우면 ' + formatWon(r.extra) + '을 더 돌려받아요.');
    } else if (r.addIrp > 0) {
      parts.push('IRP에 ' + formatWon(r.addIrp) + '을 더 넣어 900만 원을 채우면 ' + formatWon(r.extra) + '을 더 돌려받아요.');
    } else if (r.addPension > 0) {
      parts.push('연금저축에 ' + formatWon(r.addPension) + '을 더 넣어 900만 원을 채우면 ' + formatWon(r.extra) + '을 더 돌려받아요.');
    }
    parts.push('12월 31일 입금분까지 2026년 공제로 인정돼요.');
    return parts.join(' ');
  }
  function pensionTip(r) {
    var tips = [];
    if (r.pensionExcess > 0) {
      if (r.qualified >= 900) {
        tips.push('연금저축에 600만 원을 넘겨 넣은 ' + formatWon(r.pensionExcess) + '은 세액공제 대상이 아니에요. IRP·DC 납입액과 합쳐 900만 원 한도는 이미 채웠어요.');
      } else {
        tips.push('연금저축에 600만 원을 넘겨 넣은 ' + formatWon(r.pensionExcess) + '은 세액공제 대상이 아니에요. 900만 원 한도를 다 채우려면 IRP·DC형 본인 추가납입으로 ' + formatWon(300 - r.irpCounted) + '을 더 넣어야 해요.');
      }
    } else if (r.irpExcess > 0) {
      tips.push('IRP·DC에 넣은 금액 중 ' + formatWon(r.irpExcess) + '은 합산 한도 900만 원을 넘어 공제에서 빠져요.');
    }
    tips.push('12월 31일은 증시 연말 휴장일이라 ETF는 12월 30일(수)까지 살 수 있고, 세액공제는 12월 31일 입금 마감 시각 전 현금 입금만으로 인정돼요. 금융사마다 마감 시각이 달라 12월 30일 낮까지 정상입금을 확인하는 게 안전해요.');
    return tips.join(' ');
  }

  /* 프리랜서 원천징수: 지급액(만 원), 업종 -> 2026년 3.3% vs 2027년 2.2%/3.3% */
  var FREELANCER_JOBS = {
    general: { label: '일반 인적용역', rate26: 0.033, rate27: 0.022, excluded: false },
    insurance: { label: '보험모집인', rate26: 0.033, rate27: 0.033, excluded: true },
    door: { label: '방문판매·후원방문판매원', rate26: 0.033, rate27: 0.033, excluded: true },
    drink: { label: '음료품 계약배달 판매원', rate26: 0.033, rate27: 0.033, excluded: true },
    medical: { label: '의료보건 용역', rate26: 0.033, rate27: 0.033, excluded: true }
  };
  function calcFreelancer(amountMan, jobKey) {
    var amount = clampNum(amountMan, 0, 2000, 0);
    var won = Math.round(amount * 10000);
    var job = FREELANCER_JOBS[jobKey] || FREELANCER_JOBS.general;
    var income26 = Math.round(won * (job.rate26 / 1.1));
    var local26 = Math.round(income26 * 0.1);
    var tax26 = income26 + local26;
    var income27 = Math.round(won * (job.rate27 / 1.1));
    var local27 = Math.round(income27 * 0.1);
    var tax27 = income27 + local27;
    return {
      amountMan: amount, won: won, jobKey: jobKey, jobLabel: job.label, excluded: job.excluded,
      rate26: job.rate26, rate27: job.rate27,
      income26: income26, local26: local26, tax26: tax26, net26: won - tax26,
      income27: income27, local27: local27, tax27: tax27, net27: won - tax27,
      taxDiff: tax26 - tax27, netDiff: (won - tax27) - (won - tax26)
    };
  }
  function freelancerVerdict(r) {
    if (r.excluded) {
      return '보험모집인·방문판매원·음료품 계약배달 판매원·의료보건 용역은 2027년에도 3.3%가 그대로예요. 원천징수도 실수령액도 달라지지 않아요.';
    }
    if (r.won <= 0) {
      return '지급액을 넣으면 2026년 3.3%와 2027년 2.2% 원천징수, 실수령액 차이를 바로 계산해 드려요.';
    }
    return '2027년 1월 1일 이후 지급분부터 3.3%가 2.2%로 내려가 한 번 받을 때마다 ' + comma(r.taxDiff) + '원을 덜 떼고 실수령액이 그만큼 늘어요. 다만 5월 종합소득세 총 세액은 그대로이고 미리 낸 세금(기납부세액)만 줄어드는 거예요. 2028년 5월 신고 때 환급이 줄거나 추가 납부가 늘 수 있어요.';
  }
  function freelancerTip(r) {
    if (r.excluded) {
      if (r.jobKey === 'medical') {
        return '의료보건 용역의 구체적인 범위는 대통령령(시행령)에서 정해요. 2026.12.26 기준 개정 시행령은 공포 전이라, 병·의원과 계약해 일한다면 시행령과 국세청 안내를 확인하세요.';
      }
      return '3.3%가 유지되는 업종은 실적에 따라 모집수당·판매수당·후원수당 등을 받는 경우예요. 외국인 직업운동가(프로스포츠구단 계약)는 소득세 20%에 지방소득세 2%로 22%가 유지돼요.';
    }
    return '기준은 일한 날이 아니라 지급일이에요. 2026년 12월에 일했어도 2027년 1월에 지급되면 2.2%이고, 2026년 12월 31일까지 지급되면 3.3%예요.';
  }

  /* 2027년 월급 4대보험: 세전 월급(만 원) -> 2026년 vs 2027년 본인 부담 */
  var PENSION_CAP = 6590000;
  var PENSION_FLOOR = 410000;
  function floor10(n) { return Math.floor(n / 10 + 1e-6) * 10; }
  function salaryRow(salaryWon, year) {
    var base = Math.min(Math.max(salaryWon, PENSION_FLOOR), PENSION_CAP);
    var pension = floor10(base * (year === 2027 ? 0.05 : 0.0475));
    var health = floor10(salaryWon * 0.03595);
    var ltc = floor10(health * (year === 2027 ? 0.1390 : 0.1314));
    var emp = floor10(salaryWon * 0.009);
    return { pension: pension, health: health, ltc: ltc, emp: emp, total: pension + health + ltc + emp, pensionBase: base };
  }
  function calcSalary2027(salaryMan) {
    var man = clampNum(salaryMan, 0, 5000, 0);
    var won = Math.round(man * 10000);
    var y26 = salaryRow(won, 2026);
    var y27 = salaryRow(won, 2027);
    return {
      salaryMan: man, salaryWon: won, y26: y26, y27: y27,
      diff: y27.total - y26.total,
      annualDiff: (y27.total - y26.total) * 12,
      pensionDiff: y27.pension - y26.pension,
      ltcDiff: y27.ltc - y26.ltc,
      capped: won > PENSION_CAP
    };
  }
  function salaryVerdict(r) {
    if (r.salaryWon <= 0) {
      return '세전 월급을 넣으면 2026년과 2027년 4대보험 본인 부담과 차이를 바로 계산해 드려요.';
    }
    if (r.diff <= 0) {
      return '2027년에도 4대보험 본인 부담이 2026년과 같아요.';
    }
    var parts = [];
    if (r.pensionDiff > 0) parts.push('국민연금 +' + comma(r.pensionDiff) + '원');
    if (r.ltcDiff > 0) parts.push('장기요양 +' + comma(r.ltcDiff) + '원');
    return '월급 ' + formatWon(r.salaryMan) + '이면 2027년 1월부터 4대보험 본인 부담이 월 ' + comma(r.diff) + '원(연 ' + comma(r.annualDiff) + '원) 늘어요. ' + parts.join(', ') + '이고 건강보험·고용보험은 그대로예요.';
  }
  function salaryTip(r) {
    var tips = [];
    if (r.capped) {
      tips.push('국민연금은 기준소득월액 상한 659만 원까지만 부과돼요(2026년 7월~2027년 6월 적용). 2027년 7월분부터 새 상·하한이 고시되면 금액이 달라질 수 있어요.');
    }
    tips.push('고용보험 실업급여 2.0%(근로자 1.0%) 개정안은 2026.12.26 기준 공포 전이라 현행 0.9%로 계산했어요. 공포되면 월급의 0.1%만큼 고용보험료가 더 빠져요.');
    return tips.join(' ');
  }

  var API = {
    calcOnnuri: calcOnnuri, onnuriVerdict: onnuriVerdict,
    calcMarriage: calcMarriage, marriageVerdict: marriageVerdict, marriageTip: marriageTip,
    calcPension: calcPension, pensionVerdict: pensionVerdict, pensionTip: pensionTip,
    calcFreelancer: calcFreelancer, freelancerVerdict: freelancerVerdict, freelancerTip: freelancerTip,
    calcSalary2027: calcSalary2027, salaryVerdict: salaryVerdict, salaryTip: salaryTip,
    formatWon: formatWon, ONNURI_PLACES: ONNURI_PLACES, FREELANCER_JOBS: FREELANCER_JOBS
  };
  root.KP = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  if (typeof document === 'undefined') return;

  /* ---------- helpers ---------- */
  function $(id) { return document.getElementById(id); }
  function $all(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }

  /* ---------- 홈: 전체(카테고리 섹션) / ?cat= 개별 탭 목록 + 글 더 보기 ---------- */
  var homeSections = $('home-sections');
  if (homeSections) {
    var flatGrid = $('article-grid');
    var hero = $('hero');
    var sectionHead = $('section-head');
    var listTitle = $('list-title');
    var listDesc = $('list-desc');
    var tabLinks = $all('.tabs .tab');
    var catGrids = $all('.cat-grid', homeSections);
    var moreLinks = $all('.cat-more', homeSections);
    var loadMoreWrap = $('load-more-wrap');
    var loadMoreBtn = $('load-more');
    var PAGE_SIZE = 6;
    var SECTION_LIMIT = { welfare: 3, tax: 3, life: 3, tools: 4 };
    var CAT_TITLE = { welfare: '지원금·복지', tax: '세금·금융', life: '생활·꿀팁', tools: '혜택 계산기' };

    var entries = [];
    catGrids.forEach(function (g) {
      var cat = g.getAttribute('data-grid');
      $all('.card, .tool-menu-card', g).forEach(function (el, i) {
        entries.push({ el: el, home: g, cat: cat, idx: i });
      });
    });

    var shown = PAGE_SIZE;
    var currentCat = 'all';

    var restoreHomes = function () {
      entries.forEach(function (c) { c.home.appendChild(c.el); });
    };

    var setActiveTab = function (cat) {
      tabLinks.forEach(function (t) {
        var on = t.getAttribute('data-tab') === cat;
        t.classList.toggle('active', on);
        if (on) t.setAttribute('aria-current', 'page'); else t.removeAttribute('aria-current');
      });
      var strip = $('tabs');
      var act = strip ? strip.querySelector('.tab.active') : null;
      if (act) {
        var sr = strip.getBoundingClientRect(), ar = act.getBoundingClientRect();
        if (ar.left < sr.left) strip.scrollLeft -= (sr.left - ar.left) + 16;
        else if (ar.right > sr.right - 4) strip.scrollLeft += (ar.right - sr.right) + 20;
      }
    };

    var listFor = function (cat) {
      return entries.filter(function (c) { return c.cat === cat; });
    };

    var updateLoadMore = function (total) {
      if (!loadMoreWrap || !loadMoreBtn) return;
      if (currentCat !== 'all' && total > shown) {
        loadMoreWrap.hidden = false;
        loadMoreBtn.textContent = '글 더 보기 (' + shown + ' / ' + total + ') ↓';
        loadMoreBtn.setAttribute('aria-label', '글 더 보기, 전체 ' + total + '편 중 ' + shown + '편 표시 중');
      } else {
        loadMoreWrap.hidden = true;
      }
    };

    var renderCatList = function () {
      var list = listFor(currentCat);
      var total = list.length;
      list.forEach(function (c, i) { c.el.hidden = i >= shown; });
      flatGrid.classList.toggle('single', total === 1);
      if (listDesc) listDesc.textContent = '총 ' + total + '편 · 최신순';
      updateLoadMore(total);
    };

    var applyCat = function (cat) {
      if (TABS.indexOf(cat) === -1) cat = 'all';
      currentCat = cat;
      restoreHomes();
      if (hero) hero.hidden = cat !== 'all';
      if (cat === 'all') {
        homeSections.hidden = false;
        flatGrid.hidden = true;
        if (sectionHead) sectionHead.hidden = true;
        if (loadMoreWrap) loadMoreWrap.hidden = true;
        entries.forEach(function (c) {
          var lim = SECTION_LIMIT[c.cat] || 3;
          c.el.hidden = c.idx >= lim;
        });
      } else {
        homeSections.hidden = true;
        flatGrid.hidden = false;
        if (sectionHead) sectionHead.hidden = false;
        if (listTitle) listTitle.textContent = CAT_TITLE[cat] || cat;
        shown = PAGE_SIZE;
        listFor(cat).forEach(function (c) { flatGrid.appendChild(c.el); });
        renderCatList();
      }
      setActiveTab(cat);
    };

    var catFromLocation = function () {
      var p = new URLSearchParams(location.search).get('cat');
      return TABS.indexOf(p) !== -1 ? p : 'all';
    };

    var go = function (href) {
      try {
        history.pushState(null, '', href);
      } catch (err) {}
      applyCat(catFromLocation());
      window.scrollTo(0, 0);
    };

    var isPlainClick = function (e) {
      return !(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || (e.button !== undefined && e.button !== 0));
    };

    tabLinks.forEach(function (t) {
      t.addEventListener('click', function (e) {
        if (!isPlainClick(e)) return;
        e.preventDefault();
        go(t.getAttribute('href') || '/');
      });
    });

    moreLinks.forEach(function (a) {
      a.addEventListener('click', function (e) {
        if (!isPlainClick(e)) return;
        e.preventDefault();
        go(a.getAttribute('href') || '/');
      });
    });

    if (loadMoreBtn) {
      loadMoreBtn.addEventListener('click', function () {
        shown += PAGE_SIZE;
        renderCatList();
      });
    }

    window.addEventListener('popstate', function () { applyCat(catFromLocation()); });
    applyCat(catFromLocation());
  }

  /* ---------- 계산기 1: 디지털 온누리 ---------- */
  var onAmount = $('on-amount'), onAmountNum = $('on-amount-num');
  var onResult = $('on-result'), onVerdict = $('on-verdict'), onCap = $('on-cap');
  var onPlaces = $all('input[name="on-place"]');

  function currentPlace() {
    for (var i = 0; i < onPlaces.length; i++) if (onPlaces[i].checked) return onPlaces[i].value;
    return 'market';
  }

  function renderOnnuri(source) {
    var raw = source === 'range' ? Number(onAmount.value) : Number(onAmountNum.value);
    if (!isFinite(raw)) raw = 50;
    var capped = raw > 100;
    var amount = Math.round(clampNum(raw, 1, 100, 50));
    if (source === 'range') onAmountNum.value = amount;
    else if (source === 'num' && (capped || raw < 1)) onAmountNum.value = amount;
    onAmount.value = amount;
    onCap.hidden = !capped;
    if (capped) onCap.textContent = '12월 일반할인은 월 100만 원이 한도예요. 100만 원 기준으로 계산했어요.';

    var r = calcOnnuri(amount, currentPlace());
    var d = Math.round(r.diff * 10000);

    onResult.innerHTML =
      '<div class="res-card' + (d < 0 ? ' pick' : '') + '">' +
        '<div class="res-top"><span class="res-when">2026년 12월 충전</span><span class="pill orange">선할인 7%</span></div>' +
        '<dl class="res-rows">' +
          '<div><dt>구매 시 결제</dt><dd>' + formatWon(r.pay26) + '</dd></div>' +
          '<div><dt>결제 후 환급</dt><dd class="muted-txt">없음</dd></div>' +
          '<div class="total"><dt>최종 부담</dt><dd>' + formatWon(r.pay26) + '</dd></div>' +
          '<div class="benefit"><dt>누리는 혜택</dt><dd>' + formatWon(r.benefit26) + '</dd></div>' +
        '</dl>' +
        '<p class="res-foot">12월 24일 오후 3시 예산 소진 조기 종료 · 지금은 액면가 판매</p>' +
      '</div>' +
      '<div class="res-card' + (d > 0 ? ' pick' : '') + '">' +
        '<div class="res-top"><span class="res-when">2027년 1월 구매</span><span class="pill purple">선할인 5% + 환급 ' + r.refundText + '</span></div>' +
        '<dl class="res-rows">' +
          '<div><dt>구매 시 결제</dt><dd>' + formatWon(r.payAtBuy27) + '</dd></div>' +
          '<div><dt>결제 후 환급</dt><dd class="benefit">+' + formatWon(r.refund27) + '</dd></div>' +
          '<div class="total"><dt>최종 부담</dt><dd>' + formatWon(r.final27) + '</dd></div>' +
          '<div class="benefit"><dt>누리는 혜택</dt><dd>' + formatWon(r.benefit27) + '</dd></div>' +
        '</dl>' +
        '<p class="res-foot">2027년 1월 이후 구매분부터 환급 적용 · 2026년 충전분은 환급 제외</p>' +
      '</div>';

    var badge;
    if (d > 0) badge = '2027년 +' + comma(d) + '원';
    else if (d < 0) badge = '2026년 +' + comma(-d) + '원';
    else badge = '혜택 동일';
    onVerdict.innerHTML = '<span class="verdict-badge">' + badge + '</span><span>' + onnuriVerdict(r) + '</span>';
  }

  if (onAmount && onAmountNum && onResult && onVerdict) {
    onAmount.addEventListener('input', function () { renderOnnuri('range'); });
    onAmountNum.addEventListener('input', function () { if (onAmountNum.value === '') return; renderOnnuri('num'); });
    onAmountNum.addEventListener('blur', function () { if (onAmountNum.value === '') onAmountNum.value = onAmount.value; renderOnnuri('num'); });
    onPlaces.forEach(function (p) { p.addEventListener('change', function () { renderOnnuri('place'); }); });
    renderOnnuri('init');
  }

  /* ---------- 계산기 2: 혼인세액공제 vs 혼인지원금 ---------- */
  var mvMe = $('mv-me'), mvSp = $('mv-sp');
  var mvMeRange = $('mv-me-range'), mvSpRange = $('mv-sp-range');
  var mvResult = $('mv-result'), mvVerdict = $('mv-verdict'), mvTip = $('mv-tip');

  function rowDetail(part) {
    if (part.total <= 0) return '낼 세금 없음';
    return '소득세 ' + formatWon(part.incomeTax) + ' + 지방 ' + formatWon(part.localTax);
  }

  function renderMarriage() {
    var me = Math.round(clampNum(mvMe.value, 0, 5000, 0));
    var sp = Math.round(clampNum(mvSp.value, 0, 5000, 0));
    mvMeRange.value = Math.min(200, me);
    mvSpRange.value = Math.min(200, sp);

    var r = calcMarriage(me, sp);
    var d = Math.round(r.diff * 10000);

    mvResult.innerHTML =
      '<div class="res-card' + (d < 0 ? ' pick blue-pick' : '') + '">' +
        '<div class="res-top"><span class="res-when">2026년 12월 31일까지 신고</span><span class="pill blue">혼인세액공제</span></div>' +
        '<dl class="res-rows">' +
          '<div><dt>본인 공제</dt><dd>' + formatWon(r.a.total) + '<small>' + rowDetail(r.a) + '</small></dd></div>' +
          '<div><dt>배우자 공제</dt><dd>' + formatWon(r.b.total) + '<small>' + rowDetail(r.b) + '</small></dd></div>' +
          '<div class="total"><dt>합계</dt><dd>' + formatWon(r.credit26) + '</dd></div>' +
        '</dl>' +
        '<p class="res-foot">2027년 1~2월 연말정산 때 산출세액에서 차감(사업자는 2027년 5월)</p>' +
      '</div>' +
      '<div class="res-card' + (d > 0 ? ' pick' : '') + '">' +
        '<div class="res-top"><span class="res-when">2027년 1월 1일 이후 신고</span><span class="pill purple">법안 통과 가정</span></div>' +
        '<dl class="res-rows">' +
          '<div><dt>혼인지원금</dt><dd>부부 100만 원<small>1인 50만 원 × 2명</small></dd></div>' +
          '<div><dt>소득·연령 요건</dt><dd>없음(정부안)</dd></div>' +
          '<div class="total"><dt>합계</dt><dd>' + formatWon(r.grant27) + '</dd></div>' +
        '</dl>' +
        '<p class="res-foot">2027년 하반기 신청·지급 예정 · 근거 법안 국회 심사 중</p>' +
      '</div>';

    var badge;
    if (d > 0) badge = '2027년 +' + comma(d) + '원';
    else if (d < 0) badge = '2026년 +' + comma(-d) + '원';
    else badge = '차이 없음';
    mvVerdict.innerHTML = '<span class="verdict-badge' + (d > 0 ? ' blue' : '') + '">' + badge + '</span><span>' + marriageVerdict(r) + '</span>';

    var tip = marriageTip(r);
    mvTip.hidden = !tip;
    mvTip.textContent = tip;
  }

  if (mvMe && mvSp && mvMeRange && mvSpRange && mvResult && mvVerdict && mvTip) {
    mvMeRange.addEventListener('input', function () { mvMe.value = mvMeRange.value; renderMarriage(); });
    mvSpRange.addEventListener('input', function () { mvSp.value = mvSpRange.value; renderMarriage(); });
    mvMe.addEventListener('input', function () { renderMarriage(); });
    mvSp.addEventListener('input', function () { renderMarriage(); });
    mvMe.addEventListener('blur', function () { mvMe.value = Math.round(clampNum(mvMe.value, 0, 5000, 0)); renderMarriage(); });
    mvSp.addEventListener('blur', function () { mvSp.value = Math.round(clampNum(mvSp.value, 0, 5000, 0)); renderMarriage(); });
    $all('.preset').forEach(function (btn) {
      btn.addEventListener('click', function () {
        mvMe.value = btn.getAttribute('data-me');
        mvSp.value = btn.getAttribute('data-sp');
        renderMarriage();
      });
    });
    renderMarriage();
  }

  /* ---------- 계산기 3: 연금저축·IRP 세액공제 ---------- */
  var pcPension = $('pc-pension'), pcPensionNum = $('pc-pension-num');
  var pcIrp = $('pc-irp'), pcIrpNum = $('pc-irp-num');
  var pcBands = $all('input[name="pc-band"]');
  var pcResult = $('pc-result'), pcVerdict = $('pc-verdict'), pcTip = $('pc-tip');

  function currentBand() {
    for (var i = 0; i < pcBands.length; i++) if (pcBands[i].checked) return pcBands[i].value;
    return 'low';
  }

  function renderPension(source) {
    var pRaw = source === 'p-range' ? Number(pcPension.value) : Number(pcPensionNum.value);
    var iRaw = source === 'i-range' ? Number(pcIrp.value) : Number(pcIrpNum.value);
    if (!isFinite(pRaw)) pRaw = 0;
    if (!isFinite(iRaw)) iRaw = 0;
    var p = Math.round(clampNum(pRaw, 0, 900, 0));
    var i = Math.round(clampNum(iRaw, 0, 900, 0));
    if (source === 'p-range') pcPensionNum.value = p;
    else {
      pcPension.value = p;
      if (pRaw !== p) pcPensionNum.value = p;
    }
    if (source === 'i-range') pcIrpNum.value = i;
    else {
      pcIrp.value = i;
      if (iRaw !== i) pcIrpNum.value = i;
    }

    var r = calcPension(p, i, currentBand());
    var rateLabel = r.rate === 0.165 ? '16.5%' : '13.2%';
    var bandLabel = r.band === 'low' ? '총급여 5,500만 원 이하' : '총급여 5,500만 원 초과';

    pcResult.innerHTML =
      '<div class="res-card">' +
        '<div class="res-top"><span class="res-when">공제 대상 금액</span><span class="pill blue">' + bandLabel + ' · ' + rateLabel + '</span></div>' +
        '<dl class="res-rows">' +
          '<div><dt>연금저축 인정</dt><dd>' + formatWon(r.pensionCounted) + (r.pensionExcess > 0 ? '<small>600만 원 초과 ' + formatWon(r.pensionExcess) + ' 제외</small>' : '') + '</dd></div>' +
          '<div><dt>IRP·DC 인정</dt><dd>' + formatWon(r.irpCounted) + (r.irpExcess > 0 ? '<small>합산 한도 초과 ' + formatWon(r.irpExcess) + ' 제외</small>' : '') + '</dd></div>' +
          '<div class="total"><dt>공제 대상 금액</dt><dd>' + formatWon(r.qualified) + '</dd></div>' +
        '</dl>' +
        '<p class="res-foot">연금저축 단독 600만 원 · IRP·DC 합산 900만 원</p>' +
      '</div>' +
      '<div class="res-card' + (r.qualified >= 900 ? ' pick' : '') + '">' +
        '<div class="res-top"><span class="res-when">예상 세액공제(환급)</span><span class="pill purple">지방소득세 포함</span></div>' +
        '<dl class="res-rows">' +
          '<div class="benefit"><dt>예상 환급액</dt><dd>' + formatWon(r.credit) + '</dd></div>' +
          '<div><dt>연금저축 남은 한도</dt><dd>' + formatWon(r.pensionLeft) + '</dd></div>' +
          '<div><dt>IRP 합산 남은 한도</dt><dd>' + formatWon(r.totalLeft) + '</dd></div>' +
          '<div class="total"><dt>한도 꽉 채우면 추가 환급</dt><dd>+' + formatWon(r.extra) + '</dd></div>' +
        '</dl>' +
        '<p class="res-foot">결정세액이 0원이면 환급도 0원 · 12월 31일 입금분까지</p>' +
      '</div>';

    var badge = r.qualified >= 900 ? '900만 원 한도 달성' : '한도 채우면 +' + formatWon(r.extra);
    pcVerdict.innerHTML = '<span class="verdict-badge">' + badge + '</span><span>' + pensionVerdict(r) + '</span>';

    var tip = pensionTip(r);
    pcTip.hidden = !tip;
    pcTip.textContent = tip;
  }

  if (pcPension && pcPensionNum && pcIrp && pcIrpNum && pcResult && pcVerdict && pcTip) {
    pcPension.addEventListener('input', function () { renderPension('p-range'); });
    pcIrp.addEventListener('input', function () { renderPension('i-range'); });
    pcPensionNum.addEventListener('input', function () { if (pcPensionNum.value === '') return; renderPension('p-num'); });
    pcIrpNum.addEventListener('input', function () { if (pcIrpNum.value === '') return; renderPension('i-num'); });
    pcPensionNum.addEventListener('blur', function () { if (pcPensionNum.value === '') pcPensionNum.value = pcPension.value; renderPension('p-num'); });
    pcIrpNum.addEventListener('blur', function () { if (pcIrpNum.value === '') pcIrpNum.value = pcIrp.value; renderPension('i-num'); });
    pcBands.forEach(function (b) { b.addEventListener('change', function () { renderPension('band'); }); });
    $all('.pc-preset').forEach(function (btn) {
      btn.addEventListener('click', function () {
        pcPensionNum.value = btn.getAttribute('data-pension');
        pcIrpNum.value = btn.getAttribute('data-irp');
        renderPension('preset');
      });
    });
    renderPension('init');
  }

  /* ---------- 계산기 4: 프리랜서 원천징수(3.3%→2.2%) ---------- */
  var fcAmount = $('fc-amount'), fcAmountNum = $('fc-amount-num');
  var fcResult = $('fc-result'), fcVerdict = $('fc-verdict'), fcTip = $('fc-tip');
  var fcJobs = $all('input[name="fc-job"]');

  function currentFcJob() {
    for (var i = 0; i < fcJobs.length; i++) if (fcJobs[i].checked) return fcJobs[i].value;
    return 'general';
  }

  function renderFreelancer(source) {
    var raw = source === 'range' ? Number(fcAmount.value) : Number(fcAmountNum.value);
    if (!isFinite(raw)) raw = 500;
    var amount = Math.round(clampNum(raw, 0, 2000, 500));
    if (source === 'range') fcAmountNum.value = amount;
    else {
      fcAmount.value = amount;
      if (raw !== amount) fcAmountNum.value = amount;
    }

    var r = calcFreelancer(amount, currentFcJob());
    var d = r.netDiff;

    fcResult.innerHTML =
      '<div class="res-card">' +
        '<div class="res-top"><span class="res-when">2026년 원천징수</span><span class="pill orange">3.3%</span></div>' +
        '<dl class="res-rows">' +
          '<div><dt>지급액</dt><dd>' + formatWon(r.amountMan) + '</dd></div>' +
          '<div><dt>소득세 3%</dt><dd>' + comma(r.income26) + '원</dd></div>' +
          '<div><dt>지방소득세 0.3%</dt><dd>' + comma(r.local26) + '원</dd></div>' +
          '<div class="total"><dt>원천징수 합계</dt><dd>' + comma(r.tax26) + '원</dd></div>' +
          '<div class="benefit"><dt>실수령액</dt><dd>' + comma(r.net26) + '원</dd></div>' +
        '</dl>' +
        '<p class="res-foot">2026년 12월 31일까지 지급분</p>' +
      '</div>' +
      '<div class="res-card' + (r.excluded ? '' : ' pick') + '">' +
        '<div class="res-top"><span class="res-when">2027년 원천징수</span><span class="pill purple">' + (r.excluded ? '3.3% 유지' : '2.2%') + '</span></div>' +
        '<dl class="res-rows">' +
          '<div><dt>지급액</dt><dd>' + formatWon(r.amountMan) + '</dd></div>' +
          '<div><dt>소득세 ' + (r.excluded ? '3%' : '2%') + '</dt><dd>' + comma(r.income27) + '원</dd></div>' +
          '<div><dt>지방소득세 ' + (r.excluded ? '0.3%' : '0.2%') + '</dt><dd>' + comma(r.local27) + '원</dd></div>' +
          '<div class="total"><dt>원천징수 합계</dt><dd>' + comma(r.tax27) + '원</dd></div>' +
          '<div class="benefit"><dt>실수령액</dt><dd>' + comma(r.net27) + '원' + (d > 0 ? '<small>2026년보다 +' + comma(d) + '원</small>' : (r.excluded ? '<small>2026년과 같음</small>' : '')) + '</dd></div>' +
        '</dl>' +
        '<p class="res-foot">' + (r.excluded ? r.jobLabel + ' · 2027년에도 3.3%' : '2027년 1월 1일 이후 지급분 · 지급일 기준') + '</p>' +
      '</div>';

    var badge = r.excluded ? '3.3% 그대로' : (d > 0 ? '실수령 +' + comma(d) + '원' : '차이 없음');
    fcVerdict.innerHTML = '<span class="verdict-badge">' + badge + '</span><span>' + freelancerVerdict(r) + '</span>';

    var tip = freelancerTip(r);
    fcTip.hidden = !tip;
    fcTip.textContent = tip;
  }

  if (fcAmount && fcAmountNum && fcResult && fcVerdict && fcTip) {
    fcAmount.addEventListener('input', function () { renderFreelancer('range'); });
    fcAmountNum.addEventListener('input', function () { if (fcAmountNum.value === '') return; renderFreelancer('num'); });
    fcAmountNum.addEventListener('blur', function () { if (fcAmountNum.value === '') fcAmountNum.value = fcAmount.value; renderFreelancer('num'); });
    fcJobs.forEach(function (j) { j.addEventListener('change', function () { renderFreelancer('job'); }); });
    $all('.fc-preset').forEach(function (btn) {
      btn.addEventListener('click', function () {
        fcAmountNum.value = btn.getAttribute('data-amount');
        renderFreelancer('preset');
      });
    });
    renderFreelancer('init');
  }

  /* ---------- 계산기 5: 2027년 월급 4대보험 변동 ---------- */
  var scSalary = $('sc-salary'), scSalaryNum = $('sc-salary-num');
  var scResult = $('sc-result'), scVerdict = $('sc-verdict'), scTip = $('sc-tip'), scCap = $('sc-cap');

  function renderSalary(source) {
    var raw = source === 'range' ? Number(scSalary.value) : Number(scSalaryNum.value);
    if (!isFinite(raw)) raw = 300;
    var man = Math.round(clampNum(raw, 50, 2000, 300));
    if (source === 'range') scSalaryNum.value = man;
    else {
      scSalary.value = Math.min(1000, man);
      if (raw !== man) scSalaryNum.value = man;
    }

    var r = calcSalary2027(man);
    var d = r.diff;
    if (scCap) {
      scCap.hidden = !r.capped;
      if (r.capped) scCap.textContent = '국민연금은 기준소득월액 상한 659만 원 기준으로 계산했어요.';
    }

    function line(label, a, b) {
      var delta = b - a;
      var small = delta === 0 ? '변동 없음' : '+' + comma(delta) + '원';
      return '<div><dt>' + label + '</dt><dd>' + comma(b) + '원<small>' + small + '</small></dd></div>';
    }

    scResult.innerHTML =
      '<div class="res-card">' +
        '<div class="res-top"><span class="res-when">2026년 본인 부담</span><span class="pill orange">국민연금 4.75%</span></div>' +
        '<dl class="res-rows">' +
          '<div><dt>국민연금</dt><dd>' + comma(r.y26.pension) + '원</dd></div>' +
          '<div><dt>건강보험</dt><dd>' + comma(r.y26.health) + '원</dd></div>' +
          '<div><dt>장기요양보험</dt><dd>' + comma(r.y26.ltc) + '원</dd></div>' +
          '<div><dt>고용보험</dt><dd>' + comma(r.y26.emp) + '원</dd></div>' +
          '<div class="total"><dt>월 합계</dt><dd>' + comma(r.y26.total) + '원</dd></div>' +
        '</dl>' +
        '<p class="res-foot">장기요양은 건강보험료의 13.14% · 고용보험 0.9%</p>' +
      '</div>' +
      '<div class="res-card' + (d > 0 ? ' pick' : '') + '">' +
        '<div class="res-top"><span class="res-when">2027년 본인 부담</span><span class="pill purple">국민연금 5.0%</span></div>' +
        '<dl class="res-rows">' +
          line('국민연금', r.y26.pension, r.y27.pension) +
          line('건강보험', r.y26.health, r.y27.health) +
          line('장기요양보험', r.y26.ltc, r.y27.ltc) +
          line('고용보험', r.y26.emp, r.y27.emp) +
          '<div class="total"><dt>월 합계</dt><dd>' + comma(r.y27.total) + '원' + (d > 0 ? '<small>2026년보다 +' + comma(d) + '원</small>' : '') + '</dd></div>' +
        '</dl>' +
        '<p class="res-foot">장기요양은 건강보험료의 13.90% · 2027년 1월분부터</p>' +
      '</div>';

    var badge = d > 0 ? '월 +' + comma(d) + '원' : '차이 없음';
    scVerdict.innerHTML = '<span class="verdict-badge' + (d > 0 ? ' blue' : '') + '">' + badge + '</span><span>' + salaryVerdict(r) + '</span>';

    var tip = salaryTip(r);
    scTip.hidden = !tip;
    scTip.textContent = tip;
  }

  if (scSalary && scSalaryNum && scResult && scVerdict && scTip) {
    scSalary.addEventListener('input', function () { renderSalary('range'); });
    scSalaryNum.addEventListener('input', function () { if (scSalaryNum.value === '') return; renderSalary('num'); });
    scSalaryNum.addEventListener('blur', function () { if (scSalaryNum.value === '') scSalaryNum.value = scSalary.value; renderSalary('num'); });
    $all('.sc-preset').forEach(function (btn) {
      btn.addEventListener('click', function () {
        scSalaryNum.value = btn.getAttribute('data-salary');
        renderSalary('preset');
      });
    });
    renderSalary('init');
  }

  /* ---------- 체크리스트 ---------- */
  var checkEls = $all('.checklist input[type="checkbox"]');
  var CHECK_KEY = 'kkulpickon-checklist-v1';
  function loadChecks() {
    try {
      var raw = localStorage.getItem(CHECK_KEY);
      if (!raw) return;
      var data = JSON.parse(raw);
      checkEls.forEach(function (cb) {
        if (data && data[cb.getAttribute('data-key')]) cb.checked = true;
      });
    } catch (e) {}
  }
  function saveChecks() {
    try {
      var data = {};
      checkEls.forEach(function (cb) { data[cb.getAttribute('data-key')] = cb.checked; });
      localStorage.setItem(CHECK_KEY, JSON.stringify(data));
    } catch (e) {}
  }
  checkEls.forEach(function (cb) { cb.addEventListener('change', saveChecks); });
  if (checkEls.length) loadChecks();

  /* 체크리스트 안 '글 보기 →' 링크: 체크 토글을 막고 해당 글로 이동 */
  $all('.check-link').forEach(function (a) {
    a.addEventListener('click', function (e) {
      e.stopPropagation();
    });
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);

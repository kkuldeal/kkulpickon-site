/* 꿀픽온 (kkulpickon.com) v9 - category filter, calculators, checklist */
(function (root) {
  'use strict';

  var TABS = ['all', 'welfare', 'tax', 'work', 'life', 'tools'];
  var TAB_COPY = {
    all: ['최근 글', '지금 챙겨야 할 지원금·세금·생활 절약 정보만 모았어요.'],
    welfare: ['지원금·복지', '몰라서 못 받거나 기간 놓쳐 사라지는 지원금, 미리 챙겨 드려요.'],
    tax: ['세금·환급', '세금과 공제, 환급 기준을 확인하세요.'],
    work: ['월급·퇴직', '월급, 4대보험과 퇴직금 계산 기준을 확인하세요.'],
    life: ['생활비·절약', '바뀌는 할인·환급 혜택과 일상에서 바로 써먹는 절약 팁을 담았어요.'],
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
    /* 2026년 7% 할인(12.24 오후 3시 종료) — 참고용 */
    var benefit26 = amount * 0.07;
    var pay26 = amount - benefit26;
    /* 지금(2026.12.24 종료 이후)은 액면가 구매: 혜택 0, 2027년에 써도 환급 없음 */
    var benefitNow = 0;
    var payNow = amount;
    var finalNow = amount;
    var discount27 = amount * 0.05;
    var refund27 = amount * p.refund;
    var benefit27 = discount27 + refund27;
    var payAtBuy27 = amount - discount27;
    var final27 = payAtBuy27 - refund27;
    return {
      amount: amount, placeKey: placeKey, placeLabel: p.label,
      refundRate: p.refund, refundText: p.refundText,
      pay26: pay26, benefit26: benefit26,
      payNow: payNow, benefitNow: benefitNow, finalNow: finalNow,
      discount27: discount27, refund27: refund27,
      payAtBuy27: payAtBuy27, final27: final27, benefit27: benefit27,
      diff: benefit27 - benefitNow, diff26: benefit27 - benefit26
    };
  }
  function onnuriVerdict(r) {
    var d = Math.round(r.diff * 10000);
    if (d > 0) {
      return '지금은 액면가로만 살 수 있어 혜택이 0원이에요. 2027년 1월 1일 이후에 사면 ' + r.placeLabel + ' 기준 ' + comma(d) + '원 혜택이라, 급하지 않다면 1월 이후에 사는 편이 유리해요. 2026년 7% 할인은 12월 24일 오후 3시 예산 소진으로 종료됐어요.';
    }
    return '2026년 7% 할인은 12월 24일 오후 3시 예산 소진으로 종료돼 지금은 액면가로만 살 수 있어요. 2027년 1월 1일 이후에 사면 ' + r.placeLabel + ' 기준 ' + comma(d) + '원 혜택이에요.';
  }

  /* 혼인세액공제(지방소득세 포함) vs 2027년 혼인지원금(부부 100만 원, 법안 통과 가정) */
  function calcMarriage(myTaxMan, spouseTaxMan, myOtherMan, spouseOtherMan) {
    var me = clampNum(myTaxMan, 0, 5000, 0);
    var sp = clampNum(spouseTaxMan, 0, 5000, 0);
    var meOther = clampNum(myOtherMan || 0, 0, 5000, 0);
    var spOther = clampNum(spouseOtherMan || 0, 0, 5000, 0);
    function one(tax, other) {
      /* 다른 세액공제·감면을 반영하고 남은 세액 안에서만 혼인세액공제가 적용된다 */
      var remain = Math.max(0, tax - other);
      var incomeTax = Math.min(remain, 50);
      var localTax = incomeTax * 0.10;
      return { tax: tax, other: other, remain: remain, incomeTax: incomeTax, localTax: localTax, total: incomeTax + localTax, capped: remain < 50 };
    }
    var a = one(me, meOther);
    var b = one(sp, spOther);
    var credit26 = a.total + b.total;
    var grant27 = 100; /* 정부안 기준 부부 100만 원 — 법안(의안 2222265) 계류 중, 미확정 */
    return {
      me: me, sp: sp, meOther: meOther, spOther: spOther, a: a, b: b,
      credit26: credit26, grant27: grant27, diff: grant27 - credit26
    };
  }
  function marriageVerdict(r) {
    var d = Math.abs(Math.round((r.grant27 - r.credit26) * 10000));
    if (r.credit26 <= 0) {
      return '2026년 12월 31일까지 신고해도 다른 세액공제·감면을 반영하고 남은 세액이 없어 혼인세액공제 효과는 0원이에요. 2027년 1월 1일 이후 신고에는 혼인지원금(정부안 부부 100만 원)이 계획돼 있지만, 근거 법안(의안 2222265)이 국회 심사 중이라 지급이 확정되지 않았어요.';
    }
    return '2026년 12월 31일까지 신고하면 이미 시행 중인 혼인세액공제로 세금이 ' + formatWon(r.credit26) + ' 줄어드는 것이 확정돼 있어요. 2027년 1월 1일 이후 신고는 혼인지원금(정부안 부부 100만 원)이 계획돼 있지만 근거 법안(의안 2222265)이 국회 심사 중이라 지급이 확정되지 않았어요. 두 금액의 차이는 ' + formatWon(d / 10000) + '이지만, 미확정 지원금을 근거로 신고 시기를 단정해 추천할 수는 없어요.';
  }
  function marriageTip(r) {
    var tips = [];
    if (r.me > 0 && r.sp <= 0) {
      tips.push('배우자 산출세액이 0원이면 배우자 몫 50만 원은 0원이에요(이월 불가). 대신 배우자의 연간 소득금액이 100만 원 이하(근로소득만 있으면 총급여 500만 원 이하)라면 12월 31일까지 신고할 때 배우자 기본공제 150만 원을 받을 수 있어요. 과세표준 1,400만~5,000만 원(세율 15%) 구간이면 소득세 22만 5,000원, 개인지방소득세까지 25만 원 안팎이 함께 줄어요.');
    } else if (r.me <= 0 && r.sp > 0) {
      tips.push('본인 산출세액이 0원이면 본인 몫 50만 원은 0원이에요(이월 불가). 대신 본인의 연간 소득금액이 100만 원 이하(근로소득만 있으면 총급여 500만 원 이하)라면 12월 31일까지 신고할 때 배우자 쪽에서 기본공제 150만 원을 받을 수 있어요. 과세표준 1,400만~5,000만 원(세율 15%) 구간이면 소득세 22만 5,000원, 개인지방소득세까지 25만 원 안팎이에요.');
    } else if (r.me <= 0 && r.sp <= 0) {
      tips.push('두 사람 모두 산출세액이 0원이면 12월 신고의 혼인세액공제 효과는 0원이에요. 1월 이후 신고는 혼인지원금(정부안 부부 100만 원)이 계획돼 있지만, 근거 법안이 통과돼야 지급돼요.');
    }
    if (r.a.other > 0 || r.b.other > 0) tips.push('입력한 다른 세액공제·감면을 반영하고 남은 세액 기준으로 계산했어요. 다른 공제는 실제 세액과 다를 수 있으니 확정 전에는 홈택스 연말정산 미리보기로 확인하세요.');
    if (r.a.remain > 0 && r.a.remain < 50) tips.push('본인은 다른 세액공제·감면을 반영한 뒤 남은 세액이 50만 원보다 적어서 공제가 ' + formatWon(r.a.total) + '에서 멈춰요.');
    if (r.b.remain > 0 && r.b.remain < 50) tips.push('배우자는 다른 세액공제·감면을 반영한 뒤 남은 세액이 50만 원보다 적어서 공제가 ' + formatWon(r.b.total) + '에서 멈춰요.');
    return tips.join(' ');
  }

  /* 연금저축·IRP 세액공제: 연금저축 납입(만 원), IRP·DC 추가납입(만 원), band('low' 16.5% / 'high' 13.2%) */
  function calcPension(pensionMan, irpMan, band, taxMan) {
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
    /* taxMan: 세액공제 전 결정세액(만 원). 입력하지 않으면 최대 세액공제 효과만 보여준다. */
    var hasTax = taxMan !== null && taxMan !== undefined && taxMan !== '' && isFinite(Number(taxMan)) && Number(taxMan) >= 0;
    var tax = hasTax ? Number(taxMan) : null;
    var effective = hasTax ? Math.min(credit, tax) : credit;
    var cappedByTax = hasTax && credit > tax;
    var unusedCredit = hasTax ? Math.max(0, credit - tax) : 0;
    return {
      pension: pension, irp: irp, band: isHigh ? 'high' : 'low', rate: rate,
      pensionCounted: pensionCounted, irpCounted: irpCounted, qualified: qualified,
      credit: credit, extra: extra,
      pensionLeft: pensionLeft, totalLeft: totalLeft,
      addPension: addPension, addIrp: addIrp,
      pensionExcess: Math.max(0, pension - pensionCounted),
      irpExcess: Math.max(0, irp - irpCounted),
      hasTax: hasTax, tax: tax, effective: effective, cappedByTax: cappedByTax, unusedCredit: unusedCredit
    };
  }
  function pensionVerdict(r) {
    var rateText = r.rate === 0.165 ? '16.5%' : '13.2%';
    var tail = ' 세액공제는 낼 세금을 줄여 주는 것이고, 실제로 돌려받는 환급액은 이미 낸 세금(기납부세액)과 결정세액에 따라 달라져요.';
    if (r.hasTax && r.cappedByTax) {
      tail += ' 입력한 결정세액 ' + formatWon(r.tax) + ' 기준으로는 실제 공제가 ' + formatWon(r.effective) + '에서 멈추고, 남는 ' + formatWon(r.unusedCredit) + '은 이월되지 않아요.';
    } else if (r.hasTax) {
      tail += ' 입력한 결정세액 ' + formatWon(r.tax) + '이면 세액공제 ' + formatWon(r.effective) + '이 모두 적용돼요.';
    }
    if (r.qualified >= 900) {
      return '900만 원 한도를 꽉 채웠어요. 낼 세금이 충분할 때 최대 세액공제 효과는 ' + formatWon(r.credit) + '이에요.' + tail;
    }
    if (r.qualified <= 0) {
      return '아직 공제 대상 납입액이 없어요. 연금저축 600만 원, IRP를 더하면 900만 원까지 ' + rateText + ' 세액공제 대상이에요.';
    }
    var parts = [];
    if (r.addPension > 0 && r.addIrp > 0) {
      parts.push('연금저축에 ' + formatWon(r.addPension) + '을 더 넣으면 ' + formatWon(r.addPension * r.rate) + '만큼 세금이 더 줄어요(최대 기준).');
      parts.push('IRP에 ' + formatWon(r.addIrp) + '을 더해 900만 원을 채우면 ' + formatWon(r.extra) + '만큼 세금이 더 줄어요(최대 기준).');
    } else if (r.addIrp > 0) {
      parts.push('IRP에 ' + formatWon(r.addIrp) + '을 더 넣어 900만 원을 채우면 ' + formatWon(r.extra) + '만큼 세금이 더 줄어요(최대 기준).');
    } else if (r.addPension > 0) {
      parts.push('연금저축에 ' + formatWon(r.addPension) + '을 더 넣어 900만 원을 채우면 ' + formatWon(r.extra) + '만큼 세금이 더 줄어요(최대 기준).');
    }
    parts.push('12월 31일 입금분까지 2026년 공제로 인정돼요.');
    return parts.join(' ') + tail;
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
    var smallNote = ' 일반 인적용역을 계속·반복적으로 공급하고 받는 소득은 원천징수세액이 1,000원 미만이어도 원천징수해요(소득세법 제86조 제1호, 같은 법 시행령 제149조의3). 3만 원이면 2026년 990원, 2027년 660원이에요.';
    if (r.excluded) {
      if (r.jobKey === 'medical') {
        return '의료보건 용역의 구체적인 범위는 대통령령(시행령)에서 정해요. 2026.12.26 기준 개정 시행령은 공포 전이라, 병·의원과 계약해 일한다면 시행령과 국세청 안내를 확인하세요.';
      }
      return '3.3%가 유지되는 업종은 실적에 따라 모집수당·판매수당·후원수당 등을 받는 경우예요. 외국인 직업운동가(프로스포츠구단 계약)는 소득세 20%에 지방소득세 2%로 22%가 유지돼요.' + smallNote;
    }
    return '기준은 일한 날이 아니라 지급일이에요. 2026년 12월에 일했어도 2027년 1월에 지급되면 2.2%이고, 2026년 12월 31일까지 지급되면 3.3%예요.' + smallNote;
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


  /* ===== 공통 데이터 (애드센스 지침 5번) =====
     정책 수치·요율·시행일·확정 여부·공식 출처·마지막 검증일을 한 곳에 모아 계산기가 참조한다.
     본문·표·FAQ·이미지는 이 데이터를 자동으로 따라가지 않으므로 정책 변경 시 재검증·재제작 대상이다. */
  var KKP_DATA = {
    lastVerified: '2026-12-27',
    minimumWage: {
      year: 2027,
      hourly: 10700,
      prevHourly: 10320,
      notice: '고용노동부고시 제2026-60호',
      noticeDate: '2026-08-05',
      effectiveFrom: '2027-01-01',
      effectiveTo: '2027-12-31',
      dailyAmount: 85600,
      monthlyHoursFull: 209,
      monthlyAmountFull: 2236300,
      prevMonthlyAmountFull: 2156880,
      weeklyHolidayMinHours: 15,
      weeklyHolidayFullHours: 40,
      holidayHoursPerWeek: 8,
      monthWeeksFactor: 365 / 7 / 12,
      mealTaxFreeLimit: 200000,
      pensionBaseFloor: 410000,
      pensionBaseCap: 6590000,
      rates2027: {
        pension: { total: 0.10, employee: 0.05, status: '확정', basis: '국민연금법 부칙(법률 제20903호), 2027.1.1.' },
        health: { total: 0.0719, employee: 0.03595, status: '확정(동결)', basis: '2026.9.8. 건강보험정책심의위원회 의결' },
        ltc: { total: 0.009994, employee: 0.004997, healthRatio: 0.1390, status: '국무회의 의결(2026.12.22.), 공포 확인 필요', basis: '노인장기요양보험법 시행령 개정안, 2027.1.1. 시행' },
        employment: { total: 0.018, employee: 0.009, status: '현행(2.0% 개정안 공포 전)', basis: '고용산재보험료징수법 시행령 제12조' },
        industrial: { total: null, employee: 0, status: '업종별·2027년 고시 전', basis: '사업주 전액 부담(근로자 공제 없음)' }
      },
      rates2026: { pension: 0.0475, health: 0.03595, ltcHealthRatio: 0.1314, employment: 0.009 },
      taxTable: { year: 2026, amended: '2026-02-27', note: '2027년 간이세액표는 공표 전이라 2026년 개정 표를 참고용으로 적용' },
      childDeduction: { one: 20830, two: 45830, extra: 33330, ageRange: '8~20세' },
      withholdingRatios: [80, 100, 120],
      sources: {
        notice: 'https://www.law.go.kr/admRulInfoP.do?admRulSeq=2100000283564',
        noticeFile: 'https://www.law.go.kr/flDownload.do?flSeq=167847381',
        committee: 'https://www.minimumwage.go.kr/customer/notice/view.do?bultnId=4774',
        moel: 'https://moel.go.kr/news/cardinfo/view.do?bbs_seq=20260800283',
        laborStandards55: 'https://www.law.go.kr/%EB%B2%95%EB%A0%B9/%EA%B7%BC%EB%A1%9C%EA%B8%B0%EC%A4%80%EB%B2%95/%EC%A0%9C55%EC%A1%B0'
      }
    },
    basicPension: {
      year: 2027,
      lastVerified: '2026-12-27',
      baseAmount: 349700,
      janMarMonths: 3,
      aprMonths: 9,
      coupleCutJanMar: 0.20,
      coupleCutFromApr: 0.10,
      janFirstPayDate: '2027-01-25',
      tiers: {
        t1: { key: 't1', label: '하위 30% 이하', shortLabel: '하위 30% 이하', aprAmount: 380000, status: '개정안·정부안 기준 예상(본회의 전)', statusShort: '정부안 기준 예상' },
        t2: { key: 't2', label: '30% 초과~45% 이하', shortLabel: '30~45%', aprAmount: 358790, status: '예산안 기준 예상(물가 2.6% 가정, 본회의 전)', statusShort: '예산안 기준 예상' },
        t3: { key: 't3', label: '45% 초과~70% 이하', shortLabel: '45~70%', aprAmount: 349700, status: '개정안 문구상 동결(본회의 전)', statusShort: '동결(개정안 문구)' }
      },
      retro: { perMonth: 9090, months: 3, perPerson: 27270, targetLabel: '소득 하위 45% 이하', status: '예산 1,010억 원 반영 · 지급 시기·방법·부부 감액 여부 미공표' },
      annual2026: { single: 4196400, couple: 6714240 },
      criteria2026: { single: 2470000, couple: 3952000, coupleRatio: 1.6, workerDeduction: 1160000 },
      criteria2027Deadline: '2026-12-31',
      /* 2026년 확정 기준 소득인정액·수급 여부 계산 (보건복지부고시 제2026-156호 · 2026 기초연금 사업안내)
         - 선정기준액: 단독 2,470,000원 / 부부 3,952,000원 · 기준연금액 349,700원(부가연금액 174,850원)
         - 부부 2인 수급만 각 20% 감액(1인당 279,760원, 합계 559,520원). 부부 1인 수급은 부부가구로 판정하되 감액 없음
         - 소득평가액 = {0.7 × (근로소득 − 116만 원)} + 공적연금·기타소득
         - 재산의 월 소득환산액 = [{(일반재산 − 기본재산액) + (금융재산 − 2,000만 원) − 부채} × 4% ÷ 12] (음수는 0)
         - 기본재산액: 대도시·특례시 1억 3,500만 원 / 중소도시 8,500만 원 / 농어촌 7,250만 원
         - 국민연금 연계감액: 국민연금 급여액등(부양가족연금 제외)이 기준연금액의 150%(524,550원) 초과 시
           A급여액 적용 산식 = (기준연금액 − 2/3 × A급여액) + 부가연금액 / 국민연금 급여액등 적용 산식 = 250%(874,250원) − 급여액 */
      calc2026: {
        year: 2026,
        criteria: { single: 2470000, couple: 3952000 },
        baseAmount: 349700,
        addonAmount: 174850,
        minAmount: { single: 34970, couple2: 69940 },
        coupleCut: 0.20,
        coupleEach: 279760,
        coupleTotal: 559520,
        workerDeduction: 1160000,
        workerRate: 0.7,
        financeDeduction: 20000000,
        propertyRate: 0.04,
        baseProperty: { metro: 135000000, mid: 85000000, rural: 72500000 },
        areaLabel: { metro: '대도시·특례시', mid: '중소도시', rural: '농어촌' },
        pensionLink: { threshold: 524550, cap200: 699400, cap250: 874250, addon: 174850 }
      },
      bill: { id: '2224166', stageLabel: '2026.12.21. 법제사법위원회 통과 · 본회의 계류', plenaryScheduled: '2026-12-29', checkedStatus: '2026-12-27 의안정보시스템 의결일자 공란(본회의 계류)' },
      /* [확장 설계 · 미발표] 2027년 30%·45% 소득인정액 구간 경계가 고시되면 켜진다.
         경계값이 모두 null이 아닐 때만 classifyBasicPensionTier()가 구간을 판정한다(임의 기준 생성 금지). */
      incomeExtension: {
        enabled: false,
        reason: '2027년 소득인정액 30%·45% 구간 경계 금액 미발표(법정 선정기준액 고시 기한 2026-12-31)',
        plan: '구간 경계 고시 후 소득인정액(월 소득평가액 + 재산의 월 소득환산액) 입력값으로 구간을 비교하도록 활성화',
        boundaries: {
          single: { b30: null, b45: null, criteria: null },
          couple: { b30: null, b45: null, criteria: null }
        }
      },
      sources: {
        bill: 'https://likms.assembly.go.kr/bill/billDetail.do?billId=PRC_8AD472FE553F45389AF8159694651C',
        budget: 'https://www.mohw.go.kr/board.es?mid=a10503010100&bid=0027&act=view&list_no=1491761',
        portal: 'https://basicpension.mohw.go.kr/',
        portalCriteria: 'https://basicpension.mohw.go.kr/menu.es?mid=a10102010000',
        portalReduction: 'https://basicpension.mohw.go.kr/menu.es?mid=a10103020000',
        portalIncome: 'https://basicpension.mohw.go.kr/menu.es?mid=a10102020000',
        mockCalc: 'https://www.bokjiro.go.kr/ssis-tbu/twatbz/mkclAsis/mkclInsertBspnPage.do',
        law: 'https://www.law.go.kr/%EB%B2%95%EB%A0%B9/%EA%B8%B0%EC%B4%88%EC%97%B0%EA%B8%88%EB%B2%95',
        decree: 'https://www.law.go.kr/%EB%B2%95%EB%A0%B9/%EA%B8%B0%EC%B4%88%EC%97%B0%EA%B8%88%EB%B2%95%20%EC%8B%9C%ED%96%89%EB%A0%B9'
      }
    },
    childAllowance: {
      lastVerified: '2026-12-27',
      effectiveDate: '2027-01-21',
      lawName: '아동수당법(법률 제22101호, 2026.10.20. 공포, 2027.1.21. 시행)',
      retroDays: 60,
      payDay: 25,
      jan2027ManualRange: { from: '2027-01-01', to: '2027-01-20' },
      reform: {
        billId: '2224172',
        stage: '2026.12.7. 보건복지위원회 대안 · 2026.12.21. 법제사법위원회 수정 · 본회의 계류(2026.12.27. 기준)',
        plenaryScheduled: '2026-12-29',
        effectiveFrom: '2027-07-01',
        appliesFromBirth: '2027-01-01'
      },
      sources: {
        law: 'https://www.law.go.kr/LSW/lsInfoR.do?ancYnChk=0&chrClsCd=010202&efYd=20270121&lsiSeq=291247',
        mohwPass: 'https://www.mohw.go.kr/board.es?act=view&bid=0027&list_no=1492126&mid=a10503010100',
        koreaCard: 'https://www.korea.kr/multi/visualNewsView.do?newsId=148972937',
        billReform: 'https://likms.assembly.go.kr/bill/billDetail.do?billId=PRC_B900C080BA61439E8CE28D048BEC89',
        budget2027: 'https://www.korea.kr/common/download.do?fileId=198602646&tblKey=GMN'
      }
    }
  };
  root.KKP_DATA = KKP_DATA;

  /* 2027년 최저임금 계산 (KP.calcMinimumWage)
     - 중간 계산값(월평균 기준시간)은 반올림하지 않고 유지하고 최종 금액만 원 단위로 반올림한다.
     - 주 40시간은 고시 월 환산 기준시간 209시간, 그 밖의 시간은 (주 소정+주휴)×365÷7÷12. */
  var MW = KKP_DATA.minimumWage;
  /* 2026.2.27. 개정 근로소득 간이세액표 별표 2 · 월급여액(천원):공제대상가족 1~11명 세액(뒤쪽 0은 생략) */
  var MW_TAX_RAW = '1060:1040;1065:1110;1070:1180;1075:1250;1080:1320;1085:1390;1090:1460;1095:1530;1100:1600;1105:1670;1110:1740;1115:1810;1120:1880;1125:1950;1130:2020;1135:2090;1140:2160;1145:2230;1150:2300;1155:2370;1160:2440;1165:2500;1170:2570;1175:2640;1180:2710;1185:2780;1190:2850;1195:2920;1200:2990;1205:3060;1210:3130;1215:3200;1220:3270;1225:3340;1230:3410;1235:3480;1240:3550;1245:3620;1250:3700;1255:3810;1260:3910;1265:4010;1270:4120;1275:4220;1280:4320;1285:4430;1290:4530;1295:4630;1300:4740;1305:4840;1310:4940;1315:5050;1320:5150;1325:5250;1330:5360;1335:5460;1340:5560,1060;1345:5670,1170;1350:5770,1270;1355:5870,1370;1360:5980,1480;1365:6080,1580;1370:6180,1680;1375:6290,1790;1380:6390,1890;1385:6490,1990;1390:6600,2100;1395:6700,2200;1400:6800,2300;1405:6910,2410;1410:7010,2510;1415:7110,2610;1420:7210,2710;1425:7320,2820;1430:7420,2920;1435:7520,3020;1440:7630,3130;1445:7730,3230;1450:7830,3330;1455:7940,3440;1460:8040,3540;1465:8140,3640;1470:8250,3750;1475:8350,3850;1480:8450,3950;1485:8560,4060;1490:8660,4160;1495:8760,4260;1500:8920,4420;1510:9120,4620;1520:9330,4830;1530:9540,5040;1540:9740,5240;1550:9950,5450;1560:10160,5660;1570:10360,5860;1580:10570,6070;1590:10780,6280;1600:10980,6480;1610:11190,6690;1620:11400,6900;1630:11600,7100;1640:11810,7310;1650:12020,7520;1660:12220,7720;1670:12430,7930;1680:12640,8140;1690:12840,8340;1700:13050,8550;1710:13260,8760;1720:13460,8960,1040;1730:13670,9170,1240;1740:13880,9380,1440;1750:14080,9580,1640;1760:14290,9790,1830;1770:14500,10000,2030;1780:14700,10200,2230;1790:14910,10410,2430;1800:15110,10610,2630;1810:15320,10820,2830;1820:15530,11030,3020;1830:15730,11230,3220;1840:15940,11440,3420;1850:16150,11650,3620;1860:16350,11850,3820;1870:16560,12060,4020;1880:16770,12270,4220;1890:16970,12470,4410,1040;1900:17180,12680,4610,1240;1910:17390,12890,4810,1440;1920:17590,13090,5010,1630;1930:17800,13300,5210,1830;1940:18010,13510,5410,2030;1950:18210,13710,5600,2230;1960:18420,13920,5800,2430;1970:18630,14130,6000,2630;1980:18880,14330,6200,2820;1990:19200,14540,6400,3020;2000:19520,14750,6600,3220;2010:19850,14950,6800,3420;2020:20170,15160,6990,3620;2030:20490,15370,7190,3820;2040:20810,15570,7390,4020;2050:21130,15780,7590,4210;2060:21450,15990,7790,4410,1040;2070:21770,16190,7990,4610,1240;2080:22090,16400,8180,4810,1430;2090:22420,16600,8380,5010,1630;2100:22740,16810,8580,5210,1830;2110:23060,17020,8780,5400,2030;2120:23380,17220,8980,5600,2230;2130:23700,17430,9180,5800,2430;2140:24020,17640,9380,6000,2630;2150:24340,17840,9570,6200,2820;2160:24660,18050,9770,6400,3020;2170:24990,18260,9970,6600,3220;2180:25310,18460,10170,6790,3420;2190:25630,18670,10370,6990,3620;2200:25950,18950,10570,7190,3820;2210:26270,19270,10760,7390,4010;2220:26590,19590,10960,7590,4210;2230:26910,19910,11160,7790,4410,1040;2240:27240,20240,11360,7980,4610,1230;2250:27560,20560,11560,8180,4810,1430;2260:27880,20880,11760,8380,5010,1630;2270:28200,21200,11960,8580,5210,1830;2280:28520,21520,12150,8780,5400,2030;2290:28840,21840,12350,8980,5600,2230;2300:29160,22160,12550,9180,5800,2430';
  var MW_TAX_TABLE = null;
  function mwTaxTable() {
    if (!MW_TAX_TABLE) {
      MW_TAX_TABLE = MW_TAX_RAW.split(';').map(function (row) {
        var p = row.split(':');
        var vals = p[1].split(',').map(Number);
        while (vals.length < 11) vals.push(0);
        return [Number(p[0]) * 1000, vals];
      });
    }
    return MW_TAX_TABLE;
  }
  function mwIncomeTax(taxable, family) {
    var t = mwTaxTable(), lo = 0, hi = t.length - 1, ans = 0;
    var idx = Math.max(0, Math.min(10, (family || 1) - 1));
    while (lo <= hi) {
      var mid = (lo + hi) >> 1;
      if (t[mid][0] <= taxable) { ans = t[mid][1][idx] || 0; lo = mid + 1; } else hi = mid - 1;
    }
    return ans;
  }
  function mwMonthlyHours(weekly, holidayEligible) {
    if (weekly >= 40 && holidayEligible) return MW.monthlyHoursFull;
    var holiday = (holidayEligible && weekly >= MW.weeklyHolidayMinHours) ? weekly / MW.weeklyHolidayFullHours * MW.holidayHoursPerWeek : 0;
    return (weekly + holiday) * MW.monthWeeksFactor;
  }
  function calcMinimumWage(hours, opts) {
    opts = opts || {};
    if (opts === true) opts = { meal: 'included' };
    var weekly = Math.round(clampNum(hours, 5, 40, 20));
    var rate = opts.rate == null ? MW.hourly : clampNum(opts.rate, 0, 100000, MW.hourly);
    var mealMode = opts.meal === true ? 'included' : (opts.meal || 'none');
    if (mealMode !== 'included' && mealMode !== 'separate') mealMode = 'none';
    var mealAmt = mealMode === 'none' ? 0 : MW.mealTaxFreeLimit;
    var other = clampNum(opts.other == null ? 0 : opts.other, 0, 1000000, 0);
    var holidayMet = opts.holidayMet !== false;
    var family = Math.round(clampNum(opts.family == null ? 1 : opts.family, 1, 11, 1));
    var kids = Math.round(clampNum(opts.kids == null ? 0 : opts.kids, 0, 5, 0));
    var ratio = opts.ratio === 80 ? 80 : (opts.ratio === 120 ? 120 : 100);
    var holidayEligible = weekly >= MW.weeklyHolidayMinHours && holidayMet;
    var holidayH = holidayEligible ? Math.round(weekly / MW.weeklyHolidayFullHours * MW.holidayHoursPerWeek * 10) / 10 : 0;
    var holidayPay = Math.round(holidayH * rate);
    var weeklyPay = Math.round(weekly * rate) + holidayPay;
    var monthH = mwMonthlyHours(weekly, holidayEligible);
    var monthHr = Math.round(monthH * 100) / 100;
    var gross = Math.round(monthH * rate);
    var gross26 = Math.round(monthH * MW.prevHourly);
    var contractH = Math.round(weekly * MW.monthWeeksFactor * 100) / 100;
    var taxableGross = gross + (mealMode === 'separate' ? mealAmt : 0);
    var taxable = Math.max(0, gross - (mealMode === 'included' ? mealAmt : 0) - other);
    var autoPen = contractH >= 60, autoHealth = contractH >= 60, autoEmp = weekly >= MW.weeklyHolidayMinHours;
    var insSel = opts.ins || {};
    var penOn = insSel.pen == null ? autoPen : !!insSel.pen;
    var healthOn = insSel.health == null ? autoHealth : !!insSel.health;
    var empOn = insSel.emp == null ? autoEmp : !!insSel.emp;
    var pbase = Math.min(Math.max(taxable, MW.pensionBaseFloor), MW.pensionBaseCap);
    var pension = penOn ? Math.floor(pbase / 1000) * Math.round(MW.rates2027.pension.employee * 1000) : 0;
    var health = healthOn ? floor10(taxable * MW.rates2027.health.employee) : 0;
    var ltc = healthOn ? floor10(health * MW.rates2027.ltc.healthRatio) : 0;
    var emp = empOn ? floor10(taxable * MW.rates2027.employment.employee) : 0;
    var ins = pension + health + ltc + emp;
    var tableTax = mwIncomeTax(taxable, family);
    var cd = MW.childDeduction;
    var childDed = kids <= 0 ? 0 : (kids === 1 ? cd.one : (kids === 2 ? cd.two : cd.two + (kids - 2) * cd.extra));
    var incomeTax = Math.round(Math.max(0, tableTax - childDed) * ratio / 100);
    var localTax = Math.round(incomeTax * 0.1 / 10) * 10;
    var tax = incomeTax + localTax;
    var net = taxableGross - ins - tax;
    var gross15 = Math.round(mwMonthlyHours(15, true) * rate);
    var grossWithHoliday = holidayEligible ? gross : Math.round(mwMonthlyHours(weekly, true) * rate);
    return {
      hours: weekly, rate: rate, belowMin: rate < MW.hourly,
      holidayMet: holidayMet, holidayEligible: holidayEligible,
      holidayH: holidayH, holidayPay: holidayPay, weeklyPay: weeklyPay,
      monthH: monthH, monthHr: monthHr, gross: gross, gross26: gross26, diff26: gross - gross26,
      annualGross: gross * 12, annualGross26: gross26 * 12, annualDiff26: (gross - gross26) * 12,
      annualNet: net * 12,
      mealMode: mealMode, mealAmt: mealAmt, other: other, taxableGross: taxableGross, taxable: taxable,
      contractH: contractH,
      penOn: penOn, healthOn: healthOn, empOn: empOn, autoPen: autoPen, autoHealth: autoHealth, autoEmp: autoEmp,
      pension: pension, health: health, ltc: ltc, emp: emp, ins: ins,
      tableTax: tableTax, childDed: childDed, incomeTax: incomeTax, localTax: localTax, tax: tax, net: net,
      ratio: ratio, family: family, kids: kids,
      gross15: gross15, diff15: gross15 - gross, grossWithHoliday: grossWithHoliday,
      holidayGap: Math.max(0, grossWithHoliday - gross)
    };
  }
  function minWageVerdict(r) {
    if (r.hours < 15) {
      return '주 ' + r.hours + '시간이면 주휴수당이 없어요. 주휴수당은 4주 평균 주 소정근로시간이 15시간 이상일 때 생겨요. 같은 시급으로 주 15시간을 채우면 월평균 예상 환산액이 ' + comma(r.gross15) + '원이라 지금(' + comma(r.gross) + '원)보다 월 ' + comma(r.diff15) + '원 늘어요.';
    }
    if (!r.holidayEligible) {
      return '주휴수당 요건을 못 채운 경우로 계산했어요. 주휴 ' + (r.hours / 5) + '시간(주휴수당 ' + comma(Math.round(r.hours / 5 * r.rate)) + '원)이 붙으면 월평균 예상 환산액이 ' + comma(r.grossWithHoliday) + '원으로 지금(' + comma(r.gross) + '원)보다 월 ' + comma(r.holidayGap) + '원 늘어요.';
    }
    var head = '주 ' + r.hours + '시간이면 주휴 ' + r.holidayH + '시간(주휴수당 ' + comma(r.holidayPay) + '원)이 붙어 2027년 월평균 예상 환산액이 ' + comma(r.gross) + '원이에요.';
    var mid = '4대보험·소득세를 빼면 예상 실수령액은 월 ' + comma(r.net) + '원이에요.';
    var tail = ' 2026년 같은 조건(' + comma(r.gross26) + '원)보다 세전 월 ' + comma(r.diff26) + '원, 연 ' + comma(r.annualDiff26) + '원 늘어요.';
    if (r.belowMin) tail += ' 입력한 시급 ' + comma(r.rate) + '원은 2027년 최저임금 10,700원보다 낮아요.';
    return head + ' ' + mid + tail;
  }
  function minWageTip(r) {
    var tips = [];
    if (r.belowMin) tips.push('2027년 최저임금은 시간급 10,700원(고용노동부고시 제2026-60호)이에요. 입력한 시급이 이보다 낮으면 최저임금 위반이에요.');
    if (r.hours < 15) {
      if (r.penOn && r.healthOn) {
        tips.push('주 15시간 미만이면 주휴수당이 없고 고용보험도 원칙적으로 빠져요. 같은 사업장에서 3개월 이상 계속 일하면 고용보험이 적용될 수 있어요. 월 소정근로시간 ' + r.contractH + '시간은 국민연금·건강보험 가입 기준(월 60시간)을 넘어요.');
      } else {
        tips.push('주 15시간 미만이면 주휴수당이 없고 고용보험도 원칙적으로 빠져요. 월 소정근로시간이 ' + r.contractH + '시간이라 국민연금·건강보험 가입 제외 기준(월 60시간)에 걸려요. 3개월 이상 계속 근로 등 예외가 있으니 사업장에 확인하세요.');
      }
    }
    if (r.hours >= 15 && !r.holidayMet) tips.push('주휴수당은 4주 평균 주 소정근로시간 15시간 이상이면서 소정근로일을 개근해야 생겨요. 지각·조퇴는 결근으로 보지 않아요.');
    if (r.mealMode === 'included') tips.push('식대 비과세 20만 원은 월급여 안에 들어 있다고 보고 과세 대상 월급여에서 뺐어요. 최저임금 위반 여부를 볼 때는 매월 정기적으로 받는 현금 식대도 세전 임금에 넣어 비교해요.');
    else if (r.mealMode === 'separate') tips.push('식대 비과세 20만 원은 월급여와 따로 받는다고 보고, 세전 수령액에는 더하되 소득세·4대보험에서는 뺐어요. 최저임금 위반 여부를 볼 때는 이 식대도 세전 임금에 넣어 비교해요.');
    if (r.other > 0) tips.push('기타 비과세 ' + comma(r.other) + '원은 과세 대상 월급여에서 뺐어요. 비과세 요건에 맞는 항목인지 급여명세서로 확인하세요.');
    if (r.kids > 0) tips.push('8~20세 자녀 ' + r.kids + '명은 간이세액표 세액에서 자녀 수별 금액(1명 20,830원, 2명 45,830원, 3명 이상은 45,830원+2명 초과 1명당 33,330원)을 뺐어요.');
    if (r.ratio !== 100) tips.push('원천징수 비율 ' + r.ratio + '%는 근로소득 간이세액표 세액에 곱한 비율이에요. 80%·120%는 회사가 신청해 적용하는 비율이고, 연말정산에서 실제 세금과 정산돼요.');
    tips.push('장기요양 0.9994%(건강보험료의 13.90%)는 2026.12.22. 국무회의 의결값이라 공포 확인이 필요하고, 고용보험 0.9%는 현행 기준이에요. 실업급여 2.0% 개정안이 공포되면 근로자 부담이 0.1%포인트 늘어요. 소득세는 2026.2.27. 개정 근로소득 간이세액표(2027년 표 공표 전) 기준이라 실제 급여명세서와 차이가 날 수 있어요.');
    return tips.join(' ');
  }

  function mwResultText(r) {
    var lines = [];
    lines.push('[2027년 최저임금 계산 결과]');
    lines.push('· 시급 ' + comma(r.rate) + '원 · 주 소정근로시간 ' + r.hours + '시간 · 주휴 ' + (r.holidayH > 0 ? r.holidayH + '시간(주휴수당 ' + comma(r.holidayPay) + '원)' : '없음'));
    lines.push('· 2027년 월평균 세전 환산액: ' + comma(r.gross) + '원 (2026년 같은 조건 ' + comma(r.gross26) + '원, ' + (r.diff26 >= 0 ? '+' : '') + comma(r.diff26) + '원)');
    lines.push('· 4대보험 ' + comma(r.ins) + '원, 소득세·지방소득세 ' + comma(r.tax) + '원 공제');
    lines.push('· 예상 월 실수령액: ' + comma(r.net) + '원');
    lines.push('· 연간 예상: 세전 ' + comma(r.annualGross) + '원 / 실수령 ' + comma(r.annualNet) + '원');
    lines.push('※ 4대보험·소득세는 예상치이며(2026년 개정 간이세액표 참고), 실제 급여명세서와 다를 수 있어요. 주휴수당 요건: 4주 평균 주 15시간 이상 + 소정근로일 개근.');
    lines.push('출처: https://kkulpickon.com/tools/minimum-wage-calc.html (' + (KKP_DATA.lastVerified || '').replace(/-/g, '.') + ' 확인)');
    return lines.join('\n');
  }

  /* 2027년 기초연금 계산 (KP.calcBasicPension)
     - house: 'single' 단독가구 / 'couple1' 부부가구·1인 수급 / 'couple'(='couple2') 부부가구·2인 수급
     - 법 근거: 기초연금법 제2조제4호(소득인정액 = 본인 및 배우자 소득평가액·재산의 소득환산액 합산),
       제8조제1항(본인과 그 배우자가 모두 기초연금 수급권자인 경우에만 각 20% 감액),
       시행령 제4조제2항(배우자가 있는 노인가구 선정기준액 = 배우자가 없는 노인가구의 160%).
       → 부부 중 한 명만 받아도 부부가구(부부 합산 소득·재산, 부부가구 선정기준액)로 판정하되,
         20% 부부감액은 적용되지 않는다(보건복지부 기초연금 누리집 "부부 중 한 분만 신청하시는 경우도 부부가구에 해당").
     - 4월 이후 금액은 기초연금법 개정안(의안 2224166) 통과 전 예상액이다(하위 30% 이하 380,000원은 정부안·장관 고시 위임). */
  var BP = KKP_DATA.basicPension;
  function bpHousehold(house) {
    if (house === 'couple1') return 'couple1';
    if (house === 'couple' || house === 'couple2') return 'couple2';
    return 'single';
  }
  function bpTierCalc(hk, tierKey) {
    var t = BP.tiers[tierKey];
    var two = hk === 'couple2';
    var janEach = two ? Math.round(BP.baseAmount * (1 - BP.coupleCutJanMar)) : BP.baseAmount;
    var janTotal = two ? janEach * 2 : janEach;
    var jan3 = janTotal * BP.janMarMonths;
    var cutApr = two ? (tierKey === 't3' ? BP.coupleCutJanMar : BP.coupleCutFromApr) : 0;
    var aprEach = two ? Math.round(t.aprAmount * (1 - cutApr) / 10) * 10 : t.aprAmount;
    var aprTotal = two ? aprEach * 2 : aprEach;
    var apr9 = aprTotal * BP.aprMonths;
    var annual = jan3 + apr9;
    var annual2026 = two ? BP.annual2026.couple : BP.annual2026.single;
    var retroEach = (tierKey === 't1' || tierKey === 't2') ? BP.retro.perPerson : 0;
    return {
      tier: tierKey, label: t.label, shortLabel: t.shortLabel, status: t.status, statusShort: t.statusShort,
      cutApr: cutApr, janEach: janEach, janTotal: janTotal, jan3: jan3,
      aprUnit: t.aprAmount, aprEach: aprEach, aprTotal: aprTotal, apr9: apr9,
      monthlyUp: aprTotal - janTotal,
      annual: annual, annual2026: annual2026, annualUp: annual - annual2026,
      retroEach: retroEach, retroTotal: two ? retroEach * 2 : retroEach
    };
  }
  function calcBasicPension(house, tier) {
    var hk = bpHousehold(house);
    var two = hk === 'couple2';
    var valid = (tier === 't1' || tier === 't2' || tier === 't3');
    var key = valid ? tier : 'unknown';
    var unknown = !valid;
    var t = valid ? bpTierCalc(hk, key) : null;
    var tr = { t1: bpTierCalc(hk, 't1'), t2: bpTierCalc(hk, 't2'), t3: bpTierCalc(hk, 't3') };
    var janEach = two ? Math.round(BP.baseAmount * (1 - BP.coupleCutJanMar)) : BP.baseAmount;
    var janTotal = two ? janEach * 2 : janEach;
    var jan3 = janTotal * BP.janMarMonths;
    var annual2026 = two ? BP.annual2026.couple : BP.annual2026.single;
    var annualMin = jan3 + tr.t3.aprTotal * BP.aprMonths;
    var annualMax = jan3 + tr.t1.aprTotal * BP.aprMonths;
    return {
      house: hk, couple: hk !== 'single', twoRecipients: two, perPerson: two ? 2 : 1,
      tier: key, unknown: unknown,
      janEach: janEach, janTotal: janTotal, jan3: jan3,
      aprUnit: t ? t.aprUnit : 0, aprEach: t ? t.aprEach : 0, aprTotal: t ? t.aprTotal : 0, apr9: t ? t.apr9 : 0,
      cutApr: t ? t.cutApr : 0,
      monthlyUp: t ? t.monthlyUp : 0,
      annual: t ? t.annual : 0, annual2026: annual2026, annualUp: t ? t.annualUp : 0,
      retroEach: t ? t.retroEach : 0, retroTotal: t ? t.retroTotal : 0,
      retroMax: two ? BP.retro.perPerson * 2 : BP.retro.perPerson,
      maxAprEach: tr.t1.aprEach, maxAprTotal: tr.t1.aprTotal, monthlyUpMax: tr.t1.monthlyUp,
      aprMinTotal: tr.t3.aprTotal, aprMaxTotal: tr.t1.aprTotal,
      apr9Min: tr.t3.apr9, apr9Max: tr.t1.apr9,
      annualMin: annualMin, annualMax: annualMax, annualUpMax: annualMax - annual2026,
      tiers: tr
    };
  }
  /* [확장 설계 · 미발표] 2027년 소득인정액 30%·45% 구간 경계가 고시되면
     소득인정액 입력값으로 구간을 분류하도록 자리만 준비해 두었다.
     경계값이 null이거나 incomeExtension.enabled가 false이면 아무 구간도 판정하지 않고 null을 돌려준다. */
  function classifyBasicPensionTier(house, incomeAssessment) {
    var ext = BP.incomeExtension;
    if (!ext || !ext.enabled) return null;
    var hk = bpHousehold(house);
    var lim = hk === 'couple2' ? ext.boundaries.couple : ext.boundaries.single;
    var x = Number(incomeAssessment);
    if (!lim || lim.b30 == null || lim.b45 == null || lim.criteria == null || !isFinite(x)) return null;
    if (x <= lim.b30) return 't1';
    if (x <= lim.b45) return 't2';
    if (x <= lim.criteria) return 't3';
    return null;
  }
  function basicPensionVerdict(r) {
    var who = r.house === 'couple2' ? '부부 모두 수급' : (r.house === 'couple1' ? '부부 중 1인 수급' : '단독가구');
    if (r.unknown) {
      return who + ' 기준으로 1~3월은 ' + (r.twoRecipients ? '부부 합계 ' : '') + '월 ' + comma(r.janTotal) + '원이에요. 4월부터는 소득 구간에 따라 ' + (r.twoRecipients ? '부부 합계 ' : '월 ') + comma(r.aprMinTotal) + '~' + comma(r.aprMaxTotal) + '원으로 갈리고, 2027년 연간 예상은 ' + comma(r.annualMin) + '~' + comma(r.annualMax) + '원이에요. 2027년 선정기준액이 고시(법정 기한 2026-12-31)되면 복지로 모의계산으로 내 구간을 확인해 보세요.';
    }
    var tierText = BP.tiers[r.tier].label;
    if (r.tier === 't3') {
      return who + ' · ' + tierText + '은 4월 이후에도 ' + (r.twoRecipients ? '부부 합계 ' : '') + '월 ' + comma(r.aprTotal) + '원으로 동결이에요. 연간 ' + comma(r.annual) + '원으로 2026년과 같고, 물가 인상분 소급 대상도 아니에요.';
    }
    return who + ' · ' + tierText + '은 1~3월 월 ' + comma(r.janTotal) + '원, 4월부터는 월 ' + comma(r.aprTotal) + '원(개정안·정부안 기준 예상)으로 월 ' + comma(r.monthlyUp) + '원 늘어요. 2027년 연간 예상은 ' + comma(r.annual) + '원으로 2026년(' + comma(r.annual2026) + '원)보다 +' + comma(r.annualUp) + '원이에요. 4월 이후 금액은 기초연금법 개정안이 본회의를 통과해야 적용돼요.';
  }
  function basicPensionTip(r) {
    var tips = [];
    tips.push('2027년 선정기준액(소득인정액 경계값)과 구간 경계는 아직 고시 전이에요. 법정 기한은 2026년 12월 31일이고, 2026년 값은 단독 247만 원·부부 395만 2,000원이었어요.');
    if (r.house === 'couple1') tips.push('부부 중 한 명만 신청해도 부부가구로 보아 소득인정액은 부부 합산, 선정기준액은 부부가구 기준(2026년 395만 2,000원, 단독의 160%)으로 판정해요. 두 사람 모두 수급자가 아니므로 20% 부부감액은 적용되지 않아요.');
    if (r.unknown) {
      tips.push('구간은 노인 소득 순위 30%·45% 기준이에요. 소득인정액은 소득과 재산을 월 소득으로 환산해 합친 금액이라 복지로 모의계산으로 확인하는 게 정확해요.');
    } else {
      tips.push('이 금액은 감액 전 최대치예요. 국민연금 급여액이 기준연금액의 150%를 넘으면 국민연금 연계 감액이, 소득인정액과 기초연금을 더한 금액이 선정기준액을 넘으면 소득역전방지 감액이 적용될 수 있어요.');
    }
    if (r.twoRecipients && r.tier !== 't3' && !r.unknown) tips.push('부부 감액을 10%로 낮추는 것도 개정안에 담긴 내용이라 본회의 표결 전이에요.');
    if (r.tier !== 't3' || r.unknown) tips.push('소급분은 1인당 27,270원(월 9,090원×3개월)이고, 부부 54,540원은 감액 전 단순 합산액이에요. 지급 시기·방법과 부부 감액 적용 여부는 아직 공표되지 않았어요.');
    return tips.join(' ');
  }

  /* 2026년 기초연금 소득인정액·수급 여부 계산 (KP.calcBasicPension2026)
     inp: { house:'single'|'couple1'|'couple2', area:'metro'|'mid'|'rural',
            work, publicPension, other, general, finance, debt (만 원), aAmount (원) }
     반환: 소득평가액·재산의 소득환산액·소득인정액·선정기준액·수급 가능 여부·받는 사람별 금액·참고용 연계감액 추정 */
  var BP26 = BP.calc2026;
  function bp26Floor10(n) { return Math.floor(n / 10 + 1e-6) * 10; }
  function calcBasicPension2026(inp) {
    inp = inp || {};
    function nonNeg(v) { v = Number(v); return isFinite(v) && v > 0 ? v : 0; }
    var house = (inp.house === 'couple2' || inp.house === 'couple') ? 'couple2' : (inp.house === 'couple1' ? 'couple1' : 'single');
    var area = BP26.baseProperty[inp.area] != null ? inp.area : 'metro';
    var two = house === 'couple2';

    var workWon = Math.round(nonNeg(inp.work) * 10000);
    var pubWon = Math.round(nonNeg(inp.publicPension) * 10000);
    var otherWon = Math.round(nonNeg(inp.other) * 10000);
    var aAmount = Math.round(nonNeg(inp.aAmount));
    var generalWon = Math.round(nonNeg(inp.general) * 10000);
    var financeWon = Math.round(nonNeg(inp.finance) * 10000);
    var debtWon = Math.round(nonNeg(inp.debt) * 10000);

    /* ① 월 소득평가액 = {0.7 × (근로소득 − 116만 원)} + 공적연금·기타소득 */
    var workAfterDeduction = Math.max(0, workWon - BP26.workerDeduction);
    var earnedEval = Math.round(workAfterDeduction * BP26.workerRate);
    var incomeEval = earnedEval + pubWon + otherWon;

    /* ② 재산의 월 소득환산액 = [{(일반재산 − 기본재산액) + (금융재산 − 2,000만 원) − 부채} × 4% ÷ 12] */
    var financeAfterDeduction = Math.max(0, financeWon - BP26.financeDeduction);
    var baseProperty = BP26.baseProperty[area];
    var propertyRaw = generalWon - baseProperty + financeAfterDeduction - debtWon;
    var propertyBase = Math.max(0, propertyRaw);
    var propertyEval = bp26Floor10(propertyBase * BP26.propertyRate / 12);

    /* ③ 소득인정액 = 소득평가액 + 재산의 소득환산액 */
    var incomeRecognized = incomeEval + propertyEval;

    var criteria = house === 'single' ? BP26.criteria.single : BP26.criteria.couple;
    var eligible = incomeRecognized <= criteria;

    /* 받는 사람별 2026년 기준연금액 — 부부 2인 수급만 각 20% 감액(1인당 279,760원, 합계 559,520원) */
    var perPerson = two ? BP26.coupleEach : BP26.baseAmount;
    var monthlyTotal = two ? BP26.coupleTotal : BP26.baseAmount;
    var payouts = [];
    if (eligible) {
      if (two) payouts = [{ who: '본인', amount: BP26.coupleEach }, { who: '배우자', amount: BP26.coupleEach }];
      else payouts = [{ who: '본인', amount: BP26.baseAmount }];
    }

    /* 참고용 국민연금 연계감액 추정 (기준연금액의 150% = 524,550원 초과 시)
       A급여액 적용 산식 = (기준연금액 − 2/3 × A급여액) + 부가연금액 (괄호 결과가 음수면 0, 174,850~349,700원)
       국민연금 급여액등 적용 산식 = 기준연금액의 250% − 국민연금 급여액등 (급여액 150% 초과~200% 이하 구간에서 비교) */
    var link = BP26.pensionLink;
    var linkInfo = { applicable: false, estimate: null, aFormula: null, bFormula: null };
    var aFormula = null;
    if (aAmount > 0) {
      var aBase = Math.max(0, BP26.baseAmount - (2 / 3) * aAmount);
      aFormula = Math.max(link.addon, Math.min(BP26.baseAmount, bp26Floor10(aBase + link.addon)));
      linkInfo.aFormula = aFormula;
    }
    if (pubWon > link.threshold) {
      linkInfo.applicable = true;
      if (pubWon <= link.cap200) {
        var bFormula = Math.max(0, Math.min(BP26.baseAmount, link.cap250 - pubWon));
        linkInfo.bFormula = bFormula;
        linkInfo.estimate = aFormula != null ? Math.max(aFormula, bFormula) : bFormula;
      } else {
        linkInfo.estimate = aFormula;
      }
    } else if (aAmount > link.threshold) {
      linkInfo.applicable = true;
      linkInfo.estimate = aFormula;
    }

    /* 소득역전방지 감액 위험: 소득인정액 + 기초연금액(부부감액 후) > 선정기준액 */
    var inversionExcess = eligible ? (incomeRecognized + monthlyTotal - criteria) : 0;

    return {
      house: house, area: area, twoRecipients: two,
      workWon: workWon, pubWon: pubWon, otherWon: otherWon, aAmount: aAmount,
      generalWon: generalWon, financeWon: financeWon, debtWon: debtWon,
      workAfterDeduction: workAfterDeduction, earnedEval: earnedEval, incomeEval: incomeEval,
      financeAfterDeduction: financeAfterDeduction, baseProperty: baseProperty,
      propertyRaw: propertyRaw, propertyBase: propertyBase, propertyEval: propertyEval,
      propertyRate: BP26.propertyRate,
      incomeRecognized: incomeRecognized,
      criteria: criteria, eligible: eligible, gap: criteria - incomeRecognized,
      perPerson: perPerson, monthlyTotal: eligible ? monthlyTotal : 0,
      baseMonthlyTotal: monthlyTotal, payouts: payouts,
      link: linkInfo,
      incomeInversionRisk: inversionExcess > 0,
      inversionExcess: inversionExcess > 0 ? inversionExcess : 0
    };
  }

  /* 아동수당 자동지급 확인 (KP.calcChildAllowanceCheck)
     - 근거: 아동수당법(법률 제22101호, 2026.10.20. 공포, 2027.1.21. 시행) 부칙 제1조~제3조
       · 2027.1.21. 이후 출생아: 별도 신청 없이 출생한 달부터(제10조제1항)
       · 시행 전 출생아(2027.1.1.~1.20. 포함): 종전 규정 — 출생일 포함 60일 안에 신청하면 출생한 달부터 */
  var CA = KKP_DATA.childAllowance;
  function parseIsoDate(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || ''));
    if (!m) return null;
    var d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
    if (d.getUTCFullYear() !== Number(m[1]) || d.getUTCMonth() !== Number(m[2]) - 1 || d.getUTCDate() !== Number(m[3])) return null;
    return d;
  }
  function addDaysUtc(d, n) { return new Date(d.getTime() + n * 86400000); }
  function calcChildAllowanceCheck(birthStr, todayStr) {
    var birth = parseIsoDate(birthStr);
    if (!birth) return null;
    var today = todayStr ? parseIsoDate(todayStr) : (function () {
      var n = new Date();
      return new Date(Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()));
    })();
    var eff = parseIsoDate(CA.effectiveDate);
    var deadline = addDaysUtc(birth, CA.retroDays - 1); /* 출생일을 1일째로 세어 60일째 */
    var dayGap = Math.round((deadline.getTime() - today.getTime()) / 86400000);
    var ddayGap = Math.round((birth.getTime() - today.getTime()) / 86400000);
    var wd = deadline.getUTCDay();
    var weekday = ['일', '월', '화', '수', '목', '금', '토'][wd];
    var isWeekend = wd === 0 || wd === 6;
    var mode = birth.getTime() >= eff.getTime() ? 'auto' : 'apply';
    var janRange = birth.getTime() >= parseIsoDate('2027-01-01').getTime() && birth.getTime() < eff.getTime();
    return {
      birth: birth, today: today, eff: eff, deadline: deadline, weekday: weekday, isWeekend: isWeekend,
      daysLeft: dayGap, daysUntilBirth: ddayGap, mode: mode, janRange: janRange,
      pastDeadline: dayGap < 0, futureBirth: ddayGap > 0,
      underReform: birth.getTime() >= parseIsoDate('2027-01-01').getTime() && birth.getTime() < parseIsoDate('2027-07-01').getTime()
    };
  }

  var API = {
    calcOnnuri: calcOnnuri, onnuriVerdict: onnuriVerdict,
    calcMarriage: calcMarriage, marriageVerdict: marriageVerdict, marriageTip: marriageTip,
    calcPension: calcPension, pensionVerdict: pensionVerdict, pensionTip: pensionTip,
    calcFreelancer: calcFreelancer, freelancerVerdict: freelancerVerdict, freelancerTip: freelancerTip,
    calcSalary2027: calcSalary2027, salaryVerdict: salaryVerdict, salaryTip: salaryTip,
    calcMinimumWage: calcMinimumWage, minWageVerdict: minWageVerdict, minWageTip: minWageTip,
    calcBasicPension: calcBasicPension, calcBasicPension2026: calcBasicPension2026, classifyBasicPensionTier: classifyBasicPensionTier, bpHousehold: bpHousehold,
    basicPensionVerdict: basicPensionVerdict, basicPensionTip: basicPensionTip,
    calcChildAllowanceCheck: calcChildAllowanceCheck,
    formatWon: formatWon, ONNURI_PLACES: ONNURI_PLACES, FREELANCER_JOBS: FREELANCER_JOBS,
    KKP_DATA: KKP_DATA
  };
  root.KP = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  if (typeof document === 'undefined') return;

  /* ---------- helpers ---------- */
  function $(id) { return document.getElementById(id); }
  function $all(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }

  /* ---------- v17: 모바일 햄버거 메뉴 (≤768px) ---------- */
  var navToggle = $('nav-toggle');
  var mobileMenu = $('mobile-menu');
  var mobileBackdrop = $('mobile-backdrop');

  function isMobileMenuOpen() {
    return !!(mobileMenu && !mobileMenu.hidden);
  }
  function closeMobileMenu(restoreFocus) {
    if (!isMobileMenuOpen()) return;
    mobileMenu.hidden = true;
    if (mobileBackdrop) mobileBackdrop.hidden = true;
    document.body.classList.remove('nav-open');
    if (navToggle) {
      navToggle.setAttribute('aria-expanded', 'false');
      navToggle.setAttribute('aria-label', '메뉴 열기');
      if (restoreFocus) navToggle.focus();
    }
  }
  function openMobileMenu() {
    if (!mobileMenu || !navToggle) return;
    mobileMenu.hidden = false;
    if (mobileBackdrop) mobileBackdrop.hidden = false;
    document.body.classList.add('nav-open');
    navToggle.setAttribute('aria-expanded', 'true');
    navToggle.setAttribute('aria-label', '메뉴 닫기');
    var first = mobileMenu.querySelector('a, button');
    if (first && first.focus) first.focus();
  }
  if (navToggle && mobileMenu) {
    navToggle.addEventListener('click', function () {
      if (isMobileMenuOpen()) closeMobileMenu(true);
      else openMobileMenu();
    });
    if (mobileBackdrop) {
      mobileBackdrop.addEventListener('click', function () { closeMobileMenu(true); });
    }
    document.addEventListener('click', function (e) {
      if (!isMobileMenuOpen()) return;
      var t = e.target;
      if (t && t.closest && t.closest('.site-header')) return;
      closeMobileMenu(false);
    });
    document.addEventListener('keydown', function (e) {
      if (!isMobileMenuOpen()) return;
      if (e.key === 'Escape' || e.key === 'Esc') {
        closeMobileMenu(true);
        return;
      }
      if (e.key === 'Tab') {
        var f = $all('.site-header a[href], .site-header button:not([disabled])').filter(function (el) {
          var r = el.getBoundingClientRect();
          return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden';
        });
        if (!f.length) return;
        var firstEl = f[0], lastEl = f[f.length - 1];
        if (e.shiftKey && document.activeElement === firstEl) { e.preventDefault(); lastEl.focus(); }
        else if (!e.shiftKey && document.activeElement === lastEl) { e.preventDefault(); firstEl.focus(); }
      }
    });
    mobileMenu.addEventListener('click', function (e) {
      if (e.target && e.target.closest && e.target.closest('a')) closeMobileMenu(true);
    });
    window.addEventListener('resize', function () {
      if (window.innerWidth > 768) closeMobileMenu(false);
    });
  }

  /* ---------- 홈: 전체(카테고리 섹션) / ?cat= 개별 탭 목록 + 글 더 보기 ---------- */
  var homeSections = $('home-sections');
  if (homeSections) {
    var flatGrid = $('article-grid');
    var hero = $('hero');
    var sectionHead = $('section-head');
    var listTitle = $('list-title');
    var listDesc = $('list-desc');
    var tabLinks = $all('.tabs .tab');
    var mTabLinks = $all('.mobile-menu .m-tab');
    var catGrids = $all('.cat-grid', homeSections);
    var moreLinks = $all('.cat-more', homeSections);
    var loadMoreWrap = $('load-more-wrap');
    var loadMoreBtn = $('load-more');
    var PAGE_SIZE = 6;
    var SECTION_LIMIT = { welfare: 3, tax: 3, work: 3, life: 3, tools: 4 };
    var CAT_TITLE = { welfare: '지원금·복지', tax: '세금·환급', work: '월급·퇴직', life: '생활비·절약', tools: '혜택 계산기' };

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
      mTabLinks.forEach(function (t) {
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

    mTabLinks.forEach(function (t) {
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
      '<div class="res-card' + (d > 0 ? '' : ' pick') + '">' +
        '<div class="res-top"><span class="res-when">지금 구매 (2026년 12월)</span><span class="pill orange">할인 없음 · 액면가</span></div>' +
        '<dl class="res-rows">' +
          '<div><dt>구매 시 결제</dt><dd>' + formatWon(r.payNow) + '</dd></div>' +
          '<div><dt>결제 후 환급</dt><dd class="muted-txt">없음</dd></div>' +
          '<div class="total"><dt>최종 부담</dt><dd>' + formatWon(r.finalNow) + '</dd></div>' +
          '<div class="benefit"><dt>누리는 혜택</dt><dd>' + formatWon(r.benefitNow) + '</dd></div>' +
        '</dl>' +
        '<p class="res-foot">7% 할인은 12월 24일 오후 3시 예산 소진 종료 · 지금 구매분은 2027년에 써도 환급 없음</p>' +
      '</div>' +
      '<div class="res-card' + (d > 0 ? ' pick' : '') + '">' +
        '<div class="res-top"><span class="res-when">2027년 1월 1일 이후 구매</span><span class="pill purple">선할인 5% + 환급 ' + r.refundText + '</span></div>' +
        '<dl class="res-rows">' +
          '<div><dt>구매 시 결제</dt><dd>' + formatWon(r.payAtBuy27) + '</dd></div>' +
          '<div><dt>결제 후 환급</dt><dd class="benefit">+' + formatWon(r.refund27) + '</dd></div>' +
          '<div class="total"><dt>최종 부담</dt><dd>' + formatWon(r.final27) + '</dd></div>' +
          '<div class="benefit"><dt>누리는 혜택</dt><dd>' + formatWon(r.benefit27) + '</dd></div>' +
        '</dl>' +
        '<p class="res-foot">2027년 1월 이후 구매분부터 환급 적용 · 2026년 충전분은 환급 제외 · 2026년 7% 할인 기준이면 혜택 ' + formatWon(r.benefit26) + '(종료)</p>' +
      '</div>';

    var badge;
    if (d > 0) badge = '2027년 +' + comma(d) + '원';
    else badge = '혜택 0원';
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
    if (part.total <= 0) return part.tax <= 0 ? '낼 세금 없음' : '다른 세액공제로 남은 세액 없음';
    return '소득세 ' + formatWon(part.incomeTax) + ' + 지방 ' + formatWon(part.localTax);
  }

  var mvMeOther = $('mv-me-other'), mvSpOther = $('mv-sp-other');

  function renderMarriage() {
    var me = Math.round(clampNum(mvMe.value, 0, 5000, 0));
    var sp = Math.round(clampNum(mvSp.value, 0, 5000, 0));
    var meO = mvMeOther ? clampNum(mvMeOther.value === '' ? 0 : mvMeOther.value, 0, 5000, 0) : 0;
    var spO = mvSpOther ? clampNum(mvSpOther.value === '' ? 0 : mvSpOther.value, 0, 5000, 0) : 0;
    mvMeRange.value = Math.min(200, me);
    mvSpRange.value = Math.min(200, sp);

    var r = calcMarriage(me, sp, meO, spO);

    function otherRow(label, part) {
      if (part.other <= 0) return '';
      return '<div><dt>' + label + ' 다른 세액공제·감면</dt><dd>-' + formatWon(part.other) + '<small>반영 후 남은 세액 ' + formatWon(part.remain) + '</small></dd></div>';
    }

    mvResult.innerHTML =
      '<div class="res-card pick blue-pick">' +
        '<div class="res-top"><span class="res-when">2026년 12월 31일까지 신고</span><span class="pill blue">확정 · 혼인세액공제</span></div>' +
        '<dl class="res-rows">' +
          otherRow('본인', r.a) +
          otherRow('배우자', r.b) +
          '<div><dt>본인 공제</dt><dd>' + formatWon(r.a.total) + '<small>' + rowDetail(r.a) + '</small></dd></div>' +
          '<div><dt>배우자 공제</dt><dd>' + formatWon(r.b.total) + '<small>' + rowDetail(r.b) + '</small></dd></div>' +
          '<div class="total"><dt>합계</dt><dd>' + formatWon(r.credit26) + '</dd></div>' +
        '</dl>' +
        '<p class="res-foot">법 시행 중(조세특례제한법 제92조) · 2027년 1~2월 연말정산 때 산출세액에서 차감(사업자는 2027년 5월)</p>' +
      '</div>' +
      '<div class="res-card">' +
        '<div class="res-top"><span class="res-when">2027년 1월 1일 이후 신고</span><span class="pill purple">예산 확정 · 법안 계류(미확정)</span></div>' +
        '<dl class="res-rows">' +
          '<div><dt>혼인지원금(정부안)</dt><dd>부부 100만 원<small>1인 50만 원 × 2명</small></dd></div>' +
          '<div><dt>소득·연령 요건</dt><dd>없음(정부안)</dd></div>' +
          '<div class="total"><dt>지급 시 합계(법 통과 시)</dt><dd>' + formatWon(r.grant27) + '</dd></div>' +
        '</dl>' +
        '<p class="res-foot">2027년 예산 1,663억 원 의결 · 근거 건강가정기본법 개정안(의안 2222265) 국회 심사 중 · 2027년 하반기 신청·지급 예정</p>' +
      '</div>';

    var badge = '확정 ' + formatWon(r.credit26) + ' / 미확정 ' + formatWon(r.grant27);
    mvVerdict.innerHTML = '<span class="verdict-badge">' + badge + '</span><span>' + marriageVerdict(r) + '</span>';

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
    [mvMeOther, mvSpOther].forEach(function (el) {
      if (!el) return;
      el.addEventListener('input', function () { renderMarriage(); });
      el.addEventListener('blur', function () { if (el.value !== '') el.value = Math.round(clampNum(el.value, 0, 5000, 0)); renderMarriage(); });
    });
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
  var pcTaxNum = $('pc-tax-num');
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

    var taxVal = pcTaxNum && pcTaxNum.value !== '' ? Number(pcTaxNum.value) : null;
    if (taxVal !== null && (!isFinite(taxVal) || taxVal < 0)) taxVal = null;
    var r = calcPension(p, i, currentBand(), taxVal);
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
        '<div class="res-top"><span class="res-when">최대 세액공제 효과</span><span class="pill purple">낼 세금이 충분할 때</span></div>' +
        '<dl class="res-rows">' +
          '<div class="benefit"><dt>세금이 줄어드는 최대 금액</dt><dd>' + formatWon(r.credit) + '</dd></div>' +
          '<div><dt>연금저축 남은 한도</dt><dd>' + formatWon(r.pensionLeft) + '</dd></div>' +
          '<div><dt>IRP 합산 남은 한도</dt><dd>' + formatWon(r.totalLeft) + '</dd></div>' +
          '<div class="total"><dt>한도 꽉 채우면 추가 세액공제</dt><dd>+' + formatWon(r.extra) + '</dd></div>' +
        '</dl>' +
        '<p class="res-foot">지방소득세 포함 · 세액공제는 결정세액에서 빼는 금액이라 결정세액이 0원이면 효과도 0원이에요.</p>' +
      '</div>' +
      '<div class="res-card' + (r.hasTax && r.cappedByTax ? ' pick blue-pick' : '') + '">' +
        '<div class="res-top"><span class="res-when">내 결정세액 기준 실제 공제</span><span class="pill' + (r.hasTax ? ' purple' : '') + '">' + (r.hasTax ? '결정세액 ' + formatWon(r.tax) : '결정세액 미입력') + '</span></div>' +
        (r.hasTax ?
          '<dl class="res-rows">' +
            '<div><dt>세액공제 전 결정세액</dt><dd>' + formatWon(r.tax) + '</dd></div>' +
            '<div class="benefit"><dt>실제로 줄어드는 세금</dt><dd>' + formatWon(r.effective) + '</dd></div>' +
            '<div><dt>한도 초과로 적용되지 않는 금액</dt><dd>' + (r.cappedByTax ? formatWon(r.unusedCredit) : '없음') + '</dd></div>' +
          '</dl>' +
          '<p class="res-foot">' + (r.cappedByTax ? '결정세액이 세액공제보다 적어 공제가 결정세액 ' + formatWon(r.tax) + '에서 멈춰요. 남는 금액은 이월되지 않아요.' : '낼 세금이 세액공제보다 많아 공제가 모두 적용돼요.') + ' 실제 환급액은 이미 낸 세금(기납부세액)에서 결정세액을 뺀 차이로 정해져요.</p>'
        :
          '<p class="res-foot">위의 "올해 예상 결정세액"에 값을 넣으면, 그 세금 안에서 실제로 줄어드는 금액을 계산해 드려요. 실제 환급액은 기납부세액과 결정세액의 차이로 정해져요.</p>') +
      '</div>';

    var badge = r.qualified >= 900 ? '900만 원 한도 달성' : '한도 채우면 +' + formatWon(r.extra);
    if (r.hasTax && r.cappedByTax) badge = '결정세액 한도 ' + formatWon(r.effective);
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
    if (pcTaxNum) {
      pcTaxNum.addEventListener('input', function () { renderPension('tax'); });
      pcTaxNum.addEventListener('blur', function () { if (pcTaxNum.value !== '') pcTaxNum.value = Math.round(clampNum(pcTaxNum.value, 0, 5000, 0)); renderPension('tax'); });
    }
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
        '<p class="res-foot">2026년 12월 31일까지 지급분' + (r.income26 > 0 && r.income26 < 1000 ? ' · 소득세 1,000원 미만이지만 인적용역은 소액부징수 예외로 원천징수' : '') + '</p>' +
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
        '<p class="res-foot">' + (r.excluded ? r.jobLabel + ' · 2027년에도 3.3%' : '2027년 1월 1일 이후 지급분 · 지급일 기준') + (r.income27 > 0 && r.income27 < 1000 ? ' · 소득세 1,000원 미만이지만 인적용역은 소액부징수 예외' : '') + '</p>' +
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


  /* ---------- 계산기 6: 2027년 최저임금 주휴수당·실수령액 ---------- */
  var mwHours = $('mw-hours'), mwHoursNum = $('mw-hours-num');
  var mwRateNum = $('mw-rate-num'), mwDaysNum = $('mw-days-num'), mwOther = $('mw-other');
  var mwFamily = $('mw-family'), mwKids = $('mw-kids');
  var mwResult = $('mw-result'), mwVerdict = $('mw-verdict'), mwTip = $('mw-tip');
  var mwHero = $('mw-hero'), mwCopy = $('mw-copy'), mwReset = $('mw-reset'), mwStatus = $('mw-action-status');
  var mwLast = null;
  var mwMeals = $all('input[name="mw-meal"]');
  var mwRatios = $all('input[name="mw-ratio"]');
  var mwDaysHoliday = $all('input[name="mw-holiday"]');
  var mwPen = $('mw-ins-pen'), mwHealth = $('mw-ins-health'), mwEmp = $('mw-ins-emp');
  var mwAutoBtn = $('mw-auto');
  var mwInsTouched = false;

  function checkedValue(list, fallback) {
    for (var i = 0; i < list.length; i++) if (list[i].checked) return list[i].value;
    return fallback;
  }
  function numVal(el, fallback) {
    if (!el) return fallback;
    var v = Number(el.value);
    return isFinite(v) && el.value !== '' ? v : fallback;
  }
  function currentMwMeal() { return checkedValue(mwMeals, 'none'); }
  function currentMwRatio() { return Number(checkedValue(mwRatios, '100')); }
  function currentMwHolidayMet() { return checkedValue(mwDaysHoliday, 'met') === 'met'; }

  function renderMinWage(source) {
    var raw = source === 'range' ? Number(mwHours.value) : Number(mwHoursNum.value);
    if (!isFinite(raw)) raw = 20;
    var hours = Math.round(clampNum(raw, 5, 40, 20));
    if (source === 'range') mwHoursNum.value = hours;
    else {
      mwHours.value = hours;
      if (raw !== hours) mwHoursNum.value = hours;
    }
    var auto = calcMinimumWage(hours, {});
    if (!mwInsTouched) {
      if (mwPen) mwPen.checked = auto.autoPen;
      if (mwHealth) mwHealth.checked = auto.autoHealth;
      if (mwEmp) mwEmp.checked = auto.autoEmp;
    }
    var opts = {
      rate: numVal(mwRateNum, MW.hourly),
      meal: currentMwMeal(),
      other: numVal(mwOther, 0),
      holidayMet: currentMwHolidayMet(),
      family: numVal(mwFamily, 1),
      kids: numVal(mwKids, 0),
      ratio: currentMwRatio(),
      ins: { pen: mwPen ? mwPen.checked : auto.autoPen, health: mwHealth ? mwHealth.checked : auto.autoHealth, emp: mwEmp ? mwEmp.checked : auto.autoEmp }
    };
    if (mwDaysNum && numVal(mwDaysNum, 5) > hours) mwDaysNum.value = Math.max(1, Math.min(7, hours));
    var r = calcMinimumWage(hours, opts);
    mwLast = r;

    if (mwHero) {
      var heroBadge = r.hours < 15 ? '<span class="calc-badge is-plain">주휴수당 없음 · 주 ' + r.hours + '시간</span>' :
        (!r.holidayEligible ? '<span class="calc-badge is-warn">주휴수당 미충족</span>' : '<span class="calc-badge is-fixed">월 실수령 예상</span>');
      var heroUp = r.hours < 15 ?
        '<div class="calc-hero-up"><span class="calc-hero-up-label">주 15시간 채우면 월 세전</span><strong>+' + comma(r.diff15) + '원</strong></div>' :
        '<div class="calc-hero-up"><span class="calc-hero-up-label">2026년 같은 조건보다 세전 월</span><strong>+' + comma(r.diff26) + '원</strong></div>';
      mwHero.innerHTML = '<section class="calc-hero' + (r.hours < 15 ? ' is-flat' : '') + '" aria-label="핵심 계산 결과">' +
        '<div class="calc-hero-head"><p class="calc-hero-label">2027년 월 예상 실수령액 (4대보험·소득세 공제 후)</p>' + heroBadge + '</div>' +
        '<p class="calc-hero-amount"><span class="calc-hero-num">' + comma(r.net) + '</span><span class="calc-hero-unit">원</span></p>' +
        '<p class="calc-hero-meta">주 ' + r.hours + '시간 · 주휴 ' + (r.holidayH > 0 ? r.holidayH + '시간(주휴수당 ' + comma(r.holidayPay) + '원)' : '없음') + ' · 세전 월 ' + comma(r.gross) + '원</p>' +
        heroUp + '</section>';
    }

    mwResult.innerHTML =
      '<div class="res-card">' +
        '<div class="res-top"><span class="res-when">주휴수당·주급</span><span class="pill ' + (r.holidayH > 0 ? 'purple' : 'orange') + '">' + (r.holidayH > 0 ? '주휴 ' + r.holidayH + '시간' : (r.hours < 15 ? '주휴 없음' : '주휴 미충족')) + '</span></div>' +
        '<dl class="res-rows">' +
          '<div><dt>주 소정근로시간</dt><dd>' + r.hours + '시간</dd></div>' +
          '<div><dt>주휴시간</dt><dd>' + (r.holidayH > 0 ? r.holidayH + '시간' : '없음') + '</dd></div>' +
          '<div><dt>주휴수당</dt><dd>' + comma(r.holidayPay) + '원</dd></div>' +
          '<div class="total"><dt>주급 합계(주휴 포함)</dt><dd>' + comma(r.weeklyPay) + '원</dd></div>' +
        '</dl>' +
        '<p class="res-foot">시급 ' + comma(r.rate) + '원 기준 · 4주 평균 주 15시간 이상 + 소정근로일 개근이면 주휴수당이 생겨요</p>' +
      '</div>' +
      '<div class="res-card">' +
        '<div class="res-top"><span class="res-when">월평균 예상 환산액(세전)</span><span class="pill blue">2027년 시급 ' + comma(r.rate) + '원</span></div>' +
        '<dl class="res-rows">' +
          '<div><dt>월평균 기준시간</dt><dd>' + r.monthHr + '시간</dd></div>' +
          '<div class="total"><dt>2027년 월평균 예상 환산액</dt><dd>' + comma(r.gross) + '원</dd></div>' +
          '<div><dt>2026년 같은 조건</dt><dd>' + comma(r.gross26) + '원</dd></div>' +
          '<div class="benefit"><dt>2026년보다</dt><dd>+' + comma(r.diff26) + '원<small>연 +' + comma(r.annualDiff26) + '원</small></dd></div>' +
        '</dl>' +
        '<p class="res-foot">' + (r.hours >= 40 && r.holidayEligible ? '주 40시간은 고시 월 환산 기준시간 209시간' : '(주 소정+주휴) × 365 ÷ 7 ÷ 12 · 중간 반올림 없이 원 단위만 반올림한 예상액') + (r.mealMode === 'included' ? ' · 과세 대상 월급여 ' + comma(r.taxable) + '원' : '') + '</p>' +
      '</div>' +
      '<div class="res-card">' +
        '<div class="res-top"><span class="res-when">4대보험 공제(월)</span><span class="pill orange">근로자 부담</span></div>' +
        '<dl class="res-rows">' +
          '<div><dt>국민연금 5.0%</dt><dd>' + (r.penOn ? comma(r.pension) + '원' : '0원<small>미가입 선택</small>') + '</dd></div>' +
          '<div><dt>건강보험 3.595%</dt><dd>' + (r.healthOn ? comma(r.health) + '원' : '0원<small>미가입 선택</small>') + '</dd></div>' +
          '<div><dt>장기요양(건보료의 13.90%)</dt><dd>' + (r.healthOn ? comma(r.ltc) + '원' : '0원<small>미가입 선택</small>') + '</dd></div>' +
          '<div><dt>고용보험 0.9%</dt><dd>' + (r.empOn ? comma(r.emp) + '원' : '0원<small>미가입 선택</small>') + '</dd></div>' +
          '<div class="total"><dt>4대보험 합계</dt><dd>' + comma(r.ins) + '원</dd></div>' +
        '</dl>' +
        '<p class="res-foot">' + (r.mealMode === 'none' && r.other <= 0 ? '월급여 ' + comma(r.taxable) + '원 기준' : '비과세를 뺀 과세 대상 월급여 ' + comma(r.taxable) + '원 기준') + ' · 산재보험은 사업주 부담이라 빠져요</p>' +
      '</div>' +
      '<div class="res-card pick">' +
        '<div class="res-top"><span class="res-when">예상 실수령액(월)</span><span class="pill purple">참고치</span></div>' +
        '<dl class="res-rows">' +
          '<div><dt>세전 월급여</dt><dd>' + comma(r.taxableGross) + '원</dd></div>' +
          '<div><dt>4대보험</dt><dd>' + (r.ins > 0 ? '-' + comma(r.ins) + '원' : '0원') + '</dd></div>' +
          '<div><dt>소득세·지방소득세(' + r.ratio + '%)</dt><dd>' + (r.tax > 0 ? '-' + comma(r.tax) + '원' : '0원') + '</dd></div>' +
          '<div class="total benefit"><dt>예상 실수령액</dt><dd>' + comma(r.net) + '원</dd></div>' +
        '</dl>' +
        '<p class="res-foot">공제대상가족 ' + r.family + '명' + (r.kids > 0 ? '(8~20세 자녀 ' + r.kids + '명)' : '') + ' · 2026년 개정 간이세액표 기준(2027년 표 공표 전) · 실제와 차이가 날 수 있어요</p>' +
      '</div>' +
      '<div class="res-card">' +
        '<div class="res-top"><span class="res-when">연간 예상 급여(12개월)</span><span class="pill">세전·세후</span></div>' +
        '<dl class="res-rows">' +
          '<div><dt>연간 세전 급여</dt><dd>' + comma(r.annualGross) + '원</dd></div>' +
          '<div><dt>연간 예상 실수령액</dt><dd>' + comma(r.annualNet) + '원</dd></div>' +
          '<div><dt>2026년 같은 조건(세전)</dt><dd>' + comma(r.annualGross26) + '원</dd></div>' +
          '<div class="benefit"><dt>2026년 대비 증가액</dt><dd>월 +' + comma(r.diff26) + '원<small>연 +' + comma(r.annualDiff26) + '원</small></dd></div>' +
        '</dl>' +
        '<p class="res-foot">주휴수당·비과세 식대를 매월 같게 받는다고 보고 12개월로 환산한 예상액이에요</p>' +
      '</div>';

    var badge = r.hours < 15 ? '주휴수당 없음' : (!r.holidayEligible ? '주휴 미충족' : '월 실수령 ' + comma(r.net) + '원');
    mwVerdict.innerHTML = '<span class="verdict-badge' + (r.hours >= 15 && r.holidayEligible ? ' blue' : '') + '">' + badge + '</span><span>' + minWageVerdict(r) + '</span>';

    var tip = minWageTip(r);
    mwTip.hidden = !tip;
    mwTip.textContent = tip;
  }

  if (mwHours && mwHoursNum && mwResult && mwVerdict && mwTip) {
    mwHours.addEventListener('input', function () { renderMinWage('range'); });
    mwHoursNum.addEventListener('input', function () { if (mwHoursNum.value === '') return; renderMinWage('num'); });
    mwHoursNum.addEventListener('blur', function () { if (mwHoursNum.value === '') mwHoursNum.value = mwHours.value; renderMinWage('num'); });
    mwMeals.forEach(function (m) { m.addEventListener('change', function () { renderMinWage('meal'); }); });
    mwRatios.forEach(function (m) { m.addEventListener('change', function () { renderMinWage('ratio'); }); });
    mwDaysHoliday.forEach(function (m) { m.addEventListener('change', function () { renderMinWage('holiday'); }); });
    [mwRateNum, mwDaysNum, mwOther, mwFamily, mwKids].forEach(function (el) {
      if (!el) return;
      el.addEventListener('input', function () { renderMinWage('field'); });
      el.addEventListener('blur', function () { renderMinWage('field'); });
    });
    [mwPen, mwHealth, mwEmp].forEach(function (el) {
      if (!el) return;
      el.addEventListener('change', function () { mwInsTouched = true; renderMinWage('ins'); });
    });
    if (mwAutoBtn) {
      mwAutoBtn.addEventListener('click', function () { mwInsTouched = false; renderMinWage('auto'); });
    }
    $all('.mw-preset').forEach(function (btn) {
      btn.addEventListener('click', function () {
        mwHoursNum.value = btn.getAttribute('data-hours');
        renderMinWage('preset');
      });
    });
    renderMinWage('init');
  }

  var mwActionsBound = false;
  function initMwActions() {
    if (mwActionsBound || !mwCopy || !mwReset || !window.KPUI) return;
    mwActionsBound = true;
    window.KPUI.bindActions({
      copyBtn: mwCopy, resetBtn: mwReset, statusEl: mwStatus,
      getCopyText: function () { return mwLast ? mwResultText(mwLast) : ''; },
      onReset: function () {
        if (mwRateNum) mwRateNum.value = MW.hourly;
        if (mwHoursNum) mwHoursNum.value = 20;
        if (mwDaysNum) mwDaysNum.value = 5;
        if (mwFamily) mwFamily.value = 1;
        if (mwKids) mwKids.value = 0;
        if (mwOther) mwOther.value = 0;
        mwMeals.forEach(function (m) { m.checked = (m.value === 'none'); });
        mwRatios.forEach(function (m) { m.checked = (m.value === '100'); });
        mwDaysHoliday.forEach(function (m) { m.checked = (m.value === 'met'); });
        mwInsTouched = false;
        renderMinWage('reset');
      }
    });
  }
  initMwActions();
  if (document.readyState !== 'complete') document.addEventListener('DOMContentLoaded', initMwActions);

  /* ---------- 계산기 7: 2027년 기초연금 예상 수령액 / 2026년 수급 여부 (v16) ----------
     - 모드 탭: '2027년 예상액 보기'(v15 계산식 그대로) / '2026년 수급 여부 계산하기'(2026년 확정 기준 소득인정액)
     - 2026년 모드는 2026년 선정기준액·기준연금액(확정)으로만 판정한다. 2027년 선정기준액·구간 경계는 고시 전이라
       임의의 소득 기준으로 2027년 수급 여부를 판정하지 않는다. */
  var bpTabs = $all('.calc-mode-tab[data-bp-mode]');
  var bpPanel2027 = $('bp-panel-2027');
  var bpPanel2026 = $('bp-panel-2026');
  var bpMode = '2027';
  var bpHouses = $all('input[name="bp-house"]');
  var bpTiers = $all('input[name="bp-tier"]');
  var bpResult = $('bp-result');
  var bpHouseNoteEl = $('bp-house-note');
  var bpCopyBtn = $('bp-copy'), bpShareBtn = $('bp-share'), bpResetBtn = $('bp-reset'), bpStatus = $('bp-action-status');
  var bp26House = $all('input[name="bp26-house"]');
  var bp26Area = $all('input[name="bp26-area"]');
  var bp26Work = $('bp26-work'), bp26Pub = $('bp26-public'), bp26A = $('bp26-a');
  var bp26General = $('bp26-general'), bp26Finance = $('bp26-finance'), bp26Debt = $('bp26-debt'), bp26Other = $('bp26-other');
  var BP26_DEFAULTS = { work: '0', pub: '0', a: '', general: '20000', finance: '3000', debt: '0', other: '0' };

  function currentBpHouse() {
    for (var i = 0; i < bpHouses.length; i++) if (bpHouses[i].checked) return bpHouses[i].value;
    return 'single';
  }
  function currentBpTier() {
    for (var i = 0; i < bpTiers.length; i++) if (bpTiers[i].checked) return bpTiers[i].value;
    return 't1';
  }
  function bp26Num(el) {
    if (!el) return 0;
    var v = Number(String(el.value).replace(/,/g, ''));
    return isFinite(v) && v > 0 ? v : 0;
  }
  function currentBp26Input() {
    return {
      house: checkedValue(bp26House, 'single'),
      area: checkedValue(bp26Area, 'metro'),
      work: bp26Num(bp26Work), publicPension: bp26Num(bp26Pub), aAmount: bp26Num(bp26A),
      general: bp26Num(bp26General), finance: bp26Num(bp26Finance), debt: bp26Num(bp26Debt), other: bp26Num(bp26Other)
    };
  }
  function bpWonText(won) {
    won = Math.max(0, Math.round(Number(won) || 0));
    if (won >= 100000000) {
      var eok = Math.floor(won / 100000000);
      var man = Math.floor((won % 100000000) / 10000);
      return comma(eok) + '억' + (man > 0 ? ' ' + comma(man) + '만' : '') + ' 원';
    }
    if (won >= 10000) {
      var manPart = Math.floor(won / 10000);
      var rest = won % 10000;
      return comma(manPart) + '만' + (rest > 0 ? ' ' + comma(rest) : '') + ' 원';
    }
    return comma(won) + '원';
  }
  function bpRangeText(minV, maxV, suffix) { return comma(minV) + '~<wbr>' + comma(maxV) + (suffix || '원'); }
  function bpReceiptRow(label, amount, small, opts) {
    opts = opts || {};
    var cls = 'calc-receipt-row' + (opts.sub ? ' is-sub' : '') + (opts.strong ? ' is-strong' : '') + (opts.up ? ' is-up' : '');
    return '<div class="' + cls + '"><dt>' + label + '</dt><dd>' + amount + (small ? '<small>' + small + '</small>' : '') + '</dd></div>';
  }

  function bpVerified() { return (KKP_DATA.lastVerified || '').replace(/-/g, '.'); }
  function bpBadge(kind, text) { return '<span class="calc-badge ' + kind + '">' + text + '</span>'; }
  function bpDetailRow(dt, dd, small, total) {
    return '<div' + (total ? ' class="total"' : '') + '><dt>' + dt + '</dt><dd>' + dd +
      (small ? '<small>' + small + '</small>' : '') + '</dd></div>';
  }
  function bpHouseNoteHtml(hk) {
    var c = BP.criteria2026;
    if (hk === 'couple1') {
      return '<strong>부부가구 · 1인 수급이에요.</strong> 부부 중 한 명만 받는 경우로(예: 배우자가 아직 만 65세가 되지 않은 경우), 부부 중 한 명만 신청해도 부부가구로 봐요. 소득인정액은 부부 소득·재산을 합산하고, 선정기준액은 부부가구 기준(' + formatWon(c.couple / 10000) + ', 단독가구의 160%)으로 판정해요. 두 사람이 함께 받는 것이 아니므로 20% 부부감액 없이 기준연금액을 그대로 받아요.';
    }
    if (hk === 'couple2') {
      return '<strong>부부가구 · 2인 수급이에요.</strong> 소득인정액은 부부 합산, 선정기준액은 부부가구 기준(' + formatWon(c.couple / 10000) + ')이에요. 두 사람 모두 수급자라 1~3월은 각 20% 감액되고, 4월부터는 하위 45% 이하 구간만 각 10%로 감액률이 낮아져요(개정안).';
    }
    return '<strong>단독가구예요.</strong> 본인 소득·재산만으로 선정기준액(' + formatWon(c.single / 10000) + ')과 비교하고, 기준연금액 100%를 받아요. 2027년 선정기준액은 아직 고시 전이에요.';
  }

  function bpHeroHtml(r) {
    var unknown = r.unknown;
    var badge;
    if (unknown) badge = bpBadge('is-warn', '구간 확인 필요');
    else if (r.tier === 't1') badge = bpBadge('is-est', '정부안·개정안 기준 예상');
    else if (r.tier === 't2') badge = bpBadge('is-est', '예산안 기준 예상');
    else badge = bpBadge('is-plain', '동결 · 개정안 문구(통과 전)');

    var amountHtml;
    if (unknown) {
      amountHtml = '<p class="calc-hero-amount calc-hero-range"><span class="calc-hero-num">' + comma(r.aprMinTotal) + '</span><span class="calc-hero-tilde" aria-hidden="true">~</span><span class="calc-hero-num">' + comma(r.aprMaxTotal) + '</span><span class="calc-hero-unit">원</span></p>';
    } else {
      amountHtml = '<p class="calc-hero-amount"><span class="calc-hero-num">' + comma(r.aprTotal) + '</span><span class="calc-hero-unit">원</span></p>';
    }
    var houseBase = r.house === 'couple2' ? '부부 모두 수급 · 합계 기준' : (r.house === 'couple1' ? '부부 중 1인 수급 · 부부감액 없음' : '단독가구');
    var meta;
    if (unknown) {
      meta = houseBase + ' · ' + (r.twoRecipients ? '1인당 ' + comma(r.tiers.t3.aprEach) + '~' + comma(r.tiers.t1.aprEach) + '원' : '소득 구간에 따라 달라져요');
    } else {
      var cutNote = r.twoRecipients ? (r.tier === 't3' ? '각 20% 감액 · 1인당 ' + comma(r.aprEach) + '원' : '각 10% 감액 · 1인당 ' + comma(r.aprEach) + '원') : '감액 전 최대';
      meta = houseBase + ' · ' + BP.tiers[r.tier].label + ' · ' + cutNote;
    }
    var janLine = '2027년 1~3월은 ' + (r.twoRecipients ? '부부 합계 <strong>월 ' + comma(r.janTotal) + '원</strong> (1인당 ' + comma(r.janEach) + '원, 각 20% 감액)' : '<strong>월 ' + comma(r.janTotal) + '원</strong>') + ' <span class="calc-tag-fixed">확정 · 예산 반영</span>';
    var upHtml;
    if (unknown) upHtml = '<div class="calc-hero-up"><span class="calc-hero-up-label">4월부터 월 증가액</span><strong>0 ~ +' + comma(r.monthlyUpMax) + '원</strong></div>';
    else if (r.monthlyUp > 0) upHtml = '<div class="calc-hero-up"><span class="calc-hero-up-label">4월부터 월 증가액</span><strong>+' + comma(r.monthlyUp) + '원</strong></div>';
    else upHtml = '<div class="calc-hero-up"><span class="calc-hero-up-label">4월부터 월 증가액</span><strong>0원 · 변동 없음</strong></div>';

    return '<section class="calc-hero' + (!unknown && r.monthlyUp === 0 ? ' is-flat' : '') + '" aria-label="핵심 계산 결과">' +
      '<div class="calc-hero-head"><p class="calc-hero-label">2027년 4월 이후 월 예상 수령액</p>' + badge + '</div>' +
      amountHtml + '<p class="calc-hero-meta">' + meta + '</p>' +
      '<p class="calc-hero-jan">' + janLine + '</p>' + upHtml + '</section>';
  }

  function bpReceiptHtml(r) {
    var rows = [];
    var janSmall;
    if (r.twoRecipients) janSmall = '1인당 ' + comma(r.janEach) + '원 · 각 20% 감액';
    else if (r.house === 'couple1') janSmall = '부부 중 1인 수급 · 20% 부부감액 없음';
    else janSmall = '구간과 상관없이 같은 금액';
    rows.push(bpReceiptRow('2027년 1~3월', comma(r.janTotal) + '원', janSmall));
    if (r.unknown) {
      rows.push(bpReceiptRow('2027년 연간 예상', bpRangeText(r.annualMin, r.annualMax), '1~3월 + 4~12월 합계 (구간에 따라)', { strong: true }));
      rows.push(bpReceiptRow('└ 1~3월 (3개월)', comma(r.jan3) + '원', comma(r.janTotal) + '원 × 3개월', { sub: true }));
      rows.push(bpReceiptRow('└ 4~12월 (9개월)', bpRangeText(r.apr9Min, r.apr9Max), bpRangeText(r.aprMinTotal, r.aprMaxTotal) + ' × 9개월', { sub: true }));
      rows.push(bpReceiptRow('2026년 대비', '0 ~ +<wbr>' + comma(r.annualUpMax) + '원', '2026년 ' + comma(r.annual2026) + '원', { up: r.annualUpMax > 0 }));
    } else {
      rows.push(bpReceiptRow('2027년 연간 예상', comma(r.annual) + '원', '1~3월 + 4~12월 합계', { strong: true }));
      rows.push(bpReceiptRow('└ 1~3월 (3개월)', comma(r.jan3) + '원', comma(r.janTotal) + '원 × 3개월', { sub: true }));
      rows.push(bpReceiptRow('└ 4~12월 (9개월)', comma(r.apr9) + '원', comma(r.aprTotal) + '원 × 9개월 (개정안 통과 시)', { sub: true }));
      rows.push(bpReceiptRow('2026년 대비', r.annualUp > 0 ? '+' + comma(r.annualUp) + '원' : '0원 · 변동 없음', '2026년 ' + comma(r.annual2026) + '원', { up: r.annualUp > 0 }));
    }
    return '<dl class="calc-receipt" aria-label="2027년 예상 수령액 내역">' + rows.join('') + '</dl>';
  }

  function bpRetroHtml(r) {
    var noneTier = !r.unknown && r.tier === 't3';
    var badge = bpBadge('is-plain', noneTier ? '대상 아님' : ('하위 45% 이하' + (r.unknown ? '이면' : '')));
    if (r.unknown) {
      return '<section class="calc-retro" aria-label="1~3월 소급 지급액"><div class="calc-retro-main">' +
        '<p class="calc-retro-label">1~3월 물가 인상분 소급 ' + badge + '</p>' +
        '<p class="calc-retro-amount">최대 ' + comma(r.retroMax) + '원' + (r.twoRecipients ? ' <small>감액 전 단순 합산</small>' : '') + '</p></div>' +
        '<p class="calc-retro-foot">' + (r.twoRecipients ? '1인당 27,270원(월 9,090원×3개월)의 2인 단순 합산이에요. 소급분 부부 감액 적용 여부는 아직 미공표예요.' : '1인당 27,270원(월 9,090원×3개월)이에요. 45~70% 구간은 소급 대상이 아니에요.') + ' 지급 시기·방법 미공표 · 예산 1,010억 원 반영 · 별도 지급</p></section>';
    }
    if (r.retroTotal > 0) {
      return '<section class="calc-retro" aria-label="1~3월 소급 지급액"><div class="calc-retro-main">' +
        '<p class="calc-retro-label">1~3월 물가 인상분 소급 ' + badge + '</p>' +
        '<p class="calc-retro-amount">' + comma(r.retroTotal) + '원' + (r.twoRecipients ? ' <small>1인당 27,270원 · 감액 전 단순 합산</small>' : ' <small>월 9,090원 × 3개월</small>') + '</p></div>' +
        '<p class="calc-retro-foot">' + (r.twoRecipients ? '소급분에 부부 감액이 적용되는지는 아직 공표되지 않았어요. ' : '') + '지급 시기·방법 미공표 · 예산 1,010억 원 반영 · 일반 수령액과 별도 지급</p></section>';
    }
    return '<section class="calc-retro is-none" aria-label="1~3월 소급 지급액"><div class="calc-retro-main">' +
      '<p class="calc-retro-label">1~3월 물가 인상분 소급 ' + badge + '</p><p class="calc-retro-amount">해당 없음</p></div>' +
      '<p class="calc-retro-foot">45~70% 구간은 물가 인상분 소급 대상이 아니에요. 소급은 하위 45% 이하 1인당 27,270원이에요.</p></section>';
  }

  function bpCompareHtml(r) {
    var maxV = r.tiers.t1.aprTotal;
    var keys = ['t1', 't2', 't3'];
    var bars = keys.map(function (k) {
      var x = r.tiers[k];
      var pct = Math.max(8, Math.round(x.aprTotal / maxV * 1000) / 10);
      var badge = k === 't1' ? bpBadge('is-est', '정부안 기준 예상') : (k === 't2' ? bpBadge('is-est', '예산안 기준 예상') : bpBadge('is-plain', '동결(개정안 문구)'));
      var delta = x.monthlyUp > 0 ? '<span class="calc-bar-delta">월 +' + comma(x.monthlyUp) + '원</span>' : '<span class="calc-bar-delta is-zero">월 0원 (변동 없음)</span>';
      var perPerson = r.twoRecipients ? ' <small style="font-size:14px;font-weight:700;color:#3B4B66">1인당 ' + comma(x.aprEach) + '원</small>' : '';
      var annual = '<p class="calc-bar-annual">연간 <strong>' + comma(x.annual) + '원</strong> · 2026년 대비 ' + (x.annualUp > 0 ? '+' + comma(x.annualUp) + '원' : '0원') + '</p>';
      return '<li class="calc-bar-item ' + k + '">' +
        '<div class="calc-bar-top"><span class="calc-bar-label">' + BP.tiers[k].label + '</span><span class="calc-bar-value">' + comma(x.aprTotal) + '원' + perPerson + '</span></div>' +
        '<div class="calc-bar-track" aria-hidden="true"><span class="calc-bar-fill" style="width:' + pct + '%"></span></div>' +
        '<div class="calc-bar-sub">' + badge + delta + '</div>' + annual + '</li>';
    }).join('');
    var wd = formatWon(BP.criteria2026.workerDeduction / 10000);
    var income = '<div class="calc-income"><h3>소득인정액, 어렵지 않아요</h3>' +
      '<div class="calc-income-formula"><span>월 소득평가액</span><b>+</b><span>재산의 월 소득환산액</span></div>' +
      '<p>소득인정액은 <strong>매달 들어오는 소득</strong>과 <strong>집·토지·예금 같은 재산을 매달 소득으로 바꾼 금액</strong>을 더한 값이에요. 통장 잔액이나 월급 전액을 그대로 더한 게 아니에요.</p>' +
      '<p>근로소득은 일정 금액(2026년 월 ' + wd + ')을 빼고 일부만 반영하며, 재산도 기본 공제와 부채를 뺀 뒤 일정 비율로 월 소득으로 환산해요. 그래서 소득이 적어도 재산이 많으면 소득인정액이 높아질 수 있어요.</p>' +
      '<p>2027년 선정기준액과 30%·45% 구간 경계 금액은 아직 고시 전이에요(법정 기한 2026년 12월 31일). 2026년 선정기준액은 단독가구 ' + formatWon(BP.criteria2026.single / 10000) + ', 부부가구 ' + formatWon(BP.criteria2026.couple / 10000) + '이었어요.</p>' +
      '<p>공식 구간 경계가 발표되기 전에는 임의의 소득 기준으로 구간을 판정하지 않아요. <a class="calc-inline-link" href="' + BP.sources.mockCalc + '" target="_blank" rel="noopener noreferrer">복지로 기초연금 모의계산에서 내 소득인정액 확인하기 ↗</a></p>' +
      '<p>2027년 선정기준액이 고시되면 이 계산기도 함께 업데이트할 예정이에요.</p></div>';
    return '<section class="calc-compare" aria-label="소득 구간별 비교"><h2>잘 몰라도 비교할 수 있어요 — 구간별 4월 이후 월 예상액</h2>' +
      '<p class="calc-compare-lead">2027년 4월 이후 월 예상 수령액을 세 구간으로 비교했어요. 2027년 구간 경계는 아직 고시 전이라 내 구간은 복지로 모의계산으로 확인해 주세요.</p>' +
      '<ol class="calc-bars">' + bars + '</ol>' + income + '</section>';
  }

  function bpDetailsHtml(r) {
    var rows = [];
    if (r.unknown) {
      rows.push(bpDetailRow('2027년 1~3월 (3개월)', comma(r.janTotal) + '원 × 3개월 = ' + comma(r.jan3) + '원', r.twoRecipients ? '부부 합계(1인당 ' + comma(r.janEach) + '원, 각 20% 감액)' : '구간과 상관없이 같은 금액'));
      rows.push(bpDetailRow('2027년 4~12월 (9개월)', comma(r.aprMinTotal) + '~' + comma(r.aprMaxTotal) + '원 × 9개월 = ' + comma(r.apr9Min) + '~' + comma(r.apr9Max) + '원', '구간에 따라 달라져요'));
      rows.push(bpDetailRow('2027년 연간 합계', comma(r.annualMin) + '~' + comma(r.annualMax) + '원', '', true));
      rows.push(bpDetailRow('2026년 연간', comma(r.annual2026) + '원', r.twoRecipients ? '부부 합계 559,520원 × 12개월' : '349,700원 × 12개월'));
      rows.push(bpDetailRow('전년도 대비 증가액', '0~+' + comma(r.annualUpMax) + '원', ''));
      rows.push(bpDetailRow('1~3월 소급(물가 인상분)', r.twoRecipients ? '1인당 27,270원 × 2명 = 최대 ' + comma(r.retroMax) + '원(감액 전 단순 합산)' : '9,090원 × 3개월 = 27,270원(하위 45% 이하)', '별도 지급 · 지급 시기 미공표'));
    } else {
      if (r.twoRecipients) {
        rows.push(bpDetailRow('2027년 1~3월 (3개월)', '1인당 ' + comma(r.janEach) + '원(각 20% 감액) × 2명 = 월 ' + comma(r.janTotal) + '원 → ' + comma(r.jan3) + '원', ''));
        rows.push(bpDetailRow('2027년 4~12월 (9개월)', '1인당 ' + comma(r.aprEach) + '원(각 ' + (r.tier === 't3' ? '20%' : '10%') + ' 감액) × 2명 = 월 ' + comma(r.aprTotal) + '원 → ' + comma(r.apr9) + '원', '개정안 통과 시'));
      } else {
        rows.push(bpDetailRow('2027년 1~3월 (3개월)', comma(r.janTotal) + '원 × 3개월 = ' + comma(r.jan3) + '원', r.house === 'couple1' ? '부부 중 1인 수급 · 20% 부부감액 없음' : ''));
        rows.push(bpDetailRow('2027년 4~12월 (9개월)', comma(r.aprTotal) + '원 × 9개월 = ' + comma(r.apr9) + '원', '개정안 통과 시'));
      }
      rows.push(bpDetailRow('2027년 연간 합계', comma(r.annual) + '원', '', true));
      rows.push(bpDetailRow('2026년 연간', comma(r.annual2026) + '원', r.twoRecipients ? '부부 합계 559,520원 × 12개월' : '349,700원 × 12개월'));
      rows.push(bpDetailRow('전년도 대비 증가액', r.annualUp > 0 ? '+' + comma(r.annualUp) + '원' : '0원', ''));
      rows.push(bpDetailRow('1~3월 소급(물가 인상분)', r.retroTotal > 0 ? (r.twoRecipients ? '1인당 27,270원 × 2명 = ' + comma(r.retroTotal) + '원(감액 전 단순 합산)' : '9,090원 × 3개월 = ' + comma(r.retroTotal) + '원') : '0원', r.retroTotal > 0 ? '별도 지급' : '45~70% 구간 제외'));
    }
    return '<details class="calc-details" id="bp-details"><summary>상세 계산 내역 보기</summary><div class="calc-details-body">' +
      '<dl class="calc-detail-rows">' + rows.join('').replace(/~/g, '~<wbr>') + '</dl>' +
      '<p class="calc-details-note">계산식: 1~3월 3개월 + 4~12월 9개월. 30~45% 구간 358,790원은 예산안 기준(물가 2.6% 가정) 예상액이고, 부부 10% 감액 후 금액은 10원 단위로 맞췄어요. 국민연금 연계 감액·소득역전방지 감액·직역연금 조정과 소급 지급액은 연간 합계에 넣지 않았어요.</p>' +
      '</div></details>';
  }

  function bpResultText(r, withUrl) {
    var lines = [];
    lines.push('[2027년 기초연금 예상 수령액]');
    lines.push('· 조건: ' + (r.house === 'couple2' ? '부부가구 · 2인 수급(부부 합계)' : (r.house === 'couple1' ? '부부가구 · 1인 수급' : '단독가구')) + ' · ' + (r.unknown ? '소득 구간 모름' : BP.tiers[r.tier].label));
    lines.push('· 2027년 1~3월: ' + (r.twoRecipients ? '부부 합계 ' : '') + '월 ' + comma(r.janTotal) + '원' + (r.twoRecipients ? ' (1인당 ' + comma(r.janEach) + '원, 각 20% 감액)' : '') + ' — 예산 반영');
    if (r.unknown) {
      lines.push('· 2027년 4월 이후 예상: ' + (r.twoRecipients ? '부부 합계 ' : '') + comma(r.aprMinTotal) + '~' + comma(r.aprMaxTotal) + '원 (구간에 따라, 개정안·예산안 기준 예상)');
      ['t1', 't2', 't3'].forEach(function (k) {
        var x = r.tiers[k];
        lines.push('  - ' + BP.tiers[k].label + ': ' + comma(x.aprTotal) + '원 (월 ' + (x.monthlyUp > 0 ? '+' + comma(x.monthlyUp) : '0') + '원)');
      });
      lines.push('· 2027년 연간 예상(1~12월): ' + comma(r.annualMin) + '~' + comma(r.annualMax) + '원 (2026년 ' + comma(r.annual2026) + '원 대비 0~+' + comma(r.annualUpMax) + '원)');
      lines.push('· 1~3월 물가 인상분 소급: ' + (r.twoRecipients ? '최대 ' + comma(r.retroMax) + '원(1인당 27,270원, 감액 전 단순 합산)' : comma(r.retroMax) + '원(하위 45% 이하)') + ' — 지급 시기 미공표');
    } else {
      lines.push('· 2027년 4월 이후: ' + (r.twoRecipients ? '부부 합계 ' : '') + '월 ' + comma(r.aprTotal) + '원' + (r.twoRecipients ? ' (1인당 ' + comma(r.aprEach) + '원, 각 ' + (r.tier === 't3' ? '20%' : '10%') + ' 감액)' : '') + ' — ' + BP.tiers[r.tier].status);
      lines.push('· 4월부터 월 증가액: ' + (r.monthlyUp > 0 ? '+' + comma(r.monthlyUp) + '원' : '0원(변동 없음)'));
      lines.push('· 2027년 연간 예상(1~12월): ' + comma(r.annual) + '원 (2026년 ' + comma(r.annual2026) + '원 대비 ' + (r.annualUp > 0 ? '+' + comma(r.annualUp) + '원' : '0원') + ')');
      lines.push('· 1~3월 물가 인상분 소급: ' + (r.retroTotal > 0 ? comma(r.retroTotal) + '원' + (r.twoRecipients ? ' (1인당 27,270원, 감액 전 단순 합산·부부 감액 적용 여부 미공표)' : ' (하위 45% 이하, 별도 지급·지급 시기 미공표)') : '해당 없음(45~70% 구간 제외)'));
    }
    lines.push('※ 2027년 4월 이후 금액은 기초연금법 개정안(의안 2224166) 통과 전 예상액이며 감액 전 최대 금액이라 실제 수령액과 다를 수 있어요. 실제 수급 여부는 복지로 모의계산·주민센터에서 확인하세요.');
    if (withUrl !== false) lines.push('출처: https://kkulpickon.com/tools/basic-pension-calc.html (' + bpVerified() + ' 확인)');
    return lines.join('\n');
  }

  /* --- 2026년 수급 여부 계산 결과 렌더 (2026년 확정 기준) --- */
  function bp26HeroHtml(r) {
    var badge = r.eligible
      ? bpBadge('is-fixed', '2026년 확정 기준 · 수급 가능')
      : bpBadge('is-warn', '선정기준액 초과 · 대상 아님');
    var meta, upLabel, upValue, amount;
    if (r.eligible) {
      amount = '<p class="calc-hero-amount"><span class="calc-hero-num">' + comma(r.monthlyTotal) + '</span><span class="calc-hero-unit">원</span></p>';
      if (r.house === 'couple2') meta = '부부 모두 수급 · 합계 기준 · 1인당 ' + comma(r.perPerson) + '원(각 20% 감액)';
      else if (r.house === 'couple1') meta = '부부 중 1명만 수급 · 본인 1인 · 20% 부부감액 없음';
      else meta = '단독가구 · 기준연금액 100% · ' + BP26.areaLabel[r.area];
      upLabel = '선정기준액까지 여유';
      upValue = comma(r.gap) + '원';
    } else {
      amount = '<p class="calc-hero-amount"><span class="calc-hero-num">0</span><span class="calc-hero-unit">원</span></p>';
      meta = '소득인정액이 선정기준액(' + comma(r.criteria) + '원)보다 ' + comma(r.incomeRecognized - r.criteria) + '원 많아요.';
      upLabel = '선정기준액 초과';
      upValue = '+' + comma(r.incomeRecognized - r.criteria) + '원';
    }
    return '<section class="calc-hero' + (r.eligible ? '' : ' is-flat') + '" aria-label="핵심 계산 결과">' +
      '<div class="calc-hero-head"><p class="calc-hero-label">2026년 월 기준연금액(예상)</p>' + badge + '</div>' +
      amount + '<p class="calc-hero-meta">' + meta + '</p>' +
      '<div class="calc-hero-up"><span class="calc-hero-up-label">' + upLabel + '</span><strong>' + upValue + '</strong></div></section>';
  }

  function bp26RecipientsText(r) {
    if (!r.eligible) return '대상 아님 (0원)';
    return r.payouts.map(function (p) { return p.who + ' ' + comma(p.amount) + '원'; }).join(' · ');
  }

  function bp26ReceiptHtml(r) {
    var rows = [];
    var recSub;
    if (!r.eligible) recSub = '소득인정액이 선정기준액보다 ' + comma(r.incomeRecognized - r.criteria) + '원 많아요';
    else if (r.house === 'couple2') recSub = '합계 ' + comma(r.baseMonthlyTotal) + '원 · 각 20% 감액';
    else if (r.house === 'couple1') recSub = '배우자는 수급 대상 아님 · 20% 부부감액 없음';
    else recSub = '기준연금액 100%';
    rows.push(bpReceiptRow('소득인정액', comma(r.incomeRecognized) + '원', '소득평가액 + 재산의 소득환산액', { strong: true }));
    rows.push(bpReceiptRow('└ 소득평가액', comma(r.incomeEval) + '원',
      '근로 반영 ' + comma(r.earnedEval) + '원 + 공적연금·기타 ' + comma(r.pubWon + r.otherWon) + '원', { sub: true }));
    rows.push(bpReceiptRow('└ 재산의 소득환산액', comma(r.propertyEval) + '원',
      '차감 재산 ' + bpWonText(r.propertyBase) + ' × 4% ÷ 12', { sub: true }));
    rows.push(bpReceiptRow('선정기준액 (2026 확정)', comma(r.criteria) + '원', r.house === 'single' ? '단독가구' : '부부가구'));
    rows.push(bpReceiptRow('받는 사람별', bp26RecipientsText(r), recSub, { strong: r.eligible }));
    return '<dl class="calc-receipt" aria-label="2026년 소득인정액 계산 내역">' + rows.join('') + '</dl>';
  }

  function bp26NotesHtml(r) {
    var link = BP26.pensionLink;
    var items = [];
    items.push('이 결과는 <strong>2026년 확정 기준</strong>(선정기준액 단독 2,470,000원 · 부부 3,952,000원, 기준연금액 349,700원)으로 계산한 예상이에요. 2027년 선정기준액은 아직 고시 전이에요(법정 기한 2026년 12월 31일).');
    if (r.link.applicable) {
      if (r.link.estimate != null) {
        if (r.pubWon > link.threshold) {
          items.push('국민연금 연계감액 참고: 국민연금 급여액 기준으로 추정한 1인 기초연금액은 약 <strong>' + comma(r.link.estimate) + '원</strong>이에요. 국민연금 급여액(부양가족연금 제외)이 기준연금액의 150%(524,550원)를 넘으면 A급여액에 따라 연계감액돼요.');
        } else {
          items.push('A급여가 기준연금액의 150%(524,550원)를 넘어요. A급여액 기준 산식으로는 1인 기초연금액이 약 <strong>' + comma(r.link.estimate) + '원</strong>이에요. 국민연금 급여액을 함께 입력하면 더 정확해요.');
        }
      } else {
        items.push('국민연금 급여액이 기준연금액의 150%(524,550원)를 넘어요. <strong>A급여</strong>를 입력하면 연계감액 후 금액을 참고로 계산해 드려요.');
      }
    } else {
      items.push('국민연금 급여액(부양가족연금 제외)이 기준연금액의 150%(524,550원)를 넘으면 A급여액에 따라 연계감액될 수 있어요.');
    }
    if (r.incomeInversionRisk) {
      items.push('소득역전방지 감액 가능: 소득인정액과 기초연금액을 더하면 선정기준액을 <strong>' + comma(r.inversionExcess) + '원</strong> 넘어요. 넘는 범위에서 기초연금액이 줄 수 있어요(최저연금액 보장).');
    } else {
      items.push('소득역전방지 감액: 소득인정액과 기초연금액(부부감액 후)을 더한 금액이 선정기준액을 넘으면 초과 범위에서 감액될 수 있어요(최저연금액 보장).');
    }
    items.push('최종 수급 여부와 금액은 국민연금공단의 조사·결정으로 확정돼요. <a class="calc-inline-link" href="' + BP.sources.mockCalc + '" target="_blank" rel="noopener noreferrer">복지로 기초연금 모의계산으로 확인하기 ↗</a>');
    return '<div class="calc-caution"><h3>꼭 확인해 주세요</h3><ul><li>' + items.join('</li><li>') + '</li></ul></div>';
  }

  function bp26DetailsHtml(r) {
    var rows = [];
    rows.push(bpDetailRow('근로소득 (월, 세전)', comma(r.workWon) + '원', '116만 원 공제 후 ' + comma(r.earnedEval) + '원 반영(70%)'));
    rows.push(bpDetailRow('국민연금 등 공적연금 (월)', comma(r.pubWon) + '원', '100% 반영'));
    rows.push(bpDetailRow('기타 소득 (월)', comma(r.otherWon) + '원', '100% 반영'));
    rows.push(bpDetailRow('소득평가액', comma(r.incomeEval) + '원', '근로 ' + comma(r.earnedEval) + '원 + 공적연금·기타 ' + comma(r.pubWon + r.otherWon) + '원', true));
    rows.push(bpDetailRow('일반재산', bpWonText(r.generalWon), ''));
    rows.push(bpDetailRow('기본재산액 (' + BP26.areaLabel[r.area] + ')', bpWonText(r.baseProperty), '재산의 소득환산에서 차감'));
    rows.push(bpDetailRow('금융재산 공제 후', bpWonText(r.financeAfterDeduction), '금융재산 ' + bpWonText(r.financeWon) + ' − 2,000만 원'));
    rows.push(bpDetailRow('부채', bpWonText(r.debtWon), ''));
    rows.push(bpDetailRow('소득환산 대상 재산', bpWonText(r.propertyBase), '음수는 0 처리 · × 4% ÷ 12'));
    rows.push(bpDetailRow('재산의 소득환산액', comma(r.propertyEval) + '원', '', true));
    rows.push(bpDetailRow('소득인정액', comma(r.incomeRecognized) + '원', '소득평가액 + 재산의 소득환산액', true));
    rows.push(bpDetailRow('선정기준액 (2026 확정)', comma(r.criteria) + '원', r.house === 'single' ? '단독가구' : '부부가구'));
    rows.push(bpDetailRow('판정', r.eligible ? '수급 가능' : '선정기준액 초과(대상 아님)', r.eligible ? '소득인정액 ≤ 선정기준액' : '초과 ' + comma(r.incomeRecognized - r.criteria) + '원'));
    if (r.aAmount > 0) rows.push(bpDetailRow('국민연금 A급여', comma(r.aAmount) + '원', r.link.aFormula != null ? 'A급여액 적용 산식 기준 약 ' + comma(r.link.aFormula) + '원(1인)' : ''));
    return '<details class="calc-details" id="bp26-details"><summary>2026년 소득인정액 상세 계산 내역 보기</summary><div class="calc-details-body">' +
      '<dl class="calc-detail-rows">' + rows.join('') + '</dl>' +
      '<p class="calc-details-note">계산식: 소득인정액 = {0.7 × (근로소득 − 116만 원)} + 공적연금·기타소득 + [{(일반재산 − 기본재산액) + (금융재산 − 2,000만 원) − 부채} × 4% ÷ 12]. 음수는 0으로 처리하고 10원 미만은 버려요. 고급자동차·회원권의 월 100% 소득환산, 무료임차소득, 국민연금 연계감액과 소득역전방지 감액은 결과 금액에 넣지 않았어요.</p>' +
      '</div></details>';
  }

  function bp26ResultText(r, withUrl) {
    var lines = [];
    lines.push('[2026년 기초연금 수급 여부 — 2026년 확정 기준]');
    lines.push('· 조건: ' + (r.house === 'couple2' ? '부부 모두 수급' : (r.house === 'couple1' ? '부부 중 1명만 수급' : '단독가구')) + ' · ' + BP26.areaLabel[r.area] + ' (기본재산액 ' + bpWonText(r.baseProperty) + ')');
    lines.push('· 소득인정액: ' + comma(r.incomeRecognized) + '원 (소득평가액 ' + comma(r.incomeEval) + '원 + 재산의 소득환산액 ' + comma(r.propertyEval) + '원)');
    lines.push('· 선정기준액 (2026 확정): ' + comma(r.criteria) + '원');
    lines.push('· 판정: ' + (r.eligible ? '수급 가능' : '선정기준액 초과(대상 아님, ' + comma(r.incomeRecognized - r.criteria) + '원 초과)'));
    if (r.eligible) {
      if (r.house === 'couple2') lines.push('· 월 기준연금액(예상): 부부 합계 ' + comma(r.monthlyTotal) + '원 (본인 · 배우자 각 ' + comma(r.perPerson) + '원, 각 20% 감액)');
      else lines.push('· 월 기준연금액(예상): 본인 ' + comma(r.monthlyTotal) + '원' + (r.house === 'couple1' ? ' (배우자는 수급 대상 아님 · 20% 부부감액 없음)' : ''));
    }
    if (r.link.applicable) {
      lines.push('· 국민연금 연계감액 참고: ' + (r.link.estimate != null ? '1인 약 ' + comma(r.link.estimate) + '원' : 'A급여를 입력하면 계산 가능'));
    }
    if (r.incomeInversionRisk) lines.push('· 소득역전방지 감액 가능: 소득인정액 + 기초연금액이 선정기준액을 ' + comma(r.inversionExcess) + '원 초과');
    lines.push('※ 2026년 확정 기준으로 단순화한 참고용 계산이에요. 국민연금 연계감액·소득역전방지 감액·고급자동차 및 회원권의 소득환산은 별도 안내로만 알려 드려요. 최종 수급 여부는 국민연금공단 조사·결정으로 확정돼요.');
    if (withUrl !== false) lines.push('출처: https://kkulpickon.com/tools/basic-pension-calc.html (' + bpVerified() + ' 확인)');
    return lines.join('\n');
  }

  function currentBpCopyText(withUrl) {
    if (bpMode === '2026') return bp26ResultText(calcBasicPension2026(currentBp26Input()), withUrl);
    return bpResultText(calcBasicPension(currentBpHouse(), currentBpTier()), withUrl);
  }

  function renderBasicPension() {
    if (!bpResult) return null;
    if (bpMode === '2026') {
      var r26 = calcBasicPension2026(currentBp26Input());
      bpResult.innerHTML = bp26HeroHtml(r26) + bp26ReceiptHtml(r26) + bp26NotesHtml(r26) + bp26DetailsHtml(r26);
      bp26House.concat(bp26Area).forEach(function (el) {
        var lab = el.closest ? el.closest('label') : null;
        if (lab) lab.classList.toggle('is-checked', el.checked);
      });
      return r26;
    }
    var r = calcBasicPension(currentBpHouse(), currentBpTier());
    if (bpHouseNoteEl) bpHouseNoteEl.innerHTML = bpHouseNoteHtml(r.house);
    bpResult.innerHTML = bpHeroHtml(r) + bpReceiptHtml(r) + bpRetroHtml(r) + (r.unknown ? bpCompareHtml(r) : '') + bpDetailsHtml(r);
    bpHouses.concat(bpTiers).forEach(function (el) {
      var lab = el.closest ? el.closest('.calc-option') : null;
      if (lab) lab.classList.toggle('is-checked', el.checked);
    });
    return r;
  }

  function setBpMode(mode) {
    bpMode = mode === '2026' ? '2026' : '2027';
    if (bpPanel2027) bpPanel2027.hidden = bpMode !== '2027';
    if (bpPanel2026) bpPanel2026.hidden = bpMode !== '2026';
    renderBasicPension();
  }

  if (bpResult) {
    bpHouses.forEach(function (el) { el.addEventListener('change', renderBasicPension); });
    bpTiers.forEach(function (el) { el.addEventListener('change', renderBasicPension); });
    bp26House.concat(bp26Area).forEach(function (el) { el.addEventListener('change', renderBasicPension); });
    [bp26Work, bp26Pub, bp26A, bp26General, bp26Finance, bp26Debt, bp26Other].forEach(function (el) {
      if (!el) return;
      el.addEventListener('input', renderBasicPension);
      el.addEventListener('change', renderBasicPension);
    });
    renderBasicPension();
  }

  var bpActionsBound = false;
  function initBpActions() {
    if (bpActionsBound || !bpCopyBtn || !window.KPUI) return;
    bpActionsBound = true;
    window.KPUI.bindActions({
      copyBtn: bpCopyBtn, shareBtn: bpShareBtn, resetBtn: bpResetBtn, statusEl: bpStatus,
      getCopyText: function () { return currentBpCopyText(); },
      getShareData: function () {
        return {
          title: bpMode === '2026' ? '2026년 기초연금 수급 여부 (2026년 확정 기준)' : '2027년 기초연금 예상 수령액',
          text: currentBpCopyText(false),
          url: 'https://kkulpickon.com/tools/basic-pension-calc.html'
        };
      },
      onReset: function () {
        bpHouses.forEach(function (el) { el.checked = (el.value === 'single'); });
        bpTiers.forEach(function (el) { el.checked = (el.value === 't1'); });
        bp26House.forEach(function (el) { el.checked = (el.value === 'single'); });
        bp26Area.forEach(function (el) { el.checked = (el.value === 'metro'); });
        if (bp26Work) bp26Work.value = BP26_DEFAULTS.work;
        if (bp26Pub) bp26Pub.value = BP26_DEFAULTS.pub;
        if (bp26A) bp26A.value = BP26_DEFAULTS.a;
        if (bp26General) bp26General.value = BP26_DEFAULTS.general;
        if (bp26Finance) bp26Finance.value = BP26_DEFAULTS.finance;
        if (bp26Debt) bp26Debt.value = BP26_DEFAULTS.debt;
        if (bp26Other) bp26Other.value = BP26_DEFAULTS.other;
        renderBasicPension();
      }
    });
    if (bpTabs.length && typeof window.KPUI.bindTabs === 'function') {
      window.KPUI.bindTabs({
        tabs: bpTabs, attr: 'data-bp-mode',
        onChange: function (mode) { setBpMode(mode); }
      });
    }
  }
  initBpActions();
  if (document.readyState !== 'complete') document.addEventListener('DOMContentLoaded', initBpActions);

  /* ---------- 아동수당 자동지급 확인 (아동수당 게시글 인라인) ---------- */
  var caBirth = $('ca-birth'), caBtn = $('ca-check-btn'), caResult = $('ca-result');
  function caPad(n) { return ('0' + n).slice(-2); }
  function caFmt(d) { return d.getUTCFullYear() + '.' + caPad(d.getUTCMonth() + 1) + '.' + caPad(d.getUTCDate()); }
  function caFmtKo(d) { return caFmt(d) + '(' + ['일', '월', '화', '수', '목', '금', '토'][d.getUTCDay()] + ')'; }
  function renderChildCheck() {
    if (!caBirth || !caResult) return;
    var r = calcChildAllowanceCheck(caBirth.value);
    if (!r) {
      caResult.innerHTML = '<div class="ca-card is-past"><p>출생일을 선택하면 자동지급 대상인지, 직접 신청해야 하면 신청 마감일이 언제인지 알려 드려요.</p></div>';
      return;
    }
    var html = '';
    if (r.mode === 'auto') {
      html += '<div class="ca-card is-auto">' +
        '<div class="ca-card-top"><span class="ca-pill">2027.1.21. 시행 이후 출생</span><h3>별도 신청 없이 자동 지급 대상이에요</h3></div>' +
        '<div class="ca-dday"><span>출생일 <strong>' + caFmtKo(r.birth) + '</strong></span><span>아동수당·부모급여·첫만남이용권</span></div>' +
        '<p>2027년 1월 21일부터 태어난 아이는 <strong>출생한 달부터</strong> 아동수당·부모급여·첫만남이용권을 별도 신청 없이 받아요. 출생신고는 출생일부터 1개월 안에 해야 해요.</p>' +
        '<p>출생신고를 하면 지자체가 대상을 확인해 지급 계좌 확인을 안내해요. 지급 결정 전의 아동수당은 첫 지급 때(매월 25일 기준) 한꺼번에 들어와요.</p>' +
        (r.underReform ? '<p>2027년 1~6월 출생아는 2027년 7월 시행 예정인 아동기본수당·아이맞이지원금 개편(아동수당법 개정안 의안 2224172, 국회 본회의 계류)이 통과되면 기존 급여를 먼저 받고 7월 이후 차액을 정산받아요. 개편 금액은 아직 확정 전이에요.</p>' : '') +
        '</div>';
    } else {
      var isJan = r.janRange;
      html += '<div class="ca-card ' + (r.pastDeadline ? 'is-past' : 'is-action') + '">' +
        '<div class="ca-card-top"><span class="ca-pill">' + (isJan ? '2027.1.1.~1.20. 출생 · 직접 신청' : '시행 전 출생 · 직접 신청') + '</span>' +
        '<h3>' + (isJan ? '직접 신청해야 출생한 달부터 받아요' : '출생일 포함 60일 안에 신청해야 출생한 달부터 받아요') + '</h3></div>';
      if (r.futureBirth) {
        html += '<div class="ca-dday"><span>출생 예정일 <strong>' + caFmtKo(r.birth) + '</strong></span><span>신청 마감일 <strong>' + caFmtKo(r.deadline) + '</strong></span><span>오늘 기준 ' + r.daysUntilBirth + '일 남음</span></div>';
      } else if (r.pastDeadline) {
        html += '<div class="ca-dday"><span>신청 마감일(출생일 포함 60일째) <strong>' + caFmtKo(r.deadline) + '</strong></span><span>이미 ' + (-r.daysLeft) + '일 지남</span></div>';
      } else {
        html += '<div class="ca-dday"><span>신청 마감일 <strong>' + caFmtKo(r.deadline) + '</strong></span><span>' + (r.daysLeft === 0 ? '오늘이 마감일' : '마감까지 ' + r.daysLeft + '일') + '</span></div>';
      }
      html += '<p>' + (isJan ? '2027년 1월 1일~20일 출생아는 시행일(1월 21일) 전에 태어나 <strong>종전 규정</strong>이 적용돼요. 출생일을 1일째로 세어 60일째 되는 날까지 보호자가 직접 신청(복지로·정부24·행정복지센터)하면 아동수당과 부모급여를 <strong>출생한 달(2027년 1월)부터</strong> 받아요.' : '시행 전에 태어난 아이는 종전 규정대로 출생일 포함 60일 안에 직접 신청하면 출생한 달부터 받아요.') + '</p>';
      if (r.pastDeadline) {
        html += '<p>이미 60일이 지났어요. 이 경우 아동수당·부모급여는 <strong>신청한 달부터</strong> 지급돼요(출생한 달 몫은 소급 불가).</p>';
      } else {
        if (!r.futureBirth) html += '<p>60일이 지나서 신청하면 신청한 달부터만 지급돼요.</p>';
        html += '<p>' + (r.isWeekend ? '마감일이 ' + r.weekday + '요일이에요. 주말·공휴일에는 창구가 닫으니 그 전 평일에 미리 신청하는 게 안전해요.' : '마감일이 주말·공휴일이면 그 전 평일에 미리 신청하세요.') + '</p>';
      }
      html += '<p>첫만남이용권은 아동수당·부모급여와 달리 60일 소급 기준이 없어요. 시행 전 출생아는 직접 신청해야 하고, 출생일부터 2년 동안 쓸 수 있어요.</p></div>';
    }
    caResult.innerHTML = html;
  }
  if (caBirth && caResult && caBtn) {
    caBtn.addEventListener('click', renderChildCheck);
    caBirth.addEventListener('change', renderChildCheck);
    $all('.ca-preset').forEach(function (b) {
      b.addEventListener('click', function () { caBirth.value = b.getAttribute('data-birth'); renderChildCheck(); });
    });
    renderChildCheck();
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

/* ---------- v18: 우측 하단 ↑ TOP 버튼 (전 페이지 공통) ---------- */
(function () {
  function initTopBtn() {
    if (document.querySelector('.v18-top-btn')) return;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'v18-top-btn';
    btn.setAttribute('aria-label', '맨 위로 이동');
    btn.textContent = '\u2191';
    btn.addEventListener('click', function () {
      try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) { window.scrollTo(0, 0); }
    });
    document.body.appendChild(btn);
    function sync() { btn.classList.toggle('is-show', (window.scrollY || window.pageYOffset || 0) > 300); }
    window.addEventListener('scroll', sync, { passive: true });
    sync();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initTopBtn);
  else initTopBtn();
})();

/* V36: show exactly one table swipe hint, only when contents actually overflow. */
(function () {
  'use strict';
  function initTableSwipeHints() {
    var main = document.getElementById('main');
    if (!main) return;
    // Legacy static hints must not appear alongside the automatic hint.
    Array.prototype.forEach.call(main.querySelectorAll('.bs-table-hint, .v18-table-hint'), function (hint) { hint.remove(); });
    var entries = [];
    var nextId = 0;
    var pending = false;

    function refresh() {
      pending = false;
      entries.forEach(function (entry) {
        var wrap = entry.wrap;
        // A collapsed/hidden table must never display a hint.
        var overflow = wrap.clientWidth > 0 && wrap.scrollWidth > wrap.clientWidth;
        if (entry.hint.hidden !== !overflow) entry.hint.hidden = !overflow;
        var ids = (wrap.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean);
        var existing = ids.indexOf(entry.hint.id);
        if (overflow && existing === -1) {
          ids.push(entry.hint.id);
          wrap.setAttribute('aria-describedby', ids.join(' '));
        } else if (!overflow && existing !== -1) {
          ids.splice(existing, 1);
          if (ids.length) wrap.setAttribute('aria-describedby', ids.join(' '));
          else wrap.removeAttribute('aria-describedby');
        }
      });
    }

    function schedule() {
      if (pending) return;
      pending = true;
      window.requestAnimationFrame(refresh);
    }

    var observer = typeof window.ResizeObserver === 'function' ? new window.ResizeObserver(schedule) : null;
    function register(wrap) {
      if (entries.some(function (entry) { return entry.wrap === wrap; })) return;
      var table = wrap.querySelector('table');
      if (!table || !wrap.parentNode) return;
      var hint = document.createElement('div');
      hint.className = 'kkul-table-swipe-hint';
      do { hint.id = 'kkul-table-swipe-' + (++nextId); } while (document.getElementById(hint.id));
      hint.hidden = true;
      var icon = document.createElement('span');
      icon.className = 'kkul-table-swipe-icon';
      icon.setAttribute('aria-hidden', 'true');
      icon.textContent = '↔';
      hint.appendChild(icon);
      hint.appendChild(document.createTextNode('좌우로 밀기'));
      wrap.parentNode.insertBefore(hint, wrap);
      entries.push({wrap: wrap, hint: hint});
      // Width changes from viewport rotation, font loading or folded sections.
      if (observer) {
        observer.observe(wrap);
        observer.observe(table);
      }
    }

    Array.prototype.forEach.call(main.querySelectorAll('.table-wrap'), register);
    if (!entries.length) return;
    refresh();
    window.addEventListener('resize', schedule, {passive: true});
    window.addEventListener('pageshow', schedule);
    main.addEventListener('toggle', schedule, true);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(schedule);
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initTableSwipeHints);
  } else {
    initTableSwipeHints();
  }
})();

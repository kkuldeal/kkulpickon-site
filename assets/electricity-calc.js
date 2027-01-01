/* 꿀픽온 — 주택용 전기요금 모의계산 (2026년 4분기 / 2027년 1분기 단가).
   순수 계산 함수와 페이지 UI를 분리해 검증 가능하게 유지한다.
   요금표: 한전 주택용 저압/고압, 전기공급약관 별표1 및 법제처 2026.6 안내.
   고압 슈퍼유저 601.3원: 약관 별표1(C). 하계 저압 3단계 307.3원:
   한전 주택용 전기요금표, 누진제 안내, 법제처 및 2026년 하계 실제 요금 사례 교차 확인. */
(function (root) {
  'use strict';
  const tariffs = {
    low: { base: [910,1600,7300], rates: [120,214.6,307.3], superRate: 736.2, minimum: 1000 },
    high:{ base: [730,1260,6060], rates: [105,174,242.3], superRate: 601.3, minimum: 0 }
  };
  const CLIMATE=9, FUEL=5, VAT=0.10, FUND=0.027;
  const floor=n=>Math.floor(n+1e-8), to10=n=>floor(n/10)*10;
  const seasonNames={winter:'겨울(12~2월)',summer:'여름(7~8월)',normal:'봄·가을(3~6월, 9~11월)'};
  const roundUsage=n=>Math.round(n*1000)/1000;
  function calculate(usage,contract,season){
    if(!Number.isFinite(usage)||usage<0||!tariffs[contract]||!seasonNames[season]) throw new RangeError('Invalid electricity input');
    const u=roundUsage(usage), t=tariffs[contract], summer=season==='summer', superOn=season!=='normal';
    const a=summer?300:200,b=summer?450:400;
    const segments=[Math.min(u,a),Math.min(Math.max(0,u-a),b-a),Math.max(0,Math.min(u,superOn?1000:u)-b),superOn?Math.max(0,u-1000):0];
    const tier=u<=a?1:u<=b?2:3;
    const rates=[...t.rates,t.superRate];
    const energy=floor(segments.reduce((v,k,i)=>v+k*rates[i],0));
    const basic=t.base[tier-1], climate=floor(u*CLIMATE), fuel=floor(u*FUEL);
    const minimumAdjustment=Math.max(0,t.minimum-(basic+energy+climate+fuel));
    const subtotal=basic+energy+climate+fuel+minimumAdjustment;
    const vat=floor(subtotal*VAT+0.5), fund=to10(subtotal*FUND);
    const total=to10(subtotal+vat+fund);
    return {usage:u,contract,season,a,b,tier,segments,rates,basic,energy,climate,fuel,minimumAdjustment,subtotal,vat,fund,total,rounding:total-subtotal-vat-fund,superUsage:segments[3]};
  }
  function powerUsage(w,h,d){return w*h*d/1000;}
  function tierEstimates(usage){
    if(!Number.isFinite(usage)||usage<0)throw new RangeError("Invalid electricity usage");
    return tariffs.low.rates.map(rate=>Math.round(usage*(rate+CLIMATE+FUEL)*(1+VAT+FUND)/10)*10);
  }
  const api={calculate,powerUsage,tariffs,seasonNames,roundUsage,tierEstimates};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  if(!root.document)return;
  root.KPElectricity=api;

  const doc=root.document,$=id=>doc.getElementById(id);
  const money=n=>n.toLocaleString('ko-KR')+'원';
  const number=n=>n.toLocaleString('ko-KR',{maximumFractionDigits:3});
  const kwh=n=>number(n)+'kWh';
  function defaultSeason(){
    const m=Number(new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Seoul',month:'numeric'}).format(new Date()));
    return m===7||m===8?'summer':m===12||m<=2?'winter':'normal';
  }
  function values(input){
    const valid=input.value.trim()!==''&&input.validity.valid&&Number.isFinite(input.valueAsNumber);
    input.setAttribute('aria-invalid',valid?'false':'true');
    return valid?input.valueAsNumber:null;
  }
  const receiptRow=(label,value,strong=false)=>'<div class="calc-receipt-row'+(strong?' is-strong':'')+'"><dt>'+label+'</dt><dd>'+value+'</dd></div>';
  function billReceipt(after){
    return receiptRow('기본요금 ('+after.tier+'단계)',money(after.basic))
      +receiptRow('전력량요금',money(after.energy))
      +receiptRow('기후환경요금',money(after.climate))
      +receiptRow('연료비조정요금',money(after.fuel))
      +(after.minimumAdjustment?receiptRow('저압 최저요금 보정',money(after.minimumAdjustment)):'')
      +receiptRow('전기요금 소계',money(after.subtotal),true)
      +receiptRow('부가가치세 (10%)',money(after.vat))
      +receiptRow('전력산업기반기금 (2.7%)',money(after.fund))
      +(after.rounding?receiptRow('10원 미만 절사',money(after.rounding)):'')
      +receiptRow('예상 청구금액',money(after.total),true);
  }
  function hero(title,amount,meta){
    return '<div class="calc-hero v18-hero-soft"><p class="calc-hero-meta">'+title+'</p><p class="calc-hero-amount"><span class="calc-hero-num">'+number(amount)+'</span><span class="calc-hero-unit">원</span></p><p class="calc-hero-meta">'+meta+'</p></div>';
  }
  function readConditions(){
    return {baseline:values($('el-baseline')),contract:doc.querySelector('input[name="el-contract"]:checked').value,season:doc.querySelector('input[name="el-season"]:checked').value};
  }
  function renderTier(after){
    const {contract,season}=after;
    $('el-rate-caption').textContent=(contract==='low'?'주택용 저압':'주택용 고압')+' · '+seasonNames[season]+' · 구간별 사용량과 단가';
    const labels=['처음 '+after.a+'kWh','다음 '+(after.b-after.a)+'kWh',after.b+'kWh 초과'+(season==='normal'?'':'~1,000kWh'),'1,000kWh 초과'];
    const t=tariffs[contract];
    $('el-tier-body').innerHTML=labels.slice(0,season==='normal'?3:4).map((label,i)=>'<tr><th scope="row">'+label+'</th><td>'+number(after.rates[i])+'원</td><td>'+kwh(after.segments[i])+'</td><td>'+(i<3?money(t.base[i]):'별도 없음')+'</td></tr>').join('');
  }
  function invalidResult(){
    $('el-warning').hidden=false;
    $('el-out').innerHTML='<p class="v18-out-warn">값을 올바르게 입력하면 예상 요금이 표시됩니다.</p>';
    $('el-explain').textContent='입력을 확인해 주세요.';
    $('el-tier-body').innerHTML='';
    $('el-rate-caption').textContent='';
  }
  function bindInputs(refresh){
    doc.querySelector('a[href="#el-criteria"]').addEventListener('click',()=>{doc.querySelector('#el-criteria details').open=true;});
    doc.querySelector('input[name="el-season"][value="'+defaultSeason()+'"]').checked=true;
    $('el-input').addEventListener('input',e=>{if(e.target.matches('input[type="number"]'))refresh();});
    $('el-input').addEventListener('change',e=>{if(e.target.name==='el-season'||e.target.name==='el-contract')refresh();});
  }
  api.ui={$,money,number,kwh,values,receiptRow,billReceipt,hero,readConditions,renderTier,invalidResult,bindInputs};
  // Monthly-bill page only; the separate appliance page reuses the tariff engine.
  if(!$('el-comparison-body'))return;
  function renderComparison(contract,usage){
    $('el-comparison-caption').textContent=(contract==='low'?'주택용 저압':'주택용 고압')+' 기준 · 부가가치세·기금 포함';
    const rows=[];
    for(let u=100;u<=700;u+=50){
      const normal=calculate(u,contract,'normal').total,summer=calculate(u,contract,'summer').total;
      rows.push('<tr'+(u===usage?' class="el-current-row"':'')+'><th scope="row">'+number(u)+'</th><td>'+number(normal)+'</td><td>'+number(summer)+'</td><td>'+number(normal-summer)+'</td></tr>');
    }
    $('el-comparison-body').innerHTML=rows.join('');
  }
  function refresh(){
    const {baseline,contract,season}=readConditions();
    renderComparison(contract,baseline===null?null:roundUsage(baseline));
    if(baseline===null){invalidResult();return;}
    $('el-warning').hidden=true;
    const after=calculate(baseline,contract,season);
    $('el-out').innerHTML=hero('예상 월 전체 청구금액',after.total,'월 사용량 '+kwh(after.usage)+' · '+(contract==='low'?'저압':'고압'))+'<h3 class="el-section-title el-breakdown-title">요금 상세 내역</h3><dl class="calc-receipt v18-receipt el-bill-receipt">'+billReceipt(after)+'</dl>';
    const superText=after.superUsage>0?' 여름·겨울 1,000kWh 초과분 '+kwh(after.superUsage)+'에는 슈퍼유저 단가가 적용됩니다.':'';
    $('el-explain').textContent='월 전체 '+kwh(after.usage)+'에 '+(contract==='low'?'주택용 저압':'주택용 고압')+' 및 '+seasonNames[season]+'의 '+after.tier+'단계 기본요금과 구간별 전력량요금을 반영했습니다.'+superText;
    renderTier(after);
    if(root.KKULResultDetails)root.KKULResultDetails.fold($('el-out'));
  }
  bindInputs(refresh);
  refresh();
})(typeof window!=='undefined'?window:globalThis);

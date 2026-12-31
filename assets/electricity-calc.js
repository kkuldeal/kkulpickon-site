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
  const api={calculate,powerUsage,tariffs,seasonNames,roundUsage};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  if(!root.document)return;
  root.KPElectricity=api;

  const doc=root.document,$=id=>doc.getElementById(id);
  const devices=$('el-devices');
  if(!devices)return;
  const preset={
    heater:['온풍기',2000,4,30],blanket:['전기장판',100,8,30],
    ac:['에어컨',1000,6,30],dehumidifier:['제습기',300,5,30],
    fan:['선풍기',50,8,30],dryer:['의류건조기',1800,1,12],
    washer:['세탁기',500,1,12],pc:['컴퓨터',200,4,30],
    tv:['TV',100,4,30],kettle:['전기포트',1500,0.2,30],
    rice:['전기밥솥',500,1,30],fridge:['냉장고',50,24,30],
    custom:['직접 입력',100,1,30]
  };
  let serial=0,mode='device',lastResult=null;
  const money=n=>n.toLocaleString('ko-KR')+'원';
  const number=n=>n.toLocaleString('ko-KR',{maximumFractionDigits:3});
  const kwh=n=>number(n)+'kWh';
  function defaultSeason(){
    const m=Number(new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Seoul',month:'numeric'}).format(new Date()));
    return m===7||m===8?'summer':m===12||m<=2?'winter':'normal';
  }
  
  function field(id,label,value,min,max,step,unit){
    return '<div class="v18-num-field"><label for="'+id+'">'+label+'</label><div class="calc-num-wrap"><input required id="'+id+'" type="number" inputmode="'+(step===1?'numeric':'decimal')+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+value+'"><span>'+unit+'</span></div></div>';
  }
  function addDevice(key='custom',focus=false){
    if(devices.children.length>=8)return;
    const id='el-d'+(++serial),p=preset[key],el=doc.createElement('fieldset');
    el.className='el-device';el.dataset.key=id;
    el.innerHTML='<legend class="sr-only">가전제품</legend><div class="el-device-heading"><div class="v18-sel-field"><label for="'+id+'-type">가전제품</label><select class="v18-select el-device-type" id="'+id+'-type">'+Object.entries(preset).map(([k,v])=>'<option value="'+k+'"'+(key===k?' selected':'')+'>'+v[0]+'</option>').join('')+'</select></div><button type="button" class="v18-mini-btn el-remove" aria-label="이 가전제품 삭제">삭제</button></div><div class="el-fields">'+field(id+'-w','소비전력',p[1],0,10000,'any','W')+field(id+'-h','하루 가동시간',p[2],0,24,'any','시간')+field(id+'-days','한 달 사용일',p[3],0,31,1,'일')+'</div><p class="el-device-usage" aria-live="off"></p>';
    devices.append(el);
    toggleRemove();
    if(focus)$(id+'-type').focus();
  }
  function toggleRemove(){
    const only=devices.children.length===1;
    devices.querySelectorAll('.el-remove').forEach(b=>{b.hidden=only;});
    $('el-add').disabled=devices.children.length>=8;
  }
  function changePreset(el){
    const id=el.dataset.key,p=preset[$(id+'-type').value];
    if($(id+'-type').value==='custom')return;
    $(id+'-w').value=p[1];$(id+'-h').value=p[2];$(id+'-days').value=p[3];
  }
  function values(input){
    const valid=input.value.trim()!==''&&input.validity.valid&&Number.isFinite(input.valueAsNumber);
    input.setAttribute('aria-invalid',valid?'false':'true');
    return valid?input.valueAsNumber:null;
  }
  const receiptRow=(label,value,strong=false)=>'<div class="calc-receipt-row'+(strong?' is-strong':'')+'"><dt>'+label+'</dt><dd>'+value+'</dd></div>';
  function refresh(){
    const input=$('el-baseline'),baseline=values(input),contract=$('el-contract').value,season=$('el-season').value;
    const rows=[];let invalid=baseline===null;
    if(mode==='device')for(const el of devices.children){
      const id=el.dataset.key,w=values($(id+'-w')),h=values($(id+'-h')),d=values($(id+'-days'));
      const valid=w!==null&&h!==null&&d!==null;
      const n=valid?powerUsage(w,h,d):0;
      el.querySelector('.el-device-usage').textContent=valid?'월 예상 사용량 '+kwh(roundUsage(n)):'소비전력·시간·일수를 입력 범위에 맞게 넣어 주세요.';
      if(!valid)invalid=true;
      rows.push({name:preset[$(id+'-type').value][0],w,h,d,usage:n});
    }
    $('el-warning').hidden=!invalid;
    $('el-copy').disabled=invalid;$('el-share').disabled=invalid;
    if(invalid){
      lastResult=null;
      $('el-out').innerHTML='<p class="v18-out-warn">값을 올바르게 입력하면 예상 요금이 표시됩니다.</p>';
      $('el-explain').textContent='입력을 확인해 주세요.';
      $('el-breakdown').innerHTML='';$('el-tier-body').innerHTML='';
      $('el-rate-caption').textContent='';return;
    }
    const before=calculate(baseline,contract,season);
    const added=roundUsage(rows.reduce((s,r)=>s+r.usage,0));
    const after=calculate(baseline+added,contract,season),delta=after.total-before.total;
    const deviceMode=mode==='device';
    lastResult={before,after,added,delta,rows,mode};
    const amount=deviceMode?delta:after.total;
    $('el-out').innerHTML='<div class="calc-hero v18-hero-soft"><p class="calc-hero-meta">'+(deviceMode?'한 달 추가 전기요금':'한 달 예상 전기요금')+'</p><p class="calc-hero-amount"><span class="calc-hero-num">'+number(amount)+'</span><span class="calc-hero-unit">원</span></p><p class="calc-hero-meta">'+(deviceMode?'추가 사용량 '+kwh(added):'월 사용량 '+kwh(after.usage))+'</p></div><dl class="calc-receipt v18-receipt">'+(deviceMode?receiptRow('기존 전기요금',money(before.total))+receiptRow('가전 사용 전 → 후',kwh(before.usage)+' → '+kwh(after.usage))+receiptRow('예상 전체 전기요금',money(after.total),true):receiptRow('적용 누진 단계',after.tier+'단계')+receiptRow('예상 전체 전기요금',money(after.total),true))+'</dl>';
    const tierChange=deviceMode&&before.tier!==after.tier?('누진 '+before.tier+'단계에서 '+after.tier+'단계로 올라 기본요금·추가 사용량의 단가도 달라집니다. '):'';
    const superText=after.superUsage>0?' 여름·겨울 1,000kWh 초과분 '+kwh(after.superUsage)+'에는 슈퍼유저 단가가 적용됩니다.':'';
    $('el-explain').textContent=(deviceMode?'평소 '+kwh(before.usage)+'에 가전제품 사용량 '+kwh(added)+'를 더하면 총 '+kwh(after.usage)+'입니다. '+tierChange+'기존 요금과 사용 후 요금의 차이는 '+money(delta)+'입니다.':'월 전체 '+kwh(after.usage)+'를 입력한 계절 및 계약 기준으로 계산한 금액입니다. ')+superText;
    const items=[['기본요금','basic'],['전력량요금','energy'],['기후환경요금','climate'],['연료비조정요금','fuel']];
    if(after.minimumAdjustment||before.minimumAdjustment)items.push(['저압 최저요금 보정','minimumAdjustment']);
    items.push(['부가가치세','vat'],['전력산업기반기금','fund'],['10원 미만 절사','rounding'],['예상 청구액','total']);
    $('el-breakdown').innerHTML=items.map(([label,k])=>'<tr><th scope="row">'+label+'</th>'+(deviceMode?'<td>'+money(before[k])+'</td>':'')+'<td>'+money(after[k])+'</td></tr>').join('');
    $('el-before-head').hidden=!deviceMode;
    $('el-after-head').textContent=deviceMode?'사용 후':'금액';
    $('el-rate-caption').textContent=(contract==='low'?'주택용 저압':'주택용 고압')+' · '+seasonNames[season]+' · 구간별 사용량과 단가';
    const labels=['처음 '+after.a+'kWh','다음 '+(after.b-after.a)+'kWh',after.b+'kWh 초과'+(season==='normal'?'':'~1,000kWh'),'1,000kWh 초과'];
    const t=tariffs[contract];
    $('el-tier-body').innerHTML=labels.slice(0,season==='normal'?3:4).map((label,i)=>'<tr><th scope="row">'+label+'</th><td>'+number(after.rates[i])+'원</td><td>'+kwh(after.segments[i])+'</td><td>'+(i<3?money(t.base[i]):'별도 없음')+'</td></tr>').join('');
  }
  function setMode(next){
    mode=next;
    $('el-device-panel').hidden=next!=='device';
    $('el-base-label').textContent=next==='device'?'기존 월 전력 사용량':'월 전체 전력 사용량';
    $('el-base-hint').textContent=next==='device'?'추가하려는 가전을 제외한 사용량을 넣어 주세요. 이미 포함되어 있다면 중복 계산됩니다.':'고지서에 적힌 월 사용량(kWh)을 입력하세요.';
    refresh();
  }
  function initialize(){
    devices.textContent='';serial=0;addDevice('heater');
    $('el-baseline').value=250;$('el-contract').value='low';$('el-season').value=defaultSeason();
    setMode('device');
    $('el-mode-device').checked=true;
  }
  function shareText(){
    if(!lastResult)return '';
    const r=lastResult;return '꿀픽온 전기요금 계산기\n'+(r.mode==='device'?'추가 사용량 '+kwh(r.added)+' · 추가 요금 '+money(r.delta)+'\n':'')+'월 전체 '+kwh(r.after.usage)+' · 예상 '+money(r.after.total)+'\n'+(r.after.contract==='low'?'주택용 저압':'주택용 고압')+' · '+seasonNames[r.after.season]+'\nhttps://kkulpickon.com/tools/electricity-calc.html';
  }
  doc.querySelector('a[href="#el-criteria"]').addEventListener('click',()=>{doc.querySelector('#el-criteria details').open=true;});
  $('el-add').addEventListener('click',()=>{addDevice('custom',true);refresh();});
  devices.addEventListener('click',e=>{const b=e.target.closest('.el-remove');if(!b||devices.children.length<=1)return;const f=b.closest('.el-device');f.remove();toggleRemove();$('el-add').focus();refresh();});
  devices.addEventListener('change',e=>{if(e.target.matches('.el-device-type')){changePreset(e.target.closest('.el-device'));refresh();}});
  $('el-input').addEventListener('input',e=>{if(e.target.name==='el-mode'){setMode(e.target.value);}else if(!e.target.matches('.el-device-type'))refresh();});
  $('el-input').addEventListener('change',e=>{if(e.target.name==='el-mode')setMode(e.target.value);else if(!e.target.matches('.el-device-type'))refresh();});
  if(root.KPUI)root.KPUI.bindActions({copyBtn:$('el-copy'),shareBtn:$('el-share'),resetBtn:$('el-reset'),statusEl:$('el-status'),getCopyText:shareText,getShareData:()=>({title:'전기요금 계산기',text:shareText(),url:'https://kkulpickon.com/tools/electricity-calc.html'}),onReset:initialize});
  else{
    $('el-reset').addEventListener('click',initialize);
    $('el-copy').hidden=true;$('el-share').hidden=true;
  }
  initialize();
})(typeof window!=='undefined'?window:globalThis);

/* 꿀픽온 — 가전·난방·에어컨·효율 비교. 전체 청구액은 별도 계산기 사용. */
(function(root){
  'use strict';
  const annual=(kwh,unit)=>kwh*(unit==='month'?12:1);
  const efficiencyLimit=unit=>100000/(unit==='month'?12:1);
  const usage=(w,h,d,load=100)=>w*h*d*load/100000;
  function efficiency(a,b,unit,rate){
    const aa=annual(a.kwh,unit),bb=annual(b.kwh,unit);
    const ca=aa*rate,cb=bb*rate,saving=Math.abs(ca-cb);
    const winner=aa<bb?'A':aa>bb?'B':null;
    const premium=winner==='A'?a.price-b.price:winner==='B'?b.price-a.price:0;
    return {aa,bb,ca,cb,saving,winner,premium,payback:winner&&saving>0&&premium>0?premium/saving:null};
  }
  if(typeof module!=='undefined'&&module.exports)module.exports={annual,usage,efficiency,efficiencyLimit};
  if(!root.document||!root.KPElectricity)return;
  const doc=root.document;
  const {tierEstimates,roundUsage}=root.KPElectricity;
  const {$,money,number,kwh,values,receiptRow}=root.KPElectricity.ui;
  const input=$('energy-input');if(!input)return;
  const out=$('energy-result'),explain=$('energy-explain'),mode=input.dataset.energyTool;
  const n=id=>values($(id));
  const devices=$('el-devices');
  const fmt=n=>number(roundUsage(n));
  const cash=n=>money(Math.round(n));
  const receipt=rows=>'<dl class="calc-receipt v18-receipt">'+rows.map(r=>receiptRow(...r)).join('')+'</dl>';
  function hero(label,n,unit,meta=''){
    return '<div class="calc-hero v18-hero-soft"><p class="calc-hero-meta">'+label+'</p><p class="calc-hero-amount"><span class="calc-hero-num">'+fmt(n)+'</span><span class="calc-hero-unit">'+unit+'</span></p>'+(meta?'<p class="calc-hero-meta">'+meta+'</p>':'')+'</div>';
  }
  function estimate(used){
    const amounts=tierEstimates(used);
    return hero('월 예상 사용량',used,'kWh')+'<div class="energy-tiers"><h3>단계별 참고 비용</h3><div class="energy-tier-grid">'+amounts.map((a,i)=>'<div><span>'+ (i+1) +'단계 단가</span><strong>'+money(a)+'</strong></div>').join('')+'</div></div>';
  }
  function comparison(rows){
    $('energy-compare').hidden=false;
    $('energy-compare-rows').innerHTML=rows.map(r=>'<tr><th scope="row">'+r[0]+'</th>'+r.slice(1).map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('');
  }
  function invalid(){
    $('energy-warning').hidden=false;out.innerHTML='<p class="v18-out-warn">올바른 값을 입력하면 계산 결과가 표시됩니다.</p>';explain.textContent='입력값을 확인해 주세요.';
    if($('energy-compare')){$('energy-compare').hidden=true;$('energy-compare-rows').innerHTML='';}
    if($('energy-details')){$('energy-details').hidden=true;$('energy-rows').innerHTML='';}
  }
  const preset={
    heater:['온풍기',2000,4,30],blanket:['전기장판',100,8,30],
    ac:['에어컨',1000,6,30],dehumidifier:['제습기',300,5,30],
    fan:['선풍기',50,8,30],dryer:['의류건조기',1800,1,12],
    washer:['세탁기',500,1,12],pc:['컴퓨터',200,4,30],
    tv:['TV',100,4,30],kettle:['전기포트',1500,0.2,30],
    rice:['전기밥솥',500,1,30],fridge:['냉장고',50,24,30],
    custom:['직접 입력',100,1,30]
  };
  let serial=0;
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

  function app(){
    let valid=true;
    const rows=Array.from(devices.children).map(el=>{
      const id=el.dataset.key,w=n(id+'-w'),h=n(id+'-h'),d=n(id+'-days');
      const good=[w,h,d].every(v=>v!==null);
      const used=good?usage(w,h,d):0;
      valid=valid&&good;
      el.querySelector('.el-device-usage').textContent=good?'월 예상 사용량 '+kwh(roundUsage(used)):'입력 범위를 확인해 주세요.';
      return {name:preset[$(id+'-type').value][0],used};
    });
    if(!valid)return invalid();
    const total=rows.reduce((s,r)=>s+r.used,0);
    out.innerHTML=estimate(total);
    explain.textContent='선택한 '+rows.length+'개 가전제품의 월 사용량은 '+kwh(roundUsage(total))+'입니다. 각 단계 단가로 계산한 비용은 비교용이며, 집 전체 전기요금은 별도 전기요금 계산기에서 확인할 수 있어요.';
    $('energy-details').hidden=rows.length<2;
    $('energy-rows').innerHTML=rows.map((r,i)=>'<tr><th scope="row">'+(i+1)+'. '+r.name+'</th><td>'+fmt(r.used)+'</td><td>'+number(tierEstimates(r.used)[1])+'</td></tr>').join('');
  }
  function heating(){
    const h=n('energy-hours'),d=n('energy-days');
    const rows=['온풍기','전기장판','라디에이터','컨벡터'].map((label,i)=>({label,w:n('heat-'+i+'-w'),load:n('heat-'+i+'-load')}));
    if(h===null||d===null||rows.some(r=>r.w===null||r.load===null))return invalid();
    rows.forEach(r=>{r.used=usage(r.w,h,d,r.load);r.cost=tierEstimates(r.used);});
    const sorted=[...rows].sort((a,b)=>a.used-b.used),lo=sorted[0],hi=sorted[3];
    const diff=hi.cost[1]-lo.cost[1];
    out.innerHTML=hero('월 참고 비용 차이 (2단계 단가)',diff,'원',lo.label+' ~ '+hi.label);
    comparison(rows.map(r=>[r.label,fmt(r.used),...r.cost.map(number)]));
    explain.textContent=lo.used===hi.used?'입력 조건에서 네 난방기기의 전력량은 동일합니다.':lo.label+'의 월 사용량은 '+kwh(roundUsage(lo.used))+', '+hi.label+'는 '+kwh(roundUsage(hi.used))+'로 비교됩니다. 같은 시간의 전력소비 비교이며 난방 효과가 같다는 뜻은 아닙니다.';
  }
  function ac(){
    const w=n('ac-w'),load=n('ac-load'),h=n('energy-hours'),d=n('energy-days');
    if([w,load,h,d].some(v=>v===null))return invalid();
    const used=usage(w,h,d,load),full=usage(w,h,d);
    out.innerHTML=estimate(used)+receipt([['평균 소비전력',fmt(w*load/100)+'W'],['100% 운전 시 월 사용량',kwh(roundUsage(full))],['선택한 가동률 월 사용량',kwh(roundUsage(used))],['2단계 단가 기준 비용 차이',money(tierEstimates(full)[1]-tierEstimates(used)[1]),true]]);
    explain.textContent='평균 가동률 '+number(load)+'%로 입력하면 평균 소비전력은 '+fmt(w*load/100)+'W, 월 전력량은 '+kwh(roundUsage(used))+'입니다. 실제 가동률과 사용량은 온도, 환경 및 제품에 따라 달라집니다.';
  }
  function eff(){
    const unit=$('eff-unit').value,a={kwh:n('eff-a-kwh'),price:n('eff-a-price')},b={kwh:n('eff-b-kwh'),price:n('eff-b-price')},rate=n('eff-rate');
    if([a.kwh,a.price,b.kwh,b.price,rate].some(v=>v===null))return invalid();
    const x=efficiency(a,b,unit,rate);
    const pay=x.winner===null?'소비량 동일':x.saving===0?'연간 절약액 없음':x.premium<=0?'추가 구매비용 없음':fmt(x.payback)+'년';
    out.innerHTML=hero('연간 예상 전기비용 차이',Math.round(x.saving),'원',x.winner?'제품 '+x.winner+'의 소비량이 더 적음':'두 제품의 소비량이 같음')+receipt([['소비량이 더 적은 제품',x.winner?'제품 '+x.winner:'동일'],['추가 구매가격',x.winner?cash(Math.max(0,x.premium)):'—'],['예상 가격 회수기간',pay,true]]);
    comparison([['효율등급',$('eff-a-grade').value+'등급',$('eff-b-grade').value+'등급'],['연간 소비량',kwh(roundUsage(x.aa)),kwh(roundUsage(x.bb))],['연간 전기비용',cash(x.ca),cash(x.cb)],['구매가격',cash(a.price),cash(b.price)]]);
    explain.textContent=x.winner?'제품 '+x.winner+'의 연간 소비량이 '+kwh(roundUsage(Math.abs(x.aa-x.bb)))+' 적습니다. 등급 자체가 아닌 실제 라벨의 소비량과 구매가격으로 비교한 결과입니다.':'입력한 연간 소비량이 동일하여 전력비 차이가 없습니다.';
  }
  function refresh(){
    $('energy-warning').hidden=true;
    ({app,heating,ac,efficiency:eff}[mode])();
    if(root.KKULResultDetails)root.KKULResultDetails.fold(out);
  }
  input.addEventListener('input',e=>{if(e.target.matches('input[type="number"]'))refresh();});
  input.addEventListener('change',e=>{if(e.target.matches('select')&&e.target.id!=='eff-unit'&&!e.target.matches('.el-device-type'))refresh();});
  doc.querySelector('a[href="#el-criteria"]').addEventListener('click',()=>{doc.querySelector('#el-criteria details').open=true;});
  if(mode==='app'){
    $('el-add').addEventListener('click',()=>{addDevice('custom',true);refresh();});
    devices.addEventListener('click',e=>{const b=e.target.closest('.el-remove');if(!b||devices.children.length<=1)return;b.closest('.el-device').remove();toggleRemove();$('el-add').focus();refresh();});
    devices.addEventListener('change',e=>{if(e.target.matches('.el-device-type')){changePreset(e.target.closest('.el-device'));refresh();}});
    addDevice('heater');
  }
  if(mode==='ac'){
    input.querySelectorAll('[data-load]').forEach(b=>b.addEventListener('click',()=>{$('ac-load').value=b.dataset.load;refresh();}));
  }
  if(mode==='efficiency'){
    let oldUnit=$('eff-unit').value;
    const setEfficiencyLimits=unit=>['eff-a-kwh','eff-b-kwh'].forEach(id=>{$(id).max=String(efficiencyLimit(unit));});
    setEfficiencyLimits(oldUnit);
    $('eff-unit').addEventListener('change',()=>{
      const newUnit=$('eff-unit').value;
      if(newUnit!==oldUnit){
        ['eff-a-kwh','eff-b-kwh'].forEach(id=>{
          const el=$(id),v=el.valueAsNumber;
          if(el.value!==''&&Number.isFinite(v)){const converted=newUnit==='month'?v/12:v*12;el.value=String(Number(converted.toPrecision(12)));}
        });setEfficiencyLimits(newUnit);oldUnit=newUnit;
      }refresh();
    });
  }
  refresh();
})(typeof window!=='undefined'?window:globalThis);

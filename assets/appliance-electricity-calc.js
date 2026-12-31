/* 꿀픽온 — 가전제품 추가 전기세 UI. 주택용 요율은 electricity-calc.js에서 공동 사용. */
(function(root){
  'use strict';
  if(!root.document||!root.KPElectricity)return;
  const doc=root.document;
  const {calculate,powerUsage,roundUsage}=root.KPElectricity;
  const {$,money,number,kwh,values,receiptRow,billReceipt,hero,readConditions,renderTier,invalidResult,bindInputs}=root.KPElectricity.ui;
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
  function refresh(){
    const {baseline,contract,season}=readConditions();
    const rows=[];let invalid=baseline===null;
    for(const el of devices.children){
      const id=el.dataset.key,w=values($(id+'-w')),h=values($(id+'-h')),d=values($(id+'-days'));
      const valid=w!==null&&h!==null&&d!==null;
      const n=valid?powerUsage(w,h,d):0;
      el.querySelector('.el-device-usage').textContent=valid?'월 예상 사용량 '+kwh(roundUsage(n)):'소비전력·시간·일수를 입력 범위에 맞게 넣어 주세요.';
      if(!valid)invalid=true;
      rows.push({name:preset[$(id+'-type').value][0],usage:n});
    }
    $('el-device-details').hidden=invalid||rows.length<2;
    if(invalid){$('el-device-detail-body').innerHTML='';invalidResult();return;}
    $('el-warning').hidden=true;
    const before=calculate(baseline,contract,season);
    const added=roundUsage(rows.reduce((s,r)=>s+r.usage,0));
    const after=calculate(baseline+added,contract,season),delta=after.total-before.total;
    const summary='<dl class="calc-receipt v18-receipt el-device-summary">'+receiptRow('기존 전기요금',money(before.total))+receiptRow('사용 전 → 후',kwh(before.usage)+' → '+kwh(after.usage))+receiptRow('예상 월 전체 요금',money(after.total),true)+'</dl>';
    $('el-out').innerHTML=hero('한 달 추가 전기요금',delta,'추가 사용량 '+kwh(added)+' · '+(contract==='low'?'저압':'고압'))+summary+'<h3 class="el-section-title el-breakdown-title">가전 사용 후 요금 상세</h3><dl class="calc-receipt v18-receipt el-bill-receipt">'+billReceipt(after)+'</dl>';
    const tierChange=before.tier!==after.tier?' 누진 '+before.tier+'단계에서 '+after.tier+'단계로 올라 기본요금과 추가 사용량의 단가도 달라집니다.':'';
    const superText=after.superUsage>0?' 여름·겨울 1,000kWh 초과분에는 슈퍼유저 단가가 적용됩니다.':'';
    $('el-explain').textContent='평소 '+kwh(before.usage)+'에 가전제품 사용량 '+kwh(added)+'를 더하면 총 '+kwh(after.usage)+'입니다. 기존 요금과 사용 후 요금의 차이는 '+money(delta)+'입니다.'+tierChange+superText;
    $('el-device-detail-body').innerHTML=rows.length<2?'':rows.map((r,i)=>'<tr><th scope="row">'+(i+1)+'. '+r.name+'</th><td>'+number(roundUsage(r.usage))+'</td><td>'+number(calculate(baseline+r.usage,contract,season).total-before.total)+'</td></tr>').join('');
    renderTier(after);
  }
  $('el-add').addEventListener('click',()=>{addDevice('custom',true);refresh();});
  devices.addEventListener('click',e=>{const b=e.target.closest('.el-remove');if(!b||devices.children.length<=1)return;const f=b.closest('.el-device');f.remove();toggleRemove();$('el-add').focus();refresh();});
  devices.addEventListener('change',e=>{if(e.target.matches('.el-device-type')){changePreset(e.target.closest('.el-device'));refresh();}});
  addDevice('heater');
  bindInputs(refresh);
  refresh();
})(typeof window!=='undefined'?window:globalThis);

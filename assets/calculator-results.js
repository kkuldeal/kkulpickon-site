/* V77 — presentation only: preserve all values and keep essential results visible.
   Unknown rows remain visible so a future calculation never silently hides new information. */
(function(root){
  'use strict';
  const secondary={
    'basic-pension':['소득평가액','재산의 소득환산액','수급 판정','받는 사람별','2027년 1~3월 (월)','1~3월 물가 소급 (예상)'],
    'minimum-wage':['월평균 세전 환산액','4대보험 (근로자)','소득세·지방소득세','예상 월 실수령액','연간 예상'],
    'salary-2027':['국민연금 (5.0%)','건강보험 (3.595%)','장기요양 (13.90%)','고용보험 (0.9%)','2027년 월 합계'],
    'freelancer':['지급액','2026년 원천징수 (3.3%)','원천징수 차이','2027년 실수령액'],
    'pension':['공제 대상 금액','세액공제율','최대 세액공제 효과','연금저축 남은 한도'],
    'onnuri':['지금 구매 (2026년)','2027년 결제가','2027년 환급','2027년 혜택','2026년 7% 할인 (종료)'],
    'marriage':['본인 공제','배우자 공제','2026년 혼인세액공제 합계'],
    'severance-pay':['1일 평균임금','적용 1일 임금','예상 퇴직금 (세전)','근속연수공제','환산급여','퇴직소득세','지방소득세','예상 실수령액','IRP 이전 시 세금','연금수령 10년 이하'],
    'ac-electricity':['평균 소비전력','100% 운전 시 월 사용량','선택한 가동률 월 사용량'],
    'energy-efficiency':['소비량이 더 적은 제품','추가 구매가격']
  };
  // Holding the previous element preserves its open state even after the renderer
  // has replaced its HTML, including an intermediate invalid input.
  const last=new WeakMap();
  function fold(out){
    if(!out||out.querySelector('.kkul-result-details'))return;
    const kind=out.getAttribute('data-kkul-result-kind');
    if(!Object.prototype.hasOwnProperty.call(secondary,kind)&&kind!=='electricity')return;
    const doc=out.ownerDocument;
    const previous=last.get(out);
    const groups=[];
    Array.from(out.children).filter(el=>el.matches('dl.calc-receipt')).forEach(dl=>{
      const rows=Array.from(dl.children);
      const hidden=rows.filter(row=>{
        const term=row.querySelector('dt');
        if(!term)return false;
        if(kind==='electricity'){
          const label=term.textContent.trim();
          return dl.classList.contains('el-bill-receipt')&&(label.startsWith('기본요금 (')||[
            '전력량요금','기후환경요금','연료비조정요금','저압 최저요금 보정','전기요금 소계',
            '부가가치세 (10%)','전력산업기반기금 (2.7%)','10원 미만 절사','예상 청구금액'
          ].includes(label));
        }
        return secondary[kind].includes(term.textContent.trim());
      });
      if(!hidden.length)return;
      const heading=dl.previousElementSibling;
      const caption=heading&&heading.matches('.v18-rcap,.el-breakdown-title')?heading:null;
      const subgroup=dl.cloneNode(false);
      subgroup.removeAttribute('id');
      if(subgroup.hasAttribute('aria-label'))subgroup.setAttribute('aria-label',subgroup.getAttribute('aria-label')+' · 상세');
      if(caption){
        if(hidden.length===rows.length){groups.push(caption);}
        else{const copy=caption.cloneNode(true);copy.removeAttribute('id');groups.push(copy);}
      }
      hidden.forEach(row=>subgroup.appendChild(row));
      groups.push(subgroup);
      if(!dl.children.length)dl.remove();
    });
    if(!groups.length)return;
    const details=doc.createElement('details');
    details.className='kkul-result-details';
    details.open=!!(previous&&previous.open);
    const summary=doc.createElement('summary');
    summary.textContent='상세 계산 내역 보기';
    const body=doc.createElement('div');
    body.className='kkul-result-detail-body';
    groups.forEach(el=>body.appendChild(el));
    details.appendChild(summary);
    details.appendChild(body);
    // Warnings, assumptions and qualifications stay outside the accordion.
    out.appendChild(details);
    last.set(out,details);
  }
  root.KKULResultDetails={fold};
  if(typeof module!=='undefined'&&module.exports)module.exports={fold};
})(typeof window!=='undefined'?window:globalThis);

/* Exercise the production accordion helper with a small DOM model.
   Native details UI itself is covered by HTML/CSS rules, not a browser screenshot. */
'use strict';
const assert=require('node:assert/strict');
const {fold}=require('../assets/calculator-results.js');
class El{
  constructor(tag,cls='',text=''){this.tag=tag;this.attrs={};this.children=[];this.parentNode=null;this.className=cls;this.ownText=text;this.open=false;this.ownerDocument=doc;}
  setAttribute(k,v){this.attrs[k]=String(v);}
  getAttribute(k){return this.attrs[k]??null;}
  hasAttribute(k){return k in this.attrs;}
  removeAttribute(k){delete this.attrs[k];}
  get classList(){return {contains:k=>this.className.split(' ').includes(k)}}
  get textContent(){return this.ownText+this.children.map(x=>x.textContent).join('')}
  set textContent(t){this.ownText=t;this.children=[]}
  get previousElementSibling(){if(!this.parentNode)return null;let i=this.parentNode.children.indexOf(this);return this.parentNode.children[i-1]||null}
  matches(sel){return sel.split(',').some(s=>{
    const [tag,...classes]=s.split('.');return (!tag||tag===this.tag)&&classes.every(c=>this.classList.contains(c));
  })}
  querySelector(sel){for(const c of this.children){if(c.matches(sel))return c;const n=c.querySelector(sel);if(n)return n;}return null}
  appendChild(el){el.remove();this.children.push(el);el.parentNode=this;return el;}
  remove(){if(this.parentNode){this.parentNode.children=this.parentNode.children.filter(c=>c!==this);this.parentNode=null}}
  cloneNode(deep){const e=new El(this.tag,this.className,this.ownText);e.attrs={...this.attrs};if(deep)this.children.forEach(c=>e.appendChild(c.cloneNode(true)));return e;}
}
const doc={createElement:tag=>new El(tag)};
function make(tag,cls='',text=''){return new El(tag,cls,text)}
function receipt(rows,cls='calc-receipt v18-receipt'){
  const dl=make('dl',cls);dl.setAttribute('aria-label','계산 내역');
  for(const [label,value] of rows){let r=make('div','calc-receipt-row');r.appendChild(make('dt','',label));r.appendChild(make('dd','',value));dl.appendChild(r)}
  return dl
}
function findAll(el,tag){return el.children.flatMap(c=>[...(c.tag===tag?[c]:[]),...findAll(c,tag)])}
function mount(out,rows,cls){
  [...out.children].forEach(e=>e.remove());
  out.appendChild(make('section','calc-hero','핵심 금액'));
  out.appendChild(receipt(rows,cls));
  out.appendChild(make('p','v18-out-warn','필수 경고'));
  out.appendChild(make('p','v18-out-note','필수 조건'));
}
const cases=[
 ['basic-pension','소득평가액','선정기준액'],['minimum-wage','4대보험 (근로자)','주휴수당'],
 ['salary-2027','국민연금 (5.0%)','2026년 월 합계'],['freelancer','지급액','2026년 실수령액'],
 ['pension','공제 대상 금액','결정세액 기준 실제 공제'],['onnuri','2027년 환급','2027년 최종 부담'],
 ['marriage','본인 공제','2027년 혼인지원금 (정부안)'],['severance-pay','퇴직소득세','새 핵심 결과'],
 ['ac-electricity','평균 소비전력','2단계 단가 기준 비용 차이'],['energy-efficiency','추가 구매가격','예상 가격 회수기간'],
 ['electricity','전력량요금','새 핵심 결과','calc-receipt v18-receipt el-bill-receipt']
];
for(const [kind,hidden,visible,cls] of cases){
  const out=make('div');out.setAttribute('data-kkul-result-kind',kind);
  let rows=[[hidden,'100원'],[visible,'200원'],['새로 추가한 행','300원']];
  mount(out,rows,cls);fold(out);
  let details=out.querySelector('.kkul-result-details');
  assert(details,kind);assert.equal(details.open,false,kind);
  assert.equal(details.children[0].tag,'summary');
  assert.equal(details.children[0].textContent,'상세 계산 내역 보기');
  assert.deepEqual(findAll(details,'dt').map(x=>x.textContent),[hidden]);
  assert.deepEqual(findAll(out,'dt').map(x=>x.textContent).sort(),rows.map(r=>r[0]).sort());
  assert(out.children.some(x=>x.classList.contains('v18-out-warn')));
  assert(out.children.some(x=>x.classList.contains('v18-out-note')));
  assert(!details.querySelector('.v18-out-warn'));assert(!details.querySelector('.v18-out-note'));
  fold(out);assert.equal(findAll(out,'details').length,1);
  details.open=true;
  mount(out,[[hidden,'400원'],[visible,'500원']],cls);fold(out);
  details=out.querySelector('.kkul-result-details');assert.equal(details.open,true);
  assert(details.textContent.includes('400원'));assert(!details.textContent.includes('100원'));
  details.open=false;
  mount(out,[[hidden,'600원'],[visible,'700원']],cls);fold(out);
  assert.equal(out.querySelector('.kkul-result-details').open,false);
}
for(const kind of ['appliance-electricity','heating-electricity']){
  const out=make('div');out.setAttribute('data-kkul-result-kind',kind);mount(out,[['핵심 비교','100원']]);fold(out);
  assert.equal(findAll(out,'details').length,0);
}
// Captions of fully folded groups stay with their receipt; no duplicate rows.
const out=make('div');out.setAttribute('data-kkul-result-kind','electricity');
out.appendChild(make('h3','el-breakdown-title','요금 상세 내역'));out.appendChild(receipt([['전력량요금','500원']],'calc-receipt el-bill-receipt'));fold(out);
assert.equal(out.children.length,1);assert(out.querySelector('.el-breakdown-title'));assert.deepEqual(findAll(out,'dt').map(n=>n.textContent),['전력량요금']);
// An invalid-input render can temporarily have no accordion; when a valid value
// returns the prior user-selected open state is retained.
out.querySelector('details').open=true;[...out.children].forEach(e=>e.remove());out.appendChild(make('p','v18-out-warn','입력 오류'));fold(out);
assert(!out.querySelector('details'));out.appendChild(receipt([['전력량요금','900원']],'calc-receipt el-bill-receipt'));fold(out);
assert(out.querySelector('details').open);
console.log('PASS: 11 result types, collapsed default, core/unknown rows & warnings visible, open state preserved on re-render/invalid input, no duplicate rows; primary heating/appliance comparisons stay visible.');

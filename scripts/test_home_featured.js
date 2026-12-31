/* Node regression test with a minimal DOM. Usage:
   python scripts/build_site.py --output _site && node scripts/test_home_featured.js _site/index.html
   Exercises the actual home script with generated calculator/article cards. */
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'), path=require('node:path'), vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const source=fs.readFileSync(path.join(root,'assets/v18.js'),'utf8');
const markup=fs.readFileSync(process.argv[2]||path.join(root,'_site/index.html'),'utf8');
const fixed=['basic-pension-calc','severance-pay-calc','salary-2027-calc','electricity-calc'];
const seasons=[
  ['minimum-wage-calc','heating-electricity-calc','pension-calc','marriage-calc'],
  ['freelancer-calc','pension-calc','minimum-wage-calc','appliance-electricity-calc'],
  ['ac-electricity-calc','appliance-electricity-calc','energy-efficiency-calc','freelancer-calc'],
  ['appliance-electricity-calc','energy-efficiency-calc','pension-calc','onnuri-calc'],
  ['pension-calc','heating-electricity-calc','minimum-wage-calc','appliance-electricity-calc']
];
const url=s=>'/tools/'+s+'.html';
const classList=()=>({values:new Set(),toggle(k,on){if(on)this.values.add(k);else this.values.delete(k)},contains(k){return this.values.has(k)}});
function node(attrs={}){
  return {attrs,hidden:false,children:[],parentNode:null,listeners:{},classList:classList(),value:'',textContent:'',
    setAttribute(k,v){this.attrs[k]=String(v)},getAttribute(k){return this.attrs[k]??null},removeAttribute(k){delete this.attrs[k]},
    appendChild(c){if(c.parentNode)c.parentNode.children=c.parentNode.children.filter(el=>el!==c);c.parentNode=this;this.children.push(c);return c},
    insertBefore(c,b){if(c.parentNode)c.parentNode.children=c.parentNode.children.filter(el=>el!==c);c.parentNode=this;const i=this.children.indexOf(b);this.children.splice(i<0?this.children.length:i,0,c);return c},
    compareDocumentPosition(b){return this.parentNode.children.indexOf(b)<this.parentNode.children.indexOf(this)?2:4},
    addEventListener(k,fn){this.listeners[k]=fn},focus(){},blur(){},
    get nextSibling(){const i=this.parentNode.children.indexOf(this);return this.parentNode.children[i+1]||null}
  };
}
function readCards(name){
  return [...markup.matchAll(new RegExp('<a class="'+name+'"([^>]*)>','g'))].map(m=>node(Object.fromEntries([...m[1].matchAll(/([\w-]+)="([^"]*)"/g)].map(a=>[a[1],a[2]]))));
}
function run(date,query='',opts={}){
  const ids={};for(const id of ['search-form','site-search','search-clear','search-status','search-empty','search-empty-q','search-reset','hero','block-categories','block-calculators','block-guides','calc-title','guide-title','guide-pagination'])ids[id]=node();
  const home=node(),toolGrid=node(),guideGrid=node();
  home.appendChild(ids['block-calculators']);home.appendChild(ids['block-guides']);
  ids['block-calculators'].appendChild(toolGrid);ids['block-guides'].appendChild(guideGrid);
  ids['block-calculators'].querySelector=()=>toolGrid;
  const tools=readCards('v18-tool-card').filter(c=>c.getAttribute('href')!==opts.missing);
  if(opts.extra)tools.unshift(node({href:'/tools/new-test.html','data-search':'신규 테스트 계산기','data-cats':'life','data-tool':'신규 테스트 계산기'}));
  const guides=readCards('v18-guide-card');
  tools.forEach(c=>toolGrid.appendChild(c));guides.forEach(c=>guideGrid.appendChild(c));
  home.querySelectorAll=s=>s==='.v18-tool-card'?toolGrid.children:s==='.v18-guide-card'?guideGrid.children:[];
  let now=new Date(date).getTime();
  class Clock extends Date{constructor(...a){super(...(a.length?a:[now]))}static now(){return now}}
  const document={hidden:false,body:node(),readyState:'complete',listeners:{},getElementById:id=>ids[id]||null,
    querySelector:s=>s==='.v18-main'?home:null,querySelectorAll:()=>[],createElement:()=>node(),
    addEventListener(k,fn){this.listeners[k]=fn}};
  const window={location:{pathname:'/',search:query},history:{replaceState(){}},listeners:{},addEventListener(k,f){this.listeners[k]=f}};
  vm.runInNewContext(source,{document,window,Date:Clock,Intl,URLSearchParams,Node:{DOCUMENT_POSITION_PRECEDING:2}});
  const visible=()=>toolGrid.children.filter(c=>!c.hidden).map(c=>c.getAttribute('href'));
  return {visible,tools,guides,ids,window,document,
    search(q){ids['site-search'].value=q;ids['site-search'].listeners.input()},
    clear(){ids['search-clear'].listeners.click()},
    date(d){now=new Date(d).getTime();window.listeners.pageshow()}};
}
function expected(m,y=2027){
  const i=m<=2?0:m<=5?1:m<=8?2:m<=11?3:4;
  const s=seasons[i].map(x=>x==='marriage-calc'&&y!==2027?'appliance-electricity-calc':x);
  return fixed.concat(s).map(url);
}
const all=readCards('v18-tool-card').map(c=>c.getAttribute('href'));
assert(all.length>=13,'Build the latest site before testing');
assert(/class="v21-tools-all" href="\/category\/tools.html"/.test(markup),'All calculators link missing');
for(let m=1;m<=12;m++){
  const app=run('2027-'+String(m).padStart(2,'0')+'-15T05:00:00Z');
  assert.deepEqual(app.visible(),expected(m),'month '+m);
  assert.equal(app.guides.filter(g=>!g.hidden).length,6);
}
const app=run('2027-01-05T00:00:00Z','',{extra:true});
assert.deepEqual(app.visible(),expected(1));
app.search('에너지효율등급');
assert(app.visible().includes(url('energy-efficiency-calc')),'Hidden seasonal tool must be searchable');
app.search('신규 테스트');
assert.deepEqual(app.visible(),['/tools/new-test.html'],'Future calculator searchable');
app.search('검색결과존재하지않음zzzzzz');
assert.deepEqual(app.visible(),[]);assert.equal(app.ids['search-empty'].hidden,false);
assert.equal(app.ids['block-calculators'].hidden,true);
app.clear();assert.deepEqual(app.visible(),expected(1));assert.equal(app.ids['block-calculators'].hidden,false);
app.date('2027-05-31T14:59:59Z');assert.deepEqual(app.visible(),expected(5));
app.date('2027-05-31T15:00:00Z');assert.deepEqual(app.visible(),expected(6),'KST month boundary');
app.search('난방기기');
const searchBefore=app.visible();
app.date('2027-12-31T15:00:00Z');assert.deepEqual(app.visible(),searchBefore,'Month transition must not interrupt search');
app.clear();assert.deepEqual(app.visible(),expected(1,2028),'Expired marriage calculator replaced');
const qs=run('2027-01-01T00:00:00Z','?q='+encodeURIComponent('에어컨'));
assert(qs.visible().includes(url('ac-electricity-calc')));
const cat=run('2027-01-01T00:00:00Z','?cat=tools');
assert.deepEqual(cat.visible(),all);assert.equal(cat.ids['block-guides'].hidden,true);
const life=run('2027-01-01T00:00:00Z','?cat=life');
assert.deepEqual(life.visible(),life.tools.filter(c=>c.getAttribute('data-cats').split(/\s+/).includes('life')).map(c=>c.getAttribute('href')));
const page=run('2027-01-01T00:00:00Z','?page=2');
assert.deepEqual(page.visible(),expected(1));assert.equal(page.guides.filter(g=>!g.hidden).length,6);
const fallback=run('2027-01-01T00:00:00Z','',{missing:url('heating-electricity-calc')});
assert.equal(fallback.visible().length,8);assert.equal(new Set(fallback.visible()).size,8);
assert(!fallback.visible().includes(url('heating-electricity-calc')));
const fallbackFixed=run('2027-01-01T00:00:00Z','',{missing:url('basic-pension-calc')});
assert.equal(fallbackFixed.visible().length,8);assert.equal(new Set(fallbackFixed.visible()).size,8);
console.log('PASS: 12 monthly schedules, KST midnight, future year, hidden/new tool search, search clear/no results, category views, page 2, missing tool fallback.');

#!/usr/bin/env python3
"""Regenerate static category landing pages from the homepage cards; run from project root."""
from pathlib import Path
import re, html, json, math, xml.etree.ElementTree as ET
R=Path(__file__).resolve().parent if Path(__file__).name=='build-categories.py' else Path('v26')
if not (R/'index.html').exists(): R=Path.cwd()
BASE='https://kkulpickon.com'
GROUPS=json.loads((R/'content/tool-groups.json').read_text())['groups']
CATS={
'welfare':('지원금·복지','기초연금·아동수당 등 생활 속 지원제도의 대상, 지급 조건, 신청 방법을 확인하세요.'),
'tax':('세금·환급','연말정산과 세액공제, 원천징수·세금 환급의 조건과 계산 기준을 살펴보세요.'),
'work':('월급·퇴직','최저임금, 월급 실수령액, 4대보험과 퇴직금의 계산 기준을 확인하세요.'),
'life':('생활비·절약','교통비 환급, 상품권, 건강보험 등 일상 지출을 줄일 수 있는 정보를 모았습니다.'),
'tools':('혜택 계산기','지원금, 세금, 급여, 생활비 등 필요한 계산기를 분야별로 찾아보세요.')
}
source=(R/'index.html').read_text(); head=re.search(r'<head>.*?</head>',source,re.S)[0]
header=re.search(r'<header class="site-header">.*?</header>',source,re.S)[0]
footer=re.search(r'<footer class="site-footer">.*?</footer>',source,re.S)[0]
guides=re.findall(r'<a class="v18-guide-card"[^>]*>.*?</a>',source,re.S)
# Homepage labels are intentionally omitted from the category-specific lists.
guides=[re.sub(r'<span class="tag v21-guide-label (?:welfare|tax|work|life)">[^<]*</span>\s*','',card,count=1) for card in guides]
tools=re.findall(r'<a class="v18-tool-card"[^>]*>.*?</a>',source,re.S)
def attr(a,k):
 m=re.search(r'\b'+re.escape(k)+r'="([^"]*)"',a); return html.unescape(m[1]) if m else ''
guides=sorted(guides,key=lambda a:attr(a,'data-date'),reverse=True)
def directory_card(card):
 return re.sub(r'(<span class="v18-tool-body">\s*<strong>.*?</strong>)\s*<span>.*?</span>(\s*</span>)',r'\1\2',card,count=1,flags=re.S)
def active_header(cat):
 def edit(m):
  tag=m[0]; key=attr(tag,'data-tab'); tag=re.sub(r' aria-current="page"','',tag);tag=tag.replace('class="tab active"','class="tab"').replace('class="m-tab active"','class="m-tab"')
  if key==cat:tag=tag.replace('class="tab"','class="tab active"').replace('class="m-tab"','class="m-tab active"').replace(' data-tab=', ' aria-current="page" data-tab=')
  return tag
 return re.sub(r'<a class="(?:m-)?tab(?: active)?"[^>]*>',edit,header)
def path(cat,page):return '/category/'+cat+('' if page==1 else '-'+str(page))+'.html'
def category_head(cat,page,entries):
 title,desc=CATS[cat]; page_title='생활경제 혜택 계산기' if cat=='tools' else title; url=BASE+path(cat,page); name=page_title+(' · '+str(page)+'페이지' if page>1 else '')+' | 꿀픽온'
 h=re.sub(r'(/assets/home-v21\.css)(?:\?v=\d+)?(?=")',r'\1?v=39',head)
 h=re.sub(r'<title>.*?</title>','<title>'+html.escape(name)+'</title>',h,flags=re.S)
 h=re.sub(r'(<meta (?:name|property)="(?:description|og:description|twitter:description)" content=")[^"]*(">)',lambda m:m[1]+html.escape(desc,quote=True)+m[2],h)
 h=re.sub(r'(<meta (?:name|property)="(?:og:title|twitter:title)" content=")[^"]*(">)',lambda m:m[1]+html.escape(name,quote=True)+m[2],h)
 h=re.sub(r'(<link rel="canonical" href=")[^"]*(">)',lambda m:m[1]+url+m[2],h)
 h=re.sub(r'(<meta property="og:url" content=")[^"]*(">)',lambda m:m[1]+url+m[2],h)
 h=re.sub(r'<script type="application/ld\+json">.*?</script>','',h,flags=re.S)
 data={'@context':'https://schema.org','@graph':[{'@type':'CollectionPage','name':page_title,'url':url,'description':desc,'inLanguage':'ko-KR','isPartOf':{'@type':'WebSite','name':'꿀픽온','url':BASE+'/'},'mainEntity':{'@type':'ItemList','itemListElement':[{'@type':'ListItem','position':i+1,'url':BASE+attr(card,'href')} for i,card in enumerate(entries)]}},{'@type':'BreadcrumbList','itemListElement':[{'@type':'ListItem','position':1,'name':'꿀픽온','item':BASE+'/'},{'@type':'ListItem','position':2,'name':title,'item':BASE+path(cat,1)}]+([{'@type':'ListItem','position':3,'name':str(page)+'페이지','item':url}] if page>1 else [])}]}
 h=h.replace('</head>','<script type="application/ld+json">'+json.dumps(data,ensure_ascii=False)+'</script>\n</head>')
 if cat=='tools':h=h.replace('</head>','<link rel="stylesheet" href="/assets/tool-groups.css?v=47">\n</head>')
 return h
def pagination(cat,page,total):
 if total<2:return ''
 links=[]
 for p in range(1,total+1):
  active=' is-current' if p==page else ''
  links.append(f'<a class="v22-page-link{active}" href="{path(cat,p)}"'+(' aria-current="page"' if p==page else '')+f' aria-label="{p} 페이지">{p}</a>')
 return '<nav class="v22-pagination" aria-label="카테고리 페이지 선택">'+''.join(links)+'</nav>'
dest=R/'category';dest.mkdir(exist_ok=True)
for old in dest.glob('*.html'):
 if re.fullmatch(r'(welfare|tax|work|life|tools)(-\d+)?\.html',old.name):old.unlink()
paths=[]
for cat,(title,desc) in CATS.items():
 page_title='생활경제 혜택 계산기' if cat=='tools' else title
 matching=[a for a in guides if attr(a,'data-cat')==cat]
 related=[a for a in tools if cat in attr(a,'data-cats').split()]
 count=1 if cat=='tools' else max(1,math.ceil(len(matching)/6))
 for page in range(1,count+1):
  cards=matching[(page-1)*6:page*6]; url=path(cat,page);paths.append(url)
  extra=''
  if cat=='tools':
   entries=[]
   sections=[];jump=[]
   for g,label in GROUPS.items():
    items=[a for a in tools if attr(a,'data-tool-group')==g]
    if not items:continue
    if g=='utilities':
     # General-purpose calculators first, then specialized comparisons.
     order=['/tools/electricity-calc.html','/tools/appliance-electricity-calc.html','/tools/heating-electricity-calc.html','/tools/ac-electricity-calc.html','/tools/energy-efficiency-calc.html']
     items.sort(key=lambda a:order.index(attr(a,'href')) if attr(a,'href') in order else len(order))
    entries.extend(items)
    # Build the count directly from the actual cards. It is present even without JS.
    total=len({attr(a,'href') for a in items})
    accessible=f'{label} 계산기 {total}개'
    jump.append(f'<a href="#tool-group-{g}" aria-label="{html.escape(accessible,quote=True)}">{html.escape(label)} <span class="kkul-tool-count">{total}</span></a>')
    sections.append(f'<section class="v18-block kkul-tool-group" data-group="{g}" id="tool-group-{g}" aria-labelledby="tool-title-{g}"><h2 class="v18-sec-title" id="tool-title-{g}">{html.escape(label)}</h2><div class="v18-tool-grid">'+''.join(directory_card(a) for a in items)+'</div></section>')
   extra='<div class="kkul-tool-groups"><nav class="kkul-tool-group-nav" aria-label="계산기 분야 바로가기">'+''.join(jump)+'</nav>'+''.join(sections)+'</div>' 
  else:
   entries=cards
   extra='<section class="v18-block" aria-labelledby="category-guide-title"><h2 class="v18-sec-title" id="category-guide-title">생활경제 가이드</h2><div class="v18-guide-grid">'+''.join(cards)+'</div>'+pagination(cat,page,count)+'</section>'
   if related:extra+='<section class="v18-block" aria-labelledby="category-calc-title"><h2 class="v18-sec-title" id="category-calc-title">관련 계산기</h2><div class="v18-tool-grid">'+''.join(related)+'</div></section>'
  crumb=f'<nav class="v26-category-crumb" aria-label="현재 위치"><a href="/">홈</a> <span aria-hidden="true">›</span> '+(f'<a href="{path(cat,1)}">{title}</a> <span aria-hidden="true">›</span> <span aria-current="page">{page}페이지</span>' if page>1 else f'<span aria-current="page">{title}</span>')+'</nav>'
  content='<!DOCTYPE html>\n<html lang="ko">\n'+category_head(cat,page,entries)+'\n<body class="v18-home v21-home v26-category">\n<a class="skip" href="#main">본문으로 바로가기</a>\n'+active_header(cat)+'\n<div class="mobile-backdrop" id="mobile-backdrop" hidden></div>\n<main id="main" class="wrap v18-main">'+crumb+'<header class="v26-category-head" data-category-theme="'+cat+'"><h1>'+page_title+'</h1><p>'+desc+'</p></header>'+extra+'</main>\n'+footer+'\n</body>\n</html>\n'
  (R/url.lstrip('/')).write_text(content)
# Update category URLs in sitemap without fabricating updated article facts.
p=R/'sitemap.xml';ns='http://www.sitemaps.org/schemas/sitemap/0.9';ET.register_namespace('',ns);tree=ET.parse(p);root=tree.getroot()
for n in list(root):
 loc=n.find('{'+ns+'}loc')
 if loc is not None and '/category/' in (loc.text or ''):root.remove(n)
for url in paths:
 e=ET.SubElement(root,'{'+ns+'}url');ET.SubElement(e,'{'+ns+'}loc').text=BASE+url
ET.indent(tree,space='  ');tree.write(p,encoding='utf-8',xml_declaration=True)
print('Built',len(paths),'category pages.')

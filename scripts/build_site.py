#!/usr/bin/env python3
"""Build complete static Pages artifact without modifying source content."""
from pathlib import Path
from urllib.parse import urlsplit, unquote, urljoin
import argparse, datetime, hashlib, html, json, re, shutil, subprocess, sys, xml.etree.ElementTree as ET
from lxml import html as LH

BASE='https://kkulpickon.com'
RETIRED={'/tools/checklist.html'}
CATS={'welfare':'지원금·복지','tax':'세금·환급','work':'월급·퇴직','life':'생활비·절약','tools':'혜택 계산기'}
E=lambda s:html.escape(str(s),quote=True)
DEFAULT_ICON='<svg viewBox="0 0 24 24" focusable="false"><rect x="5" y="3" width="14" height="18" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M8 7h8M8 11h2m4 0h2M8 15h2m4 0h2M8 18h2m4 0h2" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>'
def norm(s):return ' '.join(str(s or '').split())
def node_text(d,x):
    a=d.xpath(x)
    return norm(a[0].text_content()) if a else ''
def first(d,x):
    a=d.xpath(x);return str(a[0]) if a else ''
def meta(d,name):return first(d,f'//meta[@name="{name}" or @property="{name}"]/@content')
def valid_date(s):
    try: return datetime.date.fromisoformat(str(s)[:10]).isoformat()
    except ValueError:return ''
def local(s):
    p=urlsplit(s)
    if p.netloc and p.netloc!='kkulpickon.com':return ''
    return p.path if p.path.startswith('/') else ''
def parse_schema(d):
    for s in d.xpath('//script[@type="application/ld+json"]'):
        data=json.loads(s.text or '{}')
        if isinstance(data,dict) and data.get('@type') in ('Article','BlogPosting','WebPage','SoftwareApplication','WebApplication'):yield data
def require(ok,msg):
    if not ok:raise ValueError(msg)
def entry(p,root,overrides,group_config):
    url='/'+p.relative_to(root).as_posix();d=LH.parse(str(p));o=overrides.get(url,{})
    kind=meta(d,'kkul:kind') or o.get('kind') or ('post' if p.parent.name=='posts' else 'tool')
    require(kind in ('post','tool','checklist'),f'{url}: invalid kind')
    require((kind=='post')==(p.parent.name=='posts'),f'{url}: kind/path mismatch')
    canonical=first(d,'//link[@rel="canonical"]/@href')
    require(canonical==BASE+url,f'{url}: canonical missing or mismatched ({canonical})')
    require(len(d.xpath('//h1'))==1,f'{url}: expected one H1')
    require('noindex' not in meta(d,'robots').lower(),f'{url}: noindex')
    cat=meta(d,'kkul:category') or o.get('category') or first(d,'//a[@aria-current="page" and @data-tab!="all" and @data-tab!="tools"]/@data-tab')
    if not cat:
        crumb=first(d,'//nav[contains(@class,"bs-crumb")]/a[last()]/@href')
        cat=Path(crumb).stem if crumb else ''
    require(cat in CATS and cat!='tools',f'{url}: set <meta name="kkul:category" content="tax"> (welfare/tax/work/life)')
    tool_group=''
    if kind=='tool':
        tool_group=meta(d,'kkul:tool-group') or o.get('tool_group') or group_config['category_defaults'][cat]
        require(tool_group in group_config['groups'],f'{url}: invalid calculator group {tool_group}')

    published=meta(d,'article:published_time') or next((s.get('datePublished','') for s in parse_schema(d) if s.get('datePublished')),'')
    raw_date=meta(d,'kkul:date') or o.get('date') or published
    date=valid_date(raw_date)
    sort_time=''
    if not o or meta(d,'kkul:date'):
        try: sort_time=datetime.datetime.fromisoformat(raw_date.replace('Z','+00:00')).strftime('%H%M%S') if 'T' in raw_date else ''
        except ValueError: pass
    if kind=='post':require(bool(date),f'{url}: publication date missing')
    modified=valid_date(meta(d,'article:modified_time') or next((s.get('dateModified','') for s in parse_schema(d) if s.get('dateModified')),'') or published)
    title=meta(d,'kkul:card-title') or o.get('title') or node_text(d,'//h1')
    summary=meta(d,'kkul:summary') or o.get('summary') or meta(d,'description')
    img=local(meta(d,'kkul:image') or o.get('image') or meta(d,'og:image'))
    require(bool(title and summary and img and (root/img.lstrip('/')).is_file()),f'{url}: card title/summary/image missing: {img}')
    alt=meta(d,'kkul:alt') or o.get('alt') or first(d,f'//img[@src="{img}"]/@alt') or title+' 대표 이미지'
    tags=meta(d,'kkul:keywords') or o.get('tags') or meta(d,'keywords')
    if isinstance(tags,str):tags=re.split(r'[,;\s]+',tags)
    tags=list(dict.fromkeys(x.strip() for x in tags if x.strip()))
    if not tags:tags=[x for x in re.findall(r'[가-힣]{2,}|[A-Za-z]{3,}',title) if x not in ('계산기','얼마','방법','조건','기준','확인')]
    search=norm(' '.join([o.get('search',''),title,summary,' '.join(tags)]))
    # New articles can declare specific existing destinations in their own head.
    raw_related=meta(d,'kkul:related')
    declared_related=[u.strip() for u in raw_related.split(',') if u.strip()] if raw_related else o.get('related',[])
    return {'url':url,'kind':kind,'category':cat,'tool_group':tool_group,'date':date,'sort_time':sort_time,'modified':modified,'rank':o.get('rank',-1),'title':title,'link_title':o.get('link_title',title) if not meta(d,'kkul:card-title') else title,'summary':summary,'image':img,'alt':alt,'tags':tags,'search':search,'icon':o.get('icon',DEFAULT_ICON),'related':declared_related}
def guidesort(x):return (-int(x['date'].replace('-','') or '0'),-int(x['sort_time'] or '0'),x['rank'],x['url'])
def toolsort(x):return (0 if x['rank']<0 else 1,-int(x['date'].replace('-','') or '0'),x['rank'],x['url'])
def guide(e):
    label=f'<span class="tag v21-guide-label {E(e["category"])}">{E(CATS[e["category"]])}</span>'
    return f'<a class="v18-guide-card" href="{E(e["url"])}" data-cat="{E(e["category"])}" data-date="{E(e["date"])}" data-search="{E(e["search"])}" title="{E(e["link_title"])}"> <span class="v18-guide-thumb"><img src="{E(e["image"])}" alt="{E(e["alt"])}" width="128" height="72" loading="lazy" decoding="async"></span> <span class="v18-guide-body">{label} <strong>{E(e["title"])}</strong> <span class="v21-guide-summary">{E(e["summary"])}</span></span></a>'
def tool(e):
    return f'<a class="v18-tool-card" href="{E(e["url"])}" data-tool="{E(e["title"])}" data-cats="{E(e["category"])}" data-tool-group="{E(e["tool_group"])}" data-search="{E(e["search"])}"><span class="v18-tool-ico" aria-hidden="true">{e["icon"]}</span> <span class="v18-tool-body"><strong>{E(e["title"])}</strong> <span>{E(e["summary"])}</span></span> <span class="v18-arrow" aria-hidden="true">→</span></a>'
def swap_grid(src,cls,items):
    pattern=rf'(<div class="{re.escape(cls)}"[^>]*>).*?(</div>)'
    out,n=re.subn(pattern,lambda m:m[1]+'\n'+'\n'.join(items)+'\n'+m[2],src,count=1,flags=re.S)
    require(n==1,f'Homepage grid not found: {cls}')
    return out
def tokens(s):return set(re.findall(r'[가-힣]{2,}|[a-zA-Z]{3,}',s.lower()))
# Topic-specific relations rather than category-wide traffic loops.
GENERIC_RELATION_TERMS={'환급','혜택','할인','생활비','지원금','가구','복지','연금','보험','절세','등록','세금','소득','소득세','월급','금액','기준','계산','계산기','방법','조건','확인','신청','지원','예상','비교','얼마','수령액','실수령액','정보','지급','2026','2027'}
def shared_topics(a,b):
    common=(set(a['tags'])&set(b['tags']))-GENERIC_RELATION_TERMS
    titles=(tokens(a['title'])&tokens(b['title']))-GENERIC_RELATION_TERMS
    return common,titles
def score(a,b):
    common,titles=shared_topics(a,b)
    return 12*len(common)+2*len(titles)
def validate_relation_config(entries,curated):
    urls={e['url']:e for e in entries if e['kind']!='checklist'}
    require(not (set(curated)-set(urls)),'Related-links config contains a missing source URL')
    for source,targets in list(curated.items())+[(e['url'],e['related']) for e in entries if e['related']]:
        require(isinstance(targets,list) and all(isinstance(u,str) for u in targets),f'{source}: related must be a URL list')
        require(len(targets)<=4 and len(set(targets))==len(targets),f'{source}: related must have 0–4 distinct URLs')
        require(source not in targets and set(targets)<=set(urls),f'{source}: related contains missing/self URL')
        require(sum(urls[u]['kind']=='tool' for u in targets)<=1,f'{source}: use at most one related calculator card')
def related(e,all_entries,curated):
    options={x['url']:x for x in all_entries if x['url']!=e['url'] and x['kind']!='checklist'}
    selected=[]
    def add(u):
        x=options.get(u)
        if x and len(selected)<4 and x not in selected and (x['kind']!='tool' or not any(t['kind']=='tool' for t in selected)):
            selected.append(x)
    # Explicit page metadata takes precedence; otherwise use the reviewed shortlist.
    for u in e['related'] or curated.get(e['url'],[]):add(u)
    # A newly authored post can request a reciprocal relation.
    for x in sorted(options.values(),key=guidesort):
        if e['url'] in x['related']:add(x['url'])
    # Old curated pages may gain genuinely relevant new pages, not arbitrary fillers.
    automatic=[x for x in options.values() if e['url'] not in curated or x['url'] not in curated]
    for x in sorted(automatic,key=lambda x:(-score(e,x),guidesort(x))):
        common,titles=shared_topics(e,x)
        if common or len(titles)>=2:add(x['url'])
    return selected
def rc(x):
    cat='tools' if x['kind']!='post' else x['category']
    return f'<a class="related-card" href="{E(x["url"])}" data-kkul-link-position="related"><div class="rc-thumb"><img src="{E(x["image"])}" alt="{E(x["alt"])}" width="800" height="450" loading="lazy" decoding="async"></div><div class="rc-body"><span class="tag {cat}">{CATS[cat]}</span><h3>{E(x["title"])}</h3><p>{E(x["summary"])}</p></div></a>'
def add_related(p,e,entries,curated):
    src=p.read_text(); picks=related(e,entries,curated)
    # A marker makes rebuilding idempotent for calculator pages and newly registered posts.
    block=f'<h2 id="related" class="related-head">함께 보면 좋은 정보</h2>\n<div class="related-cards">\n'+'\n'.join(rc(x) for x in picks)+'\n</div>'
    # Match known exact related-card grid boundaries, never the article body or calculator logic.
    marker=re.compile(r'<!-- kkul-related-start -->.*?<!-- kkul-related-end -->',re.S)
    marked='<!-- kkul-related-start -->\n'+(block if picks else '')+'\n<!-- kkul-related-end -->'
    if marker.search(src):src=marker.sub(lambda _:marked,src,count=1)
    else:
        old=re.compile(r'<h2\b[^>]*class="[^"]*\brelated-head\b[^"]*"[^>]*>.*?</h2>\s*<div class="related-cards">.*?</a>\s*</div>',re.S)
        if old.search(src):src=old.sub(lambda _:marked,src,count=1)
        elif e['kind']=='post':
            require('</article>' in src,f'{e["url"]}: article closing tag missing')
            back=re.search(r'<a class="back bottom"[^>]*>',src)
            if back:src=src[:back.start()]+marked+'\n'+src[back.start():]
            else:src=src.replace('</article>',marked+'\n</article>',1)
        elif picks:
            # Keep existing calculator inputs, result, pills and help in position; add a separate section before main ends.
            require('</main>' in src,f'{e["url"]}: main closing tag missing')
            src=src.replace('</main>','<section class="v18-col v18-slim tool-sheet kkul-auto-related" aria-label="함께 보면 좋은 정보">\n'+marked+'\n</section>\n</main>',1)
    p.write_text(src)
    return [x['url'] for x in picks]
def copy_site(root,out):
    require(out!=root and out.name.startswith('_'), 'Use a separate output directory with a name starting with _ (e.g. _site)')
    if out.exists():shutil.rmtree(out)
    out.mkdir(parents=True)
    for n in ('assets','images','posts','tools'):
        if (root/n).is_dir():shutil.copytree(root/n,out/n)
    for p in root.iterdir():
        if p.is_file() and (p.suffix.lower() in ('.html','.png','.webp','.ico','.svg','.jpg','.jpeg','.txt','.xml') or p.name in ('CNAME','.nojekyll')):
            shutil.copy2(p,out/p.name)
    (out/'.nojekyll').touch()
def sitemap(out,entries):
    p=out/'sitemap.xml';ns='http://www.sitemaps.org/schemas/sitemap/0.9';ET.register_namespace('',ns)
    tree=ET.parse(p);rt=tree.getroot()
    for n in list(rt):
        if n.findtext('{'+ns+'}loc') in {BASE+u for u in RETIRED}:rt.remove(n)
    locs={x.findtext('{'+ns+'}loc'):x for x in rt}
    for e in entries:
        u=BASE+e['url'];n=locs.get(u)
        if n is None:n=ET.SubElement(rt,'{'+ns+'}url');ET.SubElement(n,'{'+ns+'}loc').text=u
        date=e['modified'] or e['date']
        if date:
            l=n.find('{'+ns+'}lastmod')
            if l is None:l=ET.SubElement(n,'{'+ns+'}lastmod')
            # No today's date from a build; use author-supplied article metadata, retain newer recorded dates.
            l.text=max(l.text or '',date)
    ET.indent(tree,space='  ');tree.write(p,encoding='utf-8',xml_declaration=True)
# Version only the shared calculator UI assets, using their actual bytes. This
# updates generated Pages HTML without changing source-page URLs or the assets.
CALCULATOR_UI_ASSETS=('/assets/v18.css','/assets/v18.js','/assets/tool-groups.css','/assets/site.js')
CALCULATOR_RESULT_ASSETS=('/assets/calculator-results.js','/assets/electricity-calc.js','/assets/appliance-electricity-calc.js')
def calculator_asset_versions(out):
    return {u:hashlib.sha256((out/u.lstrip('/')).read_bytes()).hexdigest()[:12] for u in CALCULATOR_UI_ASSETS+CALCULATOR_RESULT_ASSETS}
def refresh_calculator_asset_refs(out):
    versions=calculator_asset_versions(out)
    pattern=re.compile(r'(\b(?:href|src)=")(/assets/(?:v18\.css|v18\.js|tool-groups\.css|site\.js|calculator-results\.js|electricity-calc\.js|appliance-electricity-calc\.js))(?:\?v=[^"]*)?(")')
    for p in out.rglob('*.html'):
        src=p.read_text()
        updated=pattern.sub(lambda m:m[1]+m[2]+'?v='+versions[m[2]]+m[3],src)
        if updated!=src:p.write_text(updated)
# Keep the source HTML stable and ensure clients get the changed subpage CSS.
def article_asset_version(out):
    return hashlib.sha256((out/'assets/subpages-v26.css').read_bytes()).hexdigest()[:12]
def refresh_article_asset_refs(out):
    version=article_asset_version(out)
    pattern=re.compile(r'(\bhref=")(/assets/subpages-v26\.css)(?:\?v=[^"]*)?(")')
    for p in out.rglob('*.html'):
        src=p.read_text()
        updated=pattern.sub(lambda m:m[1]+m[2]+'?v='+version+m[3],src)
        if updated!=src:p.write_text(updated)
# Keep the shared category label consistent even in legacy source pages.
# Do not alter article bodies, individual tool titles, internal URLs or dates.
def sync_calculator_category_label(out):
    menu=re.compile(r'(<a\b[^>]*\bhref="/category/tools\.html"[^>]*>)계산기(</a>)')
    crumb=re.compile(r'("name"\s*:\s*")계산기("\s*,\s*"item"\s*:\s*"https://kkulpickon\.com/category/tools\.html")')
    for p in out.rglob('*.html'):
        src=p.read_text()
        updated=menu.sub(lambda m:m[1]+CATS['tools']+m[2],src)
        updated=crumb.sub(lambda m:m[1]+CATS['tools']+m[2],updated)
        updated=updated.replace('<span class="tag tools">계산기</span>','<span class="tag tools">'+CATS['tools']+'</span>')
        if updated!=src:p.write_text(updated)
def validate(root,out,entries,relations):
    urls={x['url'] for x in entries}
    home=LH.parse(str(out/'index.html'))
    cards=home.xpath('//a[contains(@class,"v18-guide-card")]')
    expected_posts={x['url']:x['category'] for x in entries if x['kind']=='post'}
    assert len(cards)==len(expected_posts)
    assert {a.get('href') for a in cards}==set(expected_posts)
    for a in cards:
        cat=expected_posts[a.get('href')]
        assert a.get('data-cat')==cat
        body=a.xpath('./span[@class="v18-guide-body"]')[0]
        label=body.xpath('./span[contains(concat(" ",normalize-space(@class)," ")," v21-guide-label ")]')
        assert len(label)==1 and body[0] is label[0] and body[1].tag=='strong',a.get('href')
        assert label[0].get('class').split()==['tag','v21-guide-label',cat]
        assert label[0].text_content()==CATS[cat]
    home_version=hashlib.sha256((out/'assets/home-v21.css').read_bytes()).hexdigest()[:12]
    assert '/assets/home-v21.css?v='+home_version in home.xpath('//link[@rel="stylesheet"]/@href')
    assert len(home.xpath('//span[contains(concat(" ",normalize-space(@class)," ")," v21-guide-label ")]'))==len(cards)
    assert {a.get('href') for a in home.xpath('//a[contains(@class,"v18-tool-card")]')}=={x['url'] for x in entries if x['kind']=='tool'}
    all_tools=LH.parse(str(out/'category/tools.html'))
    assert node_text(all_tools,'//h1')=='혜택 계산기'
    assert node_text(all_tools,'//title')=='혜택 계산기 | 꿀픽온'
    assert meta(all_tools,'og:title')==node_text(all_tools,'//title')
    assert meta(all_tools,'twitter:title')==node_text(all_tools,'//title')
    assert node_text(all_tools,'//nav[@class="v26-category-crumb"]/span[@aria-current="page"]')==CATS['tools']
    assert node_text(home,'//*[@id="calc-title"]')=='알아두면 유용한 계산기'
    for page in out.rglob('*.html'):
        page_doc=LH.parse(str(page))
        for link in page_doc.xpath('//a[@href="/category/tools.html" and @data-tab="tools"]'):
            assert norm(link.text_content())==CATS['tools'],page
        for label in page_doc.xpath('//span[@class="tag tools"]'):
            assert norm(label.text_content())==CATS['tools'],page
    grouped=all_tools.xpath('//section[contains(@class,"kkul-tool-group")]//a[contains(@class,"v18-tool-card")]')
    expected={e['url']:e['tool_group'] for e in entries if e['kind']=='tool'}
    assert len(grouped)==len(expected)
    assert {a.get('href'):a.get('data-tool-group') for a in grouped}==expected
    assert all(a.xpath('ancestor::section[contains(@class,"kkul-tool-group")]/@data-group')==[expected[a.get('href')]] for a in grouped)
    # Check static counts against the true set of generated calculator cards.
    totals={}
    for group in expected.values():totals[group]=totals.get(group,0)+1
    nav=all_tools.xpath('//nav[contains(concat(" ",normalize-space(@class)," ")," kkul-tool-group-nav ")]/a')
    assert len(nav)==len(totals),'Calculator group shortcut missing or duplicated'
    seen=set()
    for link in nav:
        href=link.get('href','')
        assert href.startswith('#tool-group-'),href
        group=href[len('#tool-group-'):]
        assert group in totals and group not in seen,href
        seen.add(group)
        assert link.xpath('./span[@class="kkul-tool-count"]/text()')==[str(totals[group])],(group,totals[group])
        assert link.xpath('count(./span[@class="kkul-tool-count"])')==1
    assert seen==set(totals)
    versions=calculator_asset_versions(out)
    for u in CALCULATOR_UI_ASSETS:
        assert u+'?v='+versions[u] in all_tools.xpath('//@href|//@src'),('missing versioned asset',u)
    assert not all_tools.xpath('//a[@href="/tools/checklist.html"]')
    cat_urls=set()
    for p in (out/'category').glob('*.html'):
        d=LH.parse(str(p));cards=d.xpath('//a[contains(@class,"v18-guide-card")]')
        assert not d.xpath('//*[contains(concat(" ",normalize-space(@class)," ")," v21-guide-label ")]'),p
        if not p.name.startswith('tools'):
            assert len(cards)<=6,p
            cat_urls.update(a.get('href') for a in cards)
    assert cat_urls=={x['url'] for x in entries if x['kind']=='post'}
    ns={'s':'http://www.sitemaps.org/schemas/sitemap/0.9'}
    urls_xml={x.text for x in ET.parse(out/'sitemap.xml').findall('.//s:loc',ns)}
    assert {BASE+u for u in urls}<=urls_xml
    assert not ({BASE+u for u in RETIRED}&urls_xml)
    assert all((out/unquote(urlsplit(u).path).lstrip('/')).exists() for u in urls_xml), 'Missing sitemap target'
    for p in [out/'index.html',*list((out/'category').glob('*.html')),*[out/u.lstrip('/') for u in urls]]:
        d=LH.parse(str(p))
        assert len(d.xpath('//h1'))==1,p
        for s in d.xpath('//script[@type="application/ld+json"]'):json.loads(s.text or '{}')
        assert not any(v in RETIRED for v in d.xpath('//@href')),(p,'retired checklist link')
        for v in d.xpath('//@href|//@src'):
            path=local(v)
            if path and path!='/':
                assert (out/unquote(path).lstrip('/')).exists(),(p,path)
        if p.parent.name in ('posts','tools'):
            cards=d.xpath('//div[@class="related-cards"]/a')
            u='/'+p.relative_to(out).as_posix()
            assert 0<=len(cards)<=4,(p,len(cards))
            assert [x.get('href') for x in cards]==relations[u],p
            assert len(set(relations[u]))==len(cards) and u not in relations[u],p
            assert sum(x.get('href','').startswith('/tools/') for x in cards)<=1,p
            assert first(d,'//link[@rel="canonical"]/@href')==BASE+u,p
            styles=d.xpath('//link[@rel="stylesheet"]/@href')
            for style in styles:
                if style.startswith('/assets/subpages-v26.css'):
                    assert style=='/assets/subpages-v26.css?v='+article_asset_version(out),p
            lead=d.xpath('//aside[contains(concat(" ",normalize-space(@class)," ")," bs-cta--lead ")]')
            assert len(lead)<=1,p
            if lead:
                previous=lead[0].xpath('preceding-sibling::*[1]')
                expected_previous='bs-summary' if p.parent.name=='posts' else 'v18-calc-head'
                assert len(previous)==1 and expected_previous in previous[0].get('class','').split(),p
            if p.parent.name=='tools':
                guidance=d.xpath('//aside[contains(concat(" ",normalize-space(@class)," ")," kkul-calc-cta ")]')
                assert len(guidance)<=1,(p,'duplicate calculator guidance')
                assert not lead,(p,'calculator guidance belongs after its result')
                for asset in CALCULATOR_RESULT_ASSETS:
                    refs=[r for r in d.xpath('//script/@src') if r.split('?')[0]==asset]
                    if refs:assert refs==[asset+'?v='+versions[asset]],(p,asset)
                if guidance:
                    assert d.xpath('//*[@data-kkul-result-kind]'),(p,'missing result identity')
                    assert d.xpath('//script[starts-with(@src,"/assets/calculator-results.js?")]/following-sibling::script[starts-with(@src,"/assets/v18.js?")]'),p
                assert not d.xpath('//a[contains(concat(" ",normalize-space(@class)," ")," v18-detail-link ")]'),(p,'legacy calculator button')
                for a in d.xpath('//a[@href="#el-criteria"]'):
                    assert a.get('data-google-vignette')=='false' and d.xpath('//*[@id="el-criteria"]'),p
                for card in guidance:
                    btn=card.xpath('./a[@class="bs-cta-btn"]')
                    assert len(btn)==1 and len(card.xpath('./p/span[@class="bs-cta-emphasis"]'))==1,p
                    btn=btn[0];label=norm(btn.text_content());href=btn.get('href','')
                    assert 8<=len(label)<=15 and not any(x in label for x in ('→','↗','↓','›')), (p,label)
                    if 'bs-cta--lead' in card.get('class','').split():
                        assert btn.get('data-kkul-link-position')=='calculator-lead',p
                        following=card.xpath('following-sibling::*[1]')
                        assert len(following)==1 and 'v18-input-card' in following[0].get('class','').split(),p
                    else:
                        assert btn.get('data-kkul-link-position')=='calculator-result',p
                        assert 'calc-result-card' in card.getparent().get('class','').split(),p
                    if href.startswith('#'):
                        assert d.xpath('//*[@id=$id]',id=unquote(href[1:])),(p,href)
                        assert btn.get('data-google-vignette')=='false',p
                    else:
                        assert local(urljoin(BASE+u,href)) in urls,(p,href)
            for a in d.xpath('//a[@data-kkul-link-position="article-lead" or @data-kkul-link-position="article-mid"]'):
                href=a.get('href','')
                assert norm(a.text_content()) and href,p
                if href.startswith('#'):
                    assert d.xpath('//*[@id=$id]',id=unquote(href[1:])),(p,href)
                    assert a.get('data-google-vignette')=='false'
                elif href.startswith('/'):
                    assert href in urls,(p,href)
                else:
                    # Editorially verified official external service links are allowed.
                    # Never fetch external pages during an otherwise deterministic build.
                    target=urlsplit(href)
                    assert target.scheme=='https' and target.hostname and target.hostname!='kkulpickon.com' and not target.username and not target.password,(p,href)
            for card in d.xpath('//aside[contains(concat(" ",normalize-space(@class)," ")," bs-cta ")]'):
                assert len(card.xpath('./a[contains(concat(" ",normalize-space(@class)," ")," bs-cta-btn ")]'))==1,p
                previous=card.getprevious()
                assert previous is None or 'bs-cta' not in previous.get('class','').split(),(p,'adjacent action cards')
            for a in d.xpath('//nav[contains(concat(" ",normalize-space(@class)," ")," bs-toc ")]//a[starts-with(@href,"#")]'):
                assert d.xpath('//*[@id=$id]',id=unquote(a.get('href')[1:])),(p,a.get('href'))
    # The index is generated from the current catalog on every build. A previously
    # uploaded static index is allowed to change, but all real assets stay intact.
    generated_index=out/'assets/content-index.json'
    data=json.loads(generated_index.read_text(encoding='utf-8'))
    expected=[{k:v for k,v in e.items() if k not in ('icon','related')} for e in
              sorted([e for e in entries if e['kind']=='post'],key=guidesort)+
              sorted([e for e in entries if e['kind']=='tool'],key=toolsort)+
              [e for e in entries if e['kind']=='checklist']]
    assert data==expected,'Generated search index differs from current catalog'
    for folder in ('assets','images'):
        for p in (root/folder).rglob('*'):
            if p.is_file() and p.relative_to(root).as_posix()!='assets/content-index.json':
                assert p.read_bytes()==(out/p.relative_to(root)).read_bytes(),p
def sync_adsense_verification(out):
    """Propagate the homepage's ownership meta only; never insert ad scripts."""
    tags=LH.parse(str(out/'index.html')).xpath('//head/meta[@name="google-adsense-account"]/@content')
    if not tags:
        return
    require(len(tags)==1 and re.fullmatch(r'ca-pub-[0-9]{16}',tags[0]),
            'Invalid or duplicate AdSense account verification meta')
    account=tags[0]
    ads=out/'ads.txt'
    expected=f'google.com, {account.removeprefix("ca-")}, DIRECT, f08c47fec0942fa0'
    require(ads.is_file() and expected in [line.strip() for line in ads.read_text().splitlines()],
            'ads.txt must include the matching Google publisher ID')
    for p in sorted(out.rglob('*.html')):
        values=LH.parse(str(p)).xpath('//head/meta[@name="google-adsense-account"]/@content')
        if values:
            require(values==[account],f'{p}: conflicting or duplicate AdSense account meta')
        else:
            source=p.read_text()
            source,n=re.subn(r'(<head(?:\s[^>]*)?>)',lambda m:m[0]+'\n<meta name="google-adsense-account" content="'+account+'">',source,count=1,flags=re.I)
            require(n==1,f'{p}: missing HTML head')
            p.write_text(source)
        require(LH.parse(str(p)).xpath('//head/meta[@name="google-adsense-account"]/@content')==[account],
                f'{p}: invalid ownership meta')
def main():
    ap=argparse.ArgumentParser();ap.add_argument('--root',type=Path,default=Path(__file__).resolve().parents[1]);ap.add_argument('--output',type=Path,default=Path('_site'));args=ap.parse_args()
    root=args.root.resolve();out=args.output.resolve()
    require(root!=out and out not in root.parents,'Output must not overwrite source/ancestor')
    config=json.loads((root/'content/catalog.json').read_text())
    overrides=config['entries'];paths=sorted([*root.glob('posts/*.html'),*root.glob('tools/*.html')])
    group_config=json.loads((root/'content/tool-groups.json').read_text())
    entries=[entry(p,root,overrides,group_config) for p in paths if '/'+p.relative_to(root).as_posix() not in RETIRED]
    missing=set(overrides)-{x['url'] for x in entries};require(not missing,f'Previously registered content missing: {missing}')
    relation_config=json.loads((root/'content/related-links.json').read_text())
    curated=relation_config['entries']
    require(relation_config['version']==1 and isinstance(curated,dict),'Invalid related-links config')
    validate_relation_config(entries,curated)
    posts=sorted([x for x in entries if x['kind']=='post'],key=guidesort)
    tools=sorted([x for x in entries if x['kind']=='tool'],key=toolsort)
    copy_site(root,out)
    (out/'assets/content-index.json').write_text(json.dumps([{k:v for k,v in e.items() if k not in ('icon','related')} for e in posts+tools+[x for x in entries if x['kind']=='checklist']],ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    p=out/'index.html';src=p.read_text()
    src=swap_grid(src,'v18-guide-grid',[guide(x) for x in posts]);src=swap_grid(src,'v18-tool-grid',[tool(x) for x in tools]);p.write_text(src)
    shutil.copy2(root/'build-categories.py',out/'build-categories.py')
    (out/'content').mkdir(exist_ok=True)
    shutil.copy2(root/'content/tool-groups.json',out/'content/tool-groups.json')
    # Existing V44 category renderer retains exactly the existing visual style, and adds page 2+ as required.
    subprocess.run([sys.executable,str(out/'build-categories.py')],check=True)
    (out/'build-categories.py').unlink()
    # Version the updated home stylesheet by its bytes; category pages retain
    # their own stylesheet reference and layout.
    home_version=hashlib.sha256((out/'assets/home-v21.css').read_bytes()).hexdigest()[:12]
    p=out/'index.html'
    src,n=re.subn(r'(/assets/home-v21\.css)(?:\?v=[^"]*)?(?=")',lambda m:m[1]+'?v='+home_version,p.read_text(),count=1)
    require(n==1,'Homepage stylesheet reference missing')
    p.write_text(src)
    shutil.rmtree(out/'content')
    relations={x['url']:add_related(out/x['url'].lstrip('/'),x,entries,curated) for x in entries}
    sitemap(out,entries)
    sync_calculator_category_label(out)
    refresh_calculator_asset_refs(out)
    refresh_article_asset_refs(out)
    sync_adsense_verification(out)
    validate(root,out,entries,relations)
    report={'posts':len(posts),'calculators':len(tools),'checklists':sum(x['kind']=='checklist' for x in entries),'category_pages':len(list((out/'category').glob('*.html'))),'related':relations}
    print(json.dumps(report,ensure_ascii=False,indent=2))
if __name__=='__main__':main()

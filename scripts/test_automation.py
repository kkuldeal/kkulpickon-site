#!/usr/bin/env python3
"""Exercise future additions on a temporary copy; never publish test fixtures."""
from pathlib import Path
from tempfile import TemporaryDirectory
from lxml import html
from subprocess import run
from collections import Counter
import shutil, re, sys, json, xml.etree.ElementTree as ET
ROOT=Path(__file__).resolve().parents[1]
def extract(p,x):return html.parse(str(p)).xpath(x)
with TemporaryDirectory() as tmp:
    root=Path(tmp)/'source'; shutil.copytree(ROOT,root,ignore=shutil.ignore_patterns('_site','.git','__pycache__'))
    # Read the generated directory rather than assuming a group remains empty forever.
    initial=Path(tmp)/'_initial'
    run([sys.executable,str(root/'scripts/build_site.py'),'--output',str(initial)],check=True,stdout=-1)
    curated=json.loads((root/'content/related-links.json').read_text())['entries']
    available={ '/'+p.relative_to(root).as_posix() for folder in ('posts','tools') for p in (root/folder).glob('*.html') }
    for source,picks in curated.items():
        assert source in available and set(picks)<=available
        actual=extract(initial/source[1:],'//div[@class="related-cards"]/a/@href')
        assert actual[:len(picks)]==picks,(source,actual)
        assert len(actual)<=4 and source not in actual
    for name in ('heater-electricity-cost','car-tax-annual-prepayment-2027','basic-pension-2027','severance-pay-guide','unemployment-benefit-2027','national-pension-unemployment-credit-2027','health-insurance-after-resignation','health-insurance-dependent-90-days','median-income-2027','housing-benefit-rent-2027','monthly-rent-tax-credit'):
        page=initial/'posts'/f'{name}.html'
        assert len(extract(page,'//aside[contains(@class,"bs-cta--lead")]'))==1
        assert extract(page,'//aside[contains(@class,"bs-cta--lead")]/preceding-sibling::*[1]/@class')==['bs-summary']
    assert not extract(initial/'posts/modu-card-2027.html','//a[@class="bs-cta-btn" and @href="/posts/child-allowance-2027.html"]')
    assert not extract(initial/'posts/scaling-insurance-2026.html','//a[@class="bs-cta-btn" and @href="/tools/salary-2027-calc.html"]')
    # V70: current articles have valid TOCs, concise single CTA buttons and explicit
    # same-page exclusions. Official outbound CTA URLs are allowed by the builder.
    for page in sorted((initial/'posts').glob('*.html')):
        d=html.parse(str(page))
        assert len(d.xpath('//nav[contains(concat(" ",normalize-space(@class)," ")," bs-toc ")]'))==1,page
        for a in d.xpath('//a[@class="bs-cta-btn"]'):
            label=' '.join(a.text_content().split())
            assert 0<len(label)<=15 and not any(x in label for x in ('→','↗','↓','›')), (page,label)
            assert a.get('data-kkul-link-position') in ('article-lead','article-mid'),page
            if a.get('href').startswith('#'):
                assert a.get('data-google-vignette')=='false',page
        assert len(d.xpath('//aside[contains(@class,"bs-cta--lead")]'))<=1,page
    assert extract(initial/'posts/modu-card-2027.html','//a[@class="bs-cta-btn"]/@href')==['https://korea-pass.kr/']
    assert extract(initial/'posts/scaling-insurance-2026.html','//a[@class="bs-cta-btn"]/@href')==['https://www.nhis.or.kr/static/html/wbma/c/wbmac0218.html']
    initial_dir=initial/'category/tools.html' 
    initial_counts=Counter(extract(initial_dir,'//section[contains(@class,"kkul-tool-group")]//a[@class="v18-tool-card"]/@data-tool-group'))
    config=json.loads((root/'content/tool-groups.json').read_text())
    fixture_group=next((g for g in config['groups'] if not initial_counts[g]),'utilities')
    before=Counter(extract(root/'index.html','//a[@class="v18-guide-card"]/@data-cat'))
    n=max(1,7-before['work'])
    urls=[]
    for i in range(n):
        src=root/'posts/two-part-time-jobs-social-insurance.html';name=f'v45-test-article-{i}.html'
        data=src.read_text().replace(src.name,name)
        data=data.replace('</head>',f'<meta name="kkul:date" content="2028-01-01T09:0{i}:00+09:00"><meta name="kkul:card-title" content="테스트 알바 4대보험 {i}"><meta name="kkul:category" content="work"><meta name="kkul:keywords" content="알바,4대보험,월급,국민연금,건강보험,고용보험,근로시간"><meta name="kkul:related" content="/posts/two-part-time-jobs-social-insurance.html,/tools/salary-2027-calc.html"></head>',1)
        (root/'posts'/name).write_text(data);urls.append('/posts/'+name)
    src=root/'tools/salary-2027-calc.html';name='v45-test-calculator.html';toolurl='/tools/'+name
    data=src.read_text().replace(src.name,name).replace('</head>','<meta name="kkul:kind" content="tool"><meta name="kkul:category" content="work"><meta name="kkul:card-title" content="테스트 급여 계산기"><meta name="kkul:date" content="2028-01-01"><meta name="kkul:keywords" content="알바,4대보험,월급,국민연금,건강보험,고용보험,근로시간"></head>',1)
    # Test a previously empty directory group without changing article-category linkage.
    data=re.sub(r'<meta name="kkul:tool-group" content="[^"]*">','',data)
    data=data.replace('</head>',f'<meta name="kkul:tool-group" content="{fixture_group}"></head>',1)
    (root/'tools'/name).write_text(data)
    # A second new calculator within an already populated group increments its
    # count; the first is in a previously empty group.
    laborname='v57-test-labor-calculator.html';laborurl='/tools/'+laborname
    labor=data.replace(name,laborname).replace(f'content="{fixture_group}"','content="labor"').replace('테스트 급여 계산기','테스트 기존 급여 분야 추가 계산기')
    (root/'tools'/laborname).write_text(labor)
    out=Path(tmp)/'_site' 
    run([sys.executable,str(root/'scripts/build_site.py'),'--output',str(out)],check=True,stdout=-1)
    home=out/'index.html'
    assert extract(home,'//a[@class="v18-guide-card"]/@href')[:n]==list(reversed(urls))
    assert toolurl in extract(home,'//a[@class="v18-tool-card"]/@href')
    assert (out/'category/work-2.html').exists()
    assert len(extract(out/'category/work.html','//a[@class="v18-guide-card"]'))==6
    assert toolurl in extract(out/'category/work.html','//a[@class="v18-tool-card"]/@href')
    fixture_cards=extract(out/'category/tools.html',f'//section[@data-group="{fixture_group}"]//a[@class="v18-tool-card"]/@href')
    assert toolurl in fixture_cards and len(fixture_cards)==initial_counts[fixture_group]+1
    directory=out/'category/tools.html'
    # Directory cards have only a title; homepage metadata and captions stay intact.
    body='//a[@class="v18-tool-card"]/span[@class="v18-tool-body"]'
    assert not extract(directory,body+'/span')
    assert len(extract(directory,body+'/strong'))==len(extract(directory,'//a[@class="v18-tool-card"]'))
    assert extract(home,body+'/span')

    assert not extract(directory,'//a[@href="/tools/checklist.html"]')
    assert extract(directory,f'//nav[contains(@class,"kkul-tool-group-nav")]/a[@href="#tool-group-{fixture_group}"]/span[@class="kkul-tool-count"]/text()')==[str(len(fixture_cards))]
    laborcards=extract(directory,'//section[@data-group="labor"]//a[@class="v18-tool-card"]/@href')
    assert laborurl in laborcards
    assert extract(directory,'//nav[contains(@class,"kkul-tool-group-nav")]/a[@href="#tool-group-labor"]/span[@class="kkul-tool-count"]/text()')==[str(len(laborcards))]
    for g in extract(directory,'//section[contains(@class,"kkul-tool-group")]/@data-group'):
        count=len(extract(directory,f'//section[@data-group="{g}"]//a[@class="v18-tool-card"]/@href'))
        assert extract(directory,f'//nav[contains(@class,"kkul-tool-group-nav")]/a[@href="#tool-group-{g}"]/span[@class="kkul-tool-count"]/text()')==[str(count)]
    for u in urls:
        assert u in extract(home,'//a[@class="v18-guide-card"]/@href')
        assert 1<=len(extract(out/u[1:],'//div[@class="related-cards"]/a'))<=4
        assert extract(out/u[1:],'//div[@class="related-cards"]/a/@href')[:2]==['/posts/two-part-time-jobs-social-insurance.html','/tools/salary-2027-calc.html']

    related=extract(out/'posts/two-part-time-jobs-social-insurance.html','//div[@class="related-cards"]/a/@href')
    assert set(related)&set(urls),related
    locs={x.text for x in ET.parse(out/'sitemap.xml').findall('.//{http://www.sitemaps.org/schemas/sitemap/0.9}loc')}
    assert all('https://kkulpickon.com'+u in locs for u in urls+[toolurl,'/category/work-2.html'])
    assert 'https://kkulpickon.com/tools/checklist.html' not in locs
    # A second build must produce identical content.
    first={p.relative_to(out):p.read_bytes() for p in out.rglob('*') if p.is_file()}
    run([sys.executable,str(root/'scripts/build_site.py'),'--output',str(out)],check=True,stdout=-1)
    assert first=={p.relative_to(out):p.read_bytes() for p in out.rglob('*') if p.is_file()}
    # Deleting the added calculator removes it from the count automatically.
    (root/'tools'/laborname).unlink()
    run([sys.executable,str(root/'scripts/build_site.py'),'--output',str(out)],check=True,stdout=-1)
    assert extract(directory,'//nav[contains(@class,"kkul-tool-group-nav")]/a[@href="#tool-group-labor"]/span[@class="kkul-tool-count"]/text()')==[str(len(laborcards)-1)]
    (root/'tools'/name).unlink()
    run([sys.executable,str(root/'scripts/build_site.py'),'--output',str(out)],check=True,stdout=-1)
    if initial_counts[fixture_group]:
        assert extract(directory,f'//nav[contains(@class,"kkul-tool-group-nav")]/a[@href="#tool-group-{fixture_group}"]/span[@class="kkul-tool-count"]/text()')==[str(initial_counts[fixture_group])]
    else:
        assert not extract(directory,f'//section[@data-group="{fixture_group}"]')
        assert not extract(directory,f'//nav[contains(@class,"kkul-tool-group-nav")]/a[@href="#tool-group-{fixture_group}"]')
    print(f'PASS: {n} new articles + 2 calculators, new/existing groups, automatic counts and decrement, latest order, page 2, related links, sitemap, deterministic rebuild.')

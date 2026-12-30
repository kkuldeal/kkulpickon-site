#!/usr/bin/env python3
"""Exercise future additions on a temporary copy; never publish test fixtures."""
from pathlib import Path
from tempfile import TemporaryDirectory
from lxml import html
from subprocess import run
from collections import Counter
import shutil, re, sys, xml.etree.ElementTree as ET
ROOT=Path(__file__).resolve().parents[1]
def extract(p,x):return html.parse(str(p)).xpath(x)
with TemporaryDirectory() as tmp:
    root=Path(tmp)/'source'; shutil.copytree(ROOT,root,ignore=shutil.ignore_patterns('_site','.git','__pycache__'))
    before=Counter(extract(root/'index.html','//a[@class="v18-guide-card"]/@data-cat'))
    n=max(1,7-before['work'])
    urls=[]
    for i in range(n):
        src=root/'posts/two-part-time-jobs-social-insurance.html';name=f'v45-test-article-{i}.html'
        data=src.read_text().replace(src.name,name)
        data=data.replace('</head>',f'<meta name="kkul:date" content="2028-01-01T09:0{i}:00+09:00"><meta name="kkul:card-title" content="테스트 알바 4대보험 {i}"><meta name="kkul:category" content="work"><meta name="kkul:keywords" content="알바,4대보험,월급,국민연금,건강보험,고용보험,근로시간"></head>',1)
        (root/'posts'/name).write_text(data);urls.append('/posts/'+name)
    src=root/'tools/salary-2027-calc.html';name='v45-test-calculator.html';toolurl='/tools/'+name
    data=src.read_text().replace(src.name,name).replace('</head>','<meta name="kkul:kind" content="tool"><meta name="kkul:category" content="work"><meta name="kkul:card-title" content="테스트 급여 계산기"><meta name="kkul:date" content="2028-01-01"><meta name="kkul:keywords" content="알바,4대보험,월급,국민연금,건강보험,고용보험,근로시간"></head>',1)
    # Test a previously empty directory group without changing article-category linkage.
    data=re.sub(r'<meta name="kkul:tool-group" content="[^"]*">','',data)
    data=data.replace('</head>','<meta name="kkul:tool-group" content="utilities"></head>',1)
    (root/'tools'/name).write_text(data)
    # A second new calculator within an already populated group increments its
    # count; the first is in a previously empty group.
    laborname='v57-test-labor-calculator.html';laborurl='/tools/'+laborname
    labor=data.replace(name,laborname).replace('content="utilities"','content="labor"').replace('테스트 급여 계산기','테스트 기존 급여 분야 추가 계산기')
    (root/'tools'/laborname).write_text(labor)
    out=Path(tmp)/'_site' 
    run([sys.executable,str(root/'scripts/build_site.py'),'--output',str(out)],check=True,stdout=-1)
    home=out/'index.html'
    assert extract(home,'//a[@class="v18-guide-card"]/@href')[:n]==list(reversed(urls))
    assert toolurl in extract(home,'//a[@class="v18-tool-card"]/@href')
    assert (out/'category/work-2.html').exists()
    assert len(extract(out/'category/work.html','//a[@class="v18-guide-card"]'))==6
    assert toolurl in extract(out/'category/work.html','//a[@class="v18-tool-card"]/@href')
    assert extract(out/'category/tools.html','//section[@data-group="utilities"]//a[@class="v18-tool-card"]/@href')==[toolurl]
    directory=out/'category/tools.html'
    assert not extract(directory,'//a[@href="/tools/checklist.html"]')
    assert extract(directory,'//nav[contains(@class,"kkul-tool-group-nav")]/a[@href="#tool-group-utilities"]/span[@class="kkul-tool-count"]/text()')==['1']
    laborcards=extract(directory,'//section[@data-group="labor"]//a[@class="v18-tool-card"]/@href')
    assert laborurl in laborcards
    assert extract(directory,'//nav[contains(@class,"kkul-tool-group-nav")]/a[@href="#tool-group-labor"]/span[@class="kkul-tool-count"]/text()')==[str(len(laborcards))]
    for g in extract(directory,'//section[contains(@class,"kkul-tool-group")]/@data-group'):
        count=len(extract(directory,f'//section[@data-group="{g}"]//a[@class="v18-tool-card"]/@href'))
        assert extract(directory,f'//nav[contains(@class,"kkul-tool-group-nav")]/a[@href="#tool-group-{g}"]/span[@class="kkul-tool-count"]/text()')==[str(count)]
    for u in urls:
        assert u in extract(home,'//a[@class="v18-guide-card"]/@href')
        assert len(extract(out/u[1:],'//div[@class="related-cards"]/a')) in (2,4)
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
    print(f'PASS: {n} new articles + 2 calculators, new/existing groups, automatic counts and decrement, latest order, page 2, related links, sitemap, deterministic rebuild.')

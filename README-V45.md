# 꿀픽온 V45 자동화

## 최초 1회 설치
1. 기존 저장소 `kkuldeal/kkulpickon-site` main 브랜치의 루트에 ZIP의 내부 파일과 폴더를 같은 경로에 추가·덮어쓰기 합니다. 기존 파일은 삭제하지 않습니다.
2. 루트에 `.github/workflows/kkulpickon-pages.yml`, `scripts/build_site.py`, `scripts/requirements.txt`, `content/catalog.json` 이 있는지 확인합니다. 숨김 폴더가 업로드되지 않았다면 GitHub의 Add file → Create new file로 같은 경로의 파일을 직접 만듭니다.
3. Settings → Pages → Build and deployment → Source 를 **GitHub Actions**로 변경합니다. 기존 Custom domain(kkulpickon.com)은 유지합니다.
4. Actions → 꿀픽온 자동 빌드·배포 → Run workflow → main. 빌드와 배포가 모두 성공(초록 체크)하면 운영 사이트가 자동화 결과로 전환됩니다.
5. 메인, 카테고리, 최근 게시글, 계산기를 열어 확인합니다. 앞으로 main에 신규 파일이 커밋되면 자동 실행됩니다.

## 신규 글과 계산기
글은 `posts/영문-슬러그.html`, 계산기는 `tools/영문-슬러그.html`, 이미지 파일은 `images/`에 넣습니다. 기존 공통 CSS/JS와 디자인을 사용하는 HTML이 필요합니다. HTML의 head에 정확한 canonical, SEO metadata, 구조화 데이터와 다음 정보를 제공합니다. 아래 값은 예시이며 실제 주제·날짜·파일명으로 교체합니다.

```html
<meta name="kkul:kind" content="post">
<meta name="kkul:category" content="work">
<meta name="kkul:date" content="2026-12-29T13:30:00+09:00">
<meta name="kkul:card-title" content="글 목록의 제목">
<meta name="kkul:summary" content="목록에 나오는 요약">
<meta name="kkul:image" content="/images/실제-썸네일.webp">
<meta name="kkul:alt" content="이미지 설명">
<meta name="kkul:keywords" content="월급,4대보험,보험료,실수령액">
```

기존 V44 항목은 catalog.json의 목록 문구·이미지·태그를 보존하고, 신규 항목은 HTML에서 자동 등록합니다. 기존 카드의 제목·요약을 변경하려면 해당 HTML에 위 meta를 추가하면 override됩니다. 새 글의 게시 날짜는 실제 발행일을 지정합니다. 카테고리 값은 welfare, tax, work, life이며 계산기의 kind는 tool입니다(계산기도 관련 주제 카테고리를 지정). 계산기 코드는 새로 작성·검증해야 합니다. 관련 정보는 키워드 및 카테고리를 비교하고, 충분한 관련성의 글이 있으면 2~4개 중 짝수로 선택합니다. 관련 대상이 거의 없다면 섹션을 비웁니다. 계산기는 최대 1개입니다.

자동 배포 결과에는 메인/카테고리/페이지네이션/하단 관련정보/sitemap.xml 및 통합 카탈로그가 생성됩니다. GitHub 저장소에 있는 기존 index.html은 원본 템플릿 역할을 하며 신규 글 업로드 때마다 수동 수정할 필요가 없습니다. 실제 사이트의 자동생성 결과는 Actions 배포 산출물에 있습니다(저장소 파일 자체는 자동 덮어쓰지 않습니다). 본문 문장 속 자연스러운 링크는 글의 편집 의도를 유지하기 위해 별도 작성합니다. 계산기 검색 결과 및 개별 카테고리는 기존 UI 방식을 따릅니다.

## 점검
로컬에서 `python -m pip install -r scripts/requirements.txt` 후 `python scripts/build_site.py --output _site` 실행. `python scripts/test_automation.py` 는 임시 폴더에서 신규 글·계산기, 카테고리 2페이지, 새 링크·사이트맵을 검사합니다. 빌드 오류가 발생하면 배포되지 않으므로 Actions의 오류 로그에서 누락 파일이나 메타데이터를 수정합니다.

## V47 계산기 분야별 자동 분류
신규 계산기 HTML head에 `<meta name="kkul:tool-group" content="utilities">`를 추가합니다. 기존 주제 카테고리(kkul:category)는 메인/게시글 관련 계산기 연결용이며 계산기 분야(kkul:tool-group)는 별개입니다.
분야 ID: welfare(지원금·복지), finance(금융), tax(세금·환급), labor(급여·노무), property(부동산), utilities(전기요금·공과금), date(날짜·시간), study(수학·학업), living(생활 계산). 비어 있는 분야는 표시하지 않습니다. 기존 계산기는 자동 분류됩니다. 새 분야의 첫 계산기가 추가되면 해당 영역과 바로가기 버튼이 자동 생성됩니다.
체크리스트는 카탈로그와 사이트맵에서 제외됩니다. 기존 경로는 계산기 목록으로 이동시키는 안내용 리디렉션 페이지만 남겨 이전 링크에서 오류가 생기지 않도록 합니다.

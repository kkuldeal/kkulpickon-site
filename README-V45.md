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

기존 V44 항목은 catalog.json의 목록 문구·이미지·태그를 보존하고, 신규 항목은 HTML에서 자동 등록합니다. 기존 카드의 제목·요약을 변경하려면 해당 HTML에 위 meta를 추가하면 override됩니다. 새 글의 게시 날짜는 실제 발행일을 지정합니다. 카테고리 값은 welfare, tax, work, life이며 계산기의 kind는 tool입니다(계산기도 관련 주제 카테고리를 지정). 계산기 코드는 새로 작성·검증해야 합니다. 관련 정보는 V69 편집 연결 목록(content/related-links.json)과 새 글의 구체적인 주제 키워드를 우선합니다. 충분히 관련 있는 글·계산기만 0~4개 선택하고, 1개 또는 3개도 허용합니다. 단순히 카테고리가 같다는 이유만으로 채우지 않습니다. 하단 관련 카드의 계산기는 최대 1개입니다.

자동 배포 결과에는 메인/카테고리/페이지네이션/하단 관련정보/sitemap.xml 및 통합 카탈로그가 생성됩니다. GitHub 저장소에 있는 기존 index.html은 원본 템플릿 역할을 하며 신규 글 업로드 때마다 수동 수정할 필요가 없습니다. 실제 사이트의 자동생성 결과는 Actions 배포 산출물에 있습니다(저장소 파일 자체는 자동 덮어쓰지 않습니다). 본문 문장 속 자연스러운 링크는 글의 편집 의도를 유지하기 위해 별도 작성합니다. 계산기 검색 결과 및 개별 카테고리는 기존 UI 방식을 따릅니다.

## 점검
로컬에서 `python -m pip install -r scripts/requirements.txt` 후 `python scripts/build_site.py --output _site` 실행. `python scripts/test_automation.py` 는 임시 폴더에서 신규 글·계산기, 카테고리 2페이지, 새 링크·사이트맵을 검사합니다. 빌드 오류가 발생하면 배포되지 않으므로 Actions의 오류 로그에서 누락 파일이나 메타데이터를 수정합니다.

## V47 계산기 분야별 자동 분류
신규 계산기 HTML head에 `<meta name="kkul:tool-group" content="utilities">`를 추가합니다. 기존 주제 카테고리(kkul:category)는 메인/게시글 관련 계산기 연결용이며 계산기 분야(kkul:tool-group)는 별개입니다.
분야 ID: welfare(지원금·복지), finance(금융), tax(세금·환급), labor(급여·노무), property(부동산), utilities(전기요금·공과금), date(날짜·시간), study(수학·학업), living(생활 계산). 비어 있는 분야는 표시하지 않습니다. 기존 계산기는 자동 분류됩니다. 새 분야의 첫 계산기가 추가되면 해당 영역과 바로가기 버튼이 자동 생성됩니다.
체크리스트는 카탈로그와 사이트맵에서 제외됩니다. 기존 경로는 계산기 목록으로 이동시키는 안내용 리디렉션 페이지만 남겨 이전 링크에서 오류가 생기지 않도록 합니다.


## V69 신규 글 작성 지침 — 독자 중심 다음 행동과 광고 준비

- 메인 키워드 답변과 실질적인 조건·금액을 핵심 요약에 먼저 보여줍니다. 클릭 유도를 위해 답을 숨기지 않습니다.
- 실제 절약액, 혜택, 놓치기 쉬운 조건, 기한, 구체적인 궁금증을 활용합니다. 확정되지 않은 정책·허위 긴급성·과장된 손실·공포 문구는 사용하지 않습니다.
- 관련 기존 글 또는 계산기에 의미 있는 다음 행동이 있을 때 핵심 요약 바로 아래에 상단 CTA 1개를 배치합니다. 비교표·사례 이후에는 다른 유용한 행동이 있을 때만 중간 CTA 1개를 추가합니다. 기존 CTA가 있으면 이동·개선하여 불필요한 반복을 피하고, 관련 대상이 없다면 생략합니다.
- 버튼은 목적과 얻을 정보를 명확히 표현합니다. 예: '내 퇴직금 실수령액 계산하기', '피부양자 등록 조건 확인하기', '우리 집 전기요금 비교하기'. 계산기 대신 실제 관련 콘텐츠로 연결해도 됩니다.
- bs-cta bs-cta--lead 또는 bs-cta bs-cta--mid 컨테이너와 bs-cta-btn 실제 링크를 사용합니다. 상단 CTA는 핵심 요약 다음 요소로 배치합니다. CTA 링크에는 각각 data-kkul-link-position="article-lead" 또는 "article-mid"를 지정합니다. 같은 문서의 계산 영역은 실제 #id로 연결하고 data-google-vignette="false"를 지정합니다.
- 새 글의 편집상 밀접한 링크는 head의 kkul:related 메타에 쉼표로 구분한 내부 URL로 선언할 수 있습니다. 이미 존재하는 내부 URL만, 0~4개·하단 계산기 최대 1개를 사용합니다. 기존 글 하단 추천은 content/related-links.json을 관리하며 새 글의 관련성이 확실하면 역방향 연결을 추가합니다. 같은 분야라도 독자의 문제와 무관하면 채우지 않습니다.
- 외부 공식 사이트는 실제 조회·신청·원문 확인에 필요한 경우에만 안내합니다. 본문에 필요한 정보를 제공하고 불필요한 페이지 분할, 강제 이동, 숨겨진 광고 링크를 사용하지 않습니다.
- 애드센스 승인 및 사용자 요청 후 실제 광고 코드를 적용합니다. 광고는 CTA와 충분히 구분된 문맥 전환 위치에 배치하고 의도치 않은 클릭·강제 광고 시청·인위적인 광고 노출을 유도하지 않습니다. 계산 결과 버튼, FAQ, 목차 등 필수 기능을 방해하지 않습니다.
- 모바일에서 버튼 전체 너비, 최소 46px 높이, 줄바꿈·포커스 표시를 유지합니다. 제목·기존 URL·계산 로직·메타 및 실제 날짜는 임의로 변경하지 않습니다.
- 실제 내부 링크 클릭률(위치별), 페이지 조회/세션, 계산기 이동률, 참여·재방문, 방문당 광고 수익을 함께 확인합니다. 충분한 데이터가 쌓이기 전에는 효과를 단정하지 않습니다.

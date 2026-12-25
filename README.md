# 인용 지면 장터

언론사와 블로그 운영자가 자기 주소를 넣으면 AI 답이 근거로 인용한 글을 찾아 주고, 그 글의 광고 지면을 묶어 브랜드에 보낼 제안서를 만듭니다.

여는 때: 언론사 광고 담당자나 협찬을 받는 블로거가 다음 달 광고를 채우려고 영업 메일을 쓰기 전입니다. 어떤 글을 내세울지 여기서 고르고, 그 자리에서 제안서를 만들어 보냅니다.

![휴대폰 첫 화면, 글 고르기, 제안서](docs/mobile.png)

- 사이트: https://leetaeyun27.github.io/jimyeon/
- 시연 영상: https://leetaeyun27.github.io/jimyeon/demo/

## 자료에서 찾은 것
GenRank.com에는 주마다 인용된 주소가 있지만, 그 글이 다음 주에도 남는지는 나와 있지 않습니다. 4주치 498개 분야를 이어 붙여 직접 세었습니다(2026년 12월 20일 측정, 지난주 글 29,818편).

| 지난주에 | 이번 주에도 인용된 비율 |
|---|---|
| 처음 인용된 글 | 24% (19,135편 가운데 4,532편) |
| 2주째 인용된 글 | 43% (4,539편 가운데 1,937편) |
| 3주 이상 인용된 글 | 65% (6,456편 가운데 4,202편) |

그래서 인용 횟수만 보지 않고, 글마다 「비슷한 글이 다음 주에도 남은 비율」을 붙여 어떤 지면을 팔지 정하게 했습니다. 계산은 `src/model.mjs`의 `cell`과 `odds`, 표본이 30편보다 적으면 적지 않습니다.

## 써 보는 순서
1. 첫 화면에 `esquirekorea.co.kr`이나 자기 블로그 주소를 넣습니다.
2. 인용된 글 가운데 팔 지면을 고릅니다. 인용 횟수, 몇 주째인지, 비슷한 글이 다음 주에도 남은 비율이 옆에 나옵니다. 지난주에서 빠진 글도 볼 수 있습니다.
3. 보낼 브랜드, 상품, 금액을 적으면 제안서가 채워집니다. 링크 복사, 인쇄, 메일로 보냅니다.
4. 다음에 첫 화면을 다시 열면 전에 찾아본 지면의 새 글과 빠진 글이 먼저 나옵니다. 찾아본 주소는 그 기기에만 남습니다.

## 코드 읽는 순서
`src/fetch.mjs`(API 받기, 한도 관리) → `src/model.mjs`(지면 주인과 연속 주 계산) → `src/build.mjs`(정적 HTML) → `public/js/offer.js`(제안서). 시험은 `test/model.test.mjs`에 있습니다.

## 화면을 이렇게 만든 까닭
파는 물건이 지면이라 신문 대지(조판 바탕지)에서 모양을 가져왔습니다. 하늘색 세로줄은 인쇄에 찍히지 않는 단 구분선, 굵은 검은 줄은 기사 괘선, 막대는 신문 단입니다. 빨강은 「버틴 글」을 가리킬 때만 씁니다. 제목은 Black Han Sans, 본문은 Gothic A1입니다. 휴대폰에서는 입력칸과 단추가 한 줄씩 차지하고, 글 목록과 제안서가 가로로 넘치지 않습니다. 꾸밈은 모두 `public/css/style.css`에 있습니다.

## 갱신
`.github/workflows/weekly.yml`이 월요일부터 목요일까지 매일 09:20(한국 시간)에 돌면서 새 측정 주를 확인하고, 하루 한도 안에서 이어 받아 저장한 뒤 사이트를 다시 만듭니다. 받은 주는 `data/weeks/`에 쌓입니다.

## 실행
Node 20 이상, 설치할 패키지는 없습니다.

    GENRANK_API_KEY=... node src/fetch.mjs   # 한도를 다 쓰면 멈추고 다음 실행에서 이어 받습니다
    node src/build.mjs && node src/serve.mjs # http://localhost:4173/jimyeon/
    SAMPLE=1 node src/build.mjs              # 키 없이 지어낸 자료로 화면만 보기
    node --test
    node tools/demo.cjs                      # 시연 영상 찍기(playwright, ffmpeg)

## 쓴 GenRank.com API 경로 (v2, language=ko)
| 경로 | 쓰는 곳 |
|---|---|
| `GET /categories` | 분야 목록 |
| `GET /categories/{key}/citations` (week, limit=50, urls=10) | 인용된 글 주소, 인용 횟수, 연속 인용 주 |
| `GET /categories/{key}/rankings` | 제안서를 보낼 브랜드 후보 |

키는 환경 변수로만 읽고, 받은 값은 측정 주별로 `data/`에 저장합니다. 분야, 글, 브랜드 옆에는 GenRank.com의 해당 쪽으로 가는 링크를 달았습니다.

## 쓴 도구와 자료
데이터: GenRank.com. 글꼴: Black Han Sans, Gothic A1 (SIL OFL). 기획 정리, 코드, 문구: Claude.
출처: GenRank.com

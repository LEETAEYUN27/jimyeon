# 인용 지면 장터

언론사와 블로그 운영자가 자기 주소를 넣으면 AI 답이 근거로 인용한 글을 찾아 주고, 그 글의 광고 지면을 묶어 브랜드에 보낼 제안서를 만듭니다.

- 사이트: https://leetaeyun27.github.io/jimyeon/
- 시연 영상: https://leetaeyun27.github.io/jimyeon/demo/

## 써 보는 순서
1. 첫 화면에 `esquirekorea.co.kr`이나 자기 블로그 주소를 넣습니다.
2. 인용된 글 가운데 팔 지면을 고릅니다. 인용 횟수와 몇 주째 인용됐는지가 옆에 나옵니다.
3. 보낼 브랜드, 상품, 금액을 적으면 제안서가 채워집니다. 링크 복사, 인쇄, 메일로 보냅니다.

## 코드 읽는 순서
`src/fetch.mjs`(API 받기, 한도 관리) → `src/model.mjs`(지면 주인과 연속 주 계산) → `src/build.mjs`(정적 HTML) → `public/js/offer.js`(제안서). 시험은 `test/model.test.mjs`에 있습니다.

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

키는 환경 변수로만 읽고, 받은 값은 측정 주별로 `data/`에 저장합니다. 새 주가 나오면 GitHub Actions가 다시 받습니다.

## 쓴 도구와 자료
데이터: GenRank.com. 글꼴: Black Han Sans, Gothic A1 (SIL OFL). 기획·코드 보조: Claude.
출처: GenRank.com

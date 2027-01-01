# 바둑 한 판

브라우저에서 바로 두는 바둑 게임입니다. `index.html`을 열면 실행됩니다.

## 기능
- 9·13·19줄 판, 컴퓨터(쉬움·보통·어려움) 또는 한 기기에서 둘이 대국
- 접바둑 2~9점, 한국식(덤 6집 반)·중국식(덤 7집 반) 계가
- 무르기, 통과, 기권, 추천 수, 형세 판단, 사석 표시, 수순 보기
- 두던 판은 브라우저(localStorage)에 저장

## 구조
- `src/engine.js`: 컴퓨터 상대(MCTS + RAVE)
- `src/page.html`: 화면, 규칙, 계가
- `index.html`: 위 둘을 합친 결과물. 직접 고치지 말고 `npm run build`로 만듭니다.
- `test/`: 규칙 비교(`rules.js`), AI 대국(`match.js`), 화면(`ui.js`)

## 웹 배포
`main`에 올리면 `.github/workflows/pages.yml`이 GitHub Pages(https://manjaedo.github.io/baduk/)로 배포합니다.
처음 한 번 저장소 Settings > Pages > Source에서 GitHub Actions를 골라야 합니다. 비공개 저장소는 유료 요금제가 필요합니다.

## 테스트
`npm test`로 실행합니다. 화면 테스트에는 Playwright와 Chromium이 필요합니다.

## 알려진 한계
- 컴퓨터는 가벼운 자체 AI라 19줄에서 약합니다.
- 빅 같은 특수한 모양은 집 계산이 틀릴 수 있습니다.
- 글꼴은 Google Fonts에서 불러오므로 인터넷이 없으면 기기 기본 글꼴로 보입니다.

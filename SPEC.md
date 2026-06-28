# 휴일 달력 (holiday-schedule-app) 스펙

> 본 문서는 저장소의 실제 코드/설정(`package.json`, `app.json`, `App.js`, `components/`, `utils/`, `fastlane/`, `ios/`)을 근거로 작성되었다. 프로젝트 루트에는 자체 `CLAUDE.md`가 없으며, 적용 규칙은 모노레포(`pilyeooong-lab`) 상위 `CLAUDE.md`를 따른다.

## 개요

- **앱 이름**: 휴일 달력 (`app.json` `expo.name`, iOS `CFBundleDisplayName`)
- **목적**: 대한민국 공휴일(법정공휴일·대체공휴일)을 달력으로 조회하고, 최소 휴가로 최대 연휴를 만드는 휴가 조합을 자동 추천하는 단일 로케일(한국어) 유틸리티 앱.
- **플랫폼**: React Native + Expo. iOS 중심(`supportsTablet: false`, iPhone 전용), Android 설정도 존재하나 광고 단위는 테스트 ID 상태(아래 참고). New Architecture 활성화(`newArchEnabled: true`).
- **버전**: marketing version `1.0.3`, iOS `buildNumber: 8` / Android `versionCode: 8`.
- **식별자**: iOS `com.pilyeooong.holiday-schedule`, Android `com.pilyeooong.holiday_schedule`, EAS projectId `4a97a92f-66e7-45ba-8cc6-6527db28b8de`, owner `pilyeooong`.

## 기술 스택

런타임/언어:
- **expo** `~54.0.20` (SDK 54)
- **react** `19.1.0`, **react-native** `0.81.5`
- **TypeScript** `~5.9.2` (devDependency, `tsconfig.json`은 `expo/tsconfig.base` 확장 — 단 소스는 전부 `.js`/JSX로 작성됨)

주요 의존성:
- `@expo/vector-icons` `^15.0.3` — Ionicons (모든 UI 아이콘, 이모지 미사용 규칙 준수)
- `@react-native-async-storage/async-storage` `^2.2.0` — 공휴일 오프라인 영속 캐시
- `react-native-google-mobile-ads` `^15.8.1` — AdMob 배너/전면 광고
- `expo-tracking-transparency` `~6.0.8` — iOS ATT(앱 추적 투명성) 권한
- `expo-font` `~14.0.12`, `expo-image` `~3.0.11`, `expo-status-bar` `~3.0.8`, `expo-dev-client` `^6.0.16`
- `react-native-safe-area-context` `^5.6.1`
- 빌드 도구: `babel-preset-expo` `^54.0.9`, devDep `sharp` `^0.34.5`(아이콘 이미지 처리 추정), `@babel/core`

Expo 플러그인(`app.json`): `react-native-google-mobile-ads`, `expo-tracking-transparency`, `expo-font`.

## 주요 기능

1. **연도별 공휴일 달력** (`components/Calendar.js`)
   - 월 단위 그리드. 이전/다음 달 이동, 제목 탭 시 "오늘로 이동".
   - 공휴일 셀 강조(빨강), 주말 색상 구분(일요일 빨강·토요일 파랑), 오늘 날짜 테두리 강조, 공휴일명 표시.
   - 대체공휴일 명칭 정리(`getCleanHolidayName`).

2. **통계 카드** (`App.js`)
   - "올해 전체 공휴일 수"와 "남은 휴일 수"(오늘 포함 이후, `getDaysUntil >= 0` 기준).

3. **이번 달 공휴일 목록** (`components/HolidayList.js`)
   - 해당 월 공휴일을 날짜순 정렬해 표시. D-day 배지(`오늘`, `D-n`(7일 이내), `n일 후`), 지난 공휴일은 흐리게. 공휴일 없을 때 빈 상태 UI.

4. **휴가 추천** (`components/VacationRecommendations.js`)
   - 연속 공휴일 그룹 탐지(바로 연속 + 주말만 끼인 경우 `diffDays` 2~3 포함).
   - 그룹별로 앞쪽/뒤쪽/양쪽 평일 휴가를 써서 주말까지 이어지는 연휴를 계산하고, 휴가 없이 자동으로 생기는 연휴도 산출.
   - 효율성(총 연휴일수/휴가일수), 자동 연휴 우선, 최장 연휴(`isBest`) 우선 등으로 정렬 후 상위 5개 노출. `useMemo`로 재계산 최소화.

5. **공휴일 데이터 로딩 · 캐시 · 오프라인 폴백** (`utils/`, `App.js`)
   - 현재 연도 우선 로드 후 전후 ±2년(`PREFETCH_YEARS_BEFORE/AFTER`)을 0.5초 간격으로 백그라운드 prefetch(rate-limit 대응).
   - 메모리 캐시(`useRef`, 최대 10개 연도, 초과 시 가장 오래된 연도 제거).
   - 당겨서 새로고침(`RefreshControl`)으로 강제 갱신, 데이터 로드 실패 시 상단 에러 배너.

6. **커스텀 스플래시** (`components/CustomSplash.js`)
   - 네이티브 스플래시 대신 절대 위치 오버레이로 아이콘/태그라인 애니메이션(`Animated` 시퀀스) 재생 후 페이드아웃. 배경색 `#f0f4ff`로 끊김 방지.

7. **광고(수익화)** (`components/AdBanner.js`)
   - 하단 앵커드 적응형 배너(`ANCHORED_ADAPTIVE_BANNER`).
   - 전면광고는 첫 월 이동 시 1회만(`useInterstitialAd`, 세션당 1회, 콘텐츠 노출 후 지연 표시 — Apple/AdMob 정책 준수).
   - 광고 SDK 중앙 1회 초기화: 콘텐츠 표시 후 iOS ATT 요청 → 권한 미허용 시 비개인화 광고(`requestNonPersonalizedAdsOnly`). Expo Go 등 네이티브 모듈 부재 시 안전하게 무력화(try/catch require).

## 아키텍처 / 구현

디렉터리 구조(소스 핵심):
```
index.js                      # registerRootComponent(App)
App.js                        # 루트 컴포넌트, 상태/데이터 로딩/캐시 오케스트레이션
components/
  Calendar.js                 # 월간 달력 그리드
  HolidayList.js              # 이번 달 공휴일 목록 + D-day
  VacationRecommendations.js  # 연휴/휴가 추천 알고리즘 + UI
  AdBanner.js                 # AdBanner 컴포넌트 + useInterstitialAd 훅 + SDK 초기화
  CustomSplash.js             # 애니메이션 스플래시 오버레이
utils/
  holidayData.js              # fetchYearHolidays 재export + 날짜 유틸(parseLocalDate, formatDate, getDaysUntil, 대체공휴일 처리)
  holidayApi.js               # GitHub JSON fetch (AbortController 타임아웃 10s) + 캐시 폴백
  holidayCache.js             # AsyncStorage 영속 캐시 (prefix holidays_v1_)
assets/                       # icon.png, adaptive-icon.png, splash.png, splash-icon.png
privacy.html                  # 개인정보 처리방침 (GitHub Pages 호스팅용)
ios/                          # Expo prebuild 산출 네이티브 프로젝트 (gitignore됨)
fastlane/                     # App Store Connect 메타데이터/스크린샷
```

핵심 모듈/데이터 흐름:
- 진입: `index.js` → `App`. `App`이 `holidaysCache`(연도→배열) 메모리 캐시를 관리하고 `fetchYearHolidays(year)`로 데이터를 가져온다.
- 데이터 소스(외부 API): **GitHub Raw JSON**. `https://raw.githubusercontent.com/pilyeooong/holiday-crawler/master/holidays_{year}.json`. 응답 `{ holidays: [...] }`를 사용. 각 항목 형식: `{ dateName, locdate, date(YYYY-MM-DD), isHoliday }` (별도 `holiday-crawler` 저장소에서 사전 수집).
- 폴백: 네트워크 성공 시 AsyncStorage에 저장(fire-and-forget), 실패 시 영속 캐시에서 오프라인 로드. 온라인이면 항상 네트워크 값으로 덮어쓰므로 별도 만료 정책 없음.
- 타임존 안전성: 모든 날짜는 `parseLocalDate`(YYYY-MM-DD를 로컬 기준 분해)와 문자열 prefix 비교로 처리해 `new Date('YYYY-MM-DD')`의 UTC 파싱으로 인한 KST(UTC+9) 하루 밀림을 회피.
- 광고 초기화: `AdBanner.js`의 모듈 스코프 싱글톤(`initializeAdsOnce`, `_initPromise`)으로 ATT→`mobileAds().initialize()`를 앱 전체 1회만 수행. 스플래시 종료(`splashDone`) 후 배너 마운트로 ATT/광고 초기화를 콘텐츠 노출 뒤로 지연.

상태 관리: 별도 상태 라이브러리 없이 React `useState`/`useRef`/`useEffect`만 사용.

## 빌드 · 실행 · 배포

npm 스크립트(`package.json`):
- `npm start` → `expo start`
- `npm run ios` → `expo run:ios`
- `npm run android` → `expo run:android`
- `npm run web` → `expo start --web`

빌드 방침(모노레포 상위 CLAUDE.md 규칙):
- **EAS 빌드 미사용.** iOS는 **로컬 Xcode 빌드**(`expo run:ios` 또는 Xcode 직접)로 진행. `eas build` 금지.
- iOS 네이티브 프로젝트(`ios/`)는 Expo prebuild 산출물이며 `.gitignore`로 추적 제외(재생성 가능). `ios/Pods`, `ios/build`도 포함.

App Store Connect 배포(fastlane):
- 앱별 `fastlane/`는 공용 설정을 import만 한다: `fastlane/Fastfile` = `import "../../asc/Fastfile"` 한 줄. 인증/공용 lane은 모노레포 `asc/`에 위치.
- `fastlane/Appfile`: `app_identifier "com.pilyeooong.holiday-schedule"`, `apple_id pilyeooong@gmail.com`, `team_id`/`itc_team_id` `L97Y6P77C6`.
- 메타데이터 로케일: **`ko` 단일**. 카테고리 `PRODUCTIVITY`(주) + `UTILITIES`(보조), 서브카테고리 파일은 비어 있음. 스크린샷은 `fastlane/screenshots/ko/`에 4장(65인치). copyright `pilyeooong`, marketing/support URL `https://pilyeooong.github.io`, privacy URL `https://pilyeooong.github.io/holiday-schedule-app/privacy.html`.
- 메타데이터 변경 push 시 모노레포 GitHub Actions(`asc-sync.yml`)가 `sync_metadata` 자동 실행(상위 CLAUDE.md 기준). 스크린샷은 로컬 수동 업로드.
- 릴리스 절차(상위 규칙): `create_app`(신규 1회) → `sync_metadata` → `configure_release_defaults`(연령등급/가격/지역/App Privacy) → Xcode로 빌드 업로드 → 심사 제출.

## 환경변수 · 시크릿 요구사항

- **`.env` 파일 없음.** 프로젝트 코드에서 `process.env` 기반 비밀값을 사용하지 않는다. AdMob 식별자는 모두 `app.json` 및 소스에 평문 상수로 존재.
- **AdMob 식별자**(민감하지 않음, 코드/설정에 하드코딩):
  - iOS AdMob App ID: `ca-app-pub-2370970221825852~6825159188` (`app.json` ios.config + infoPlist `GADApplicationIdentifier`).
  - iOS 광고 단위(프로덕션, `AdBanner.js`): 배너 `ca-app-pub-2370970221825852/4283698270`, 전면 `ca-app-pub-2370970221825852/1623861097`. 개발(`__DEV__`)에서는 Google 테스트 ID 사용.
  - ⚠️ **Android**: `app.json`의 Android AdMob App ID(`ca-app-pub-3940256099942544~3347511713`)와 `AdBanner.js`의 Android 광고 단위가 **Google 테스트 ID 상태**(코드에 `TODO: 실제 Android Ad Unit ID로 교체 필요` 명시). Android 프로덕션 수익화 미완.
- **서명/인증서**: 저장소 내에 iOS 서명 인증서·프로비저닝 프로파일·키스토어가 **존재하지 않음**. App Store Connect API 키(`.p8`)·`ASC_*` 환경변수 등 배포 인증은 모노레포 공용 `asc/`(`asc/keys/AuthKey_*.p8`, `asc/.env`)에서 관리되며 이 프로젝트 디렉터리 밖에 있다(상위 CLAUDE.md). 본 프로젝트 트리에는 비밀 파일 없음.
- iOS 권한 문구: `NSUserTrackingUsageDescription`(ATT) `app.json`에 정의. `ITSAppUsesNonExemptEncryption: false`(`usesNonExemptEncryption: false`)로 수출규정 문서 면제.

### 로컬 전용(복구 불가) 민감 파일 점검 결과

`git status --ignored` 및 디렉터리 스캔 결과, `.env*`, `*.jks`, `*.p8`, `*.p12`, `*.key`, `*.mobileprovision`, `keystore`, `google-services.json`, `GoogleService-Info.plist` 에 해당하는 **민감/복구불가 파일은 이 프로젝트 디렉터리에 없음**. gitignore된 항목은 `ios/`(prebuild 재생성 가능), `refs/`(외부 참조 자료), `.claude/`, `node_modules/`, `.expo/`, `.omc/`, `fastlane/report.xml` 등으로 모두 재생성 가능하거나 비민감.

## CLAUDE.md 요약

프로젝트 루트에 자체 `CLAUDE.md`는 없고, 모노레포 상위 `pilyeooong-lab/CLAUDE.md`가 적용된다. 핵심 규칙:

- **기술/빌드**: React Native + Expo. **EAS 빌드 금지**, iOS는 로컬 Xcode 빌드. 수익화는 Google AdMob. UI 아이콘은 `@expo/vector-icons`만 사용(이모지 금지).
- **app.json 규칙**: `supportsTablet: false`(iPhone 전용), `ITSAppUsesNonExemptEncryption: false`. `bundleIdentifier`/`package`는 소문자만 — 참고로 본 앱의 `com.pilyeooong.holiday-schedule`는 하이픈을 포함해 이 컨벤션과는 어긋난다(단 `app.json`과 `Appfile`은 서로 일치).
- **메타데이터 고정값**: copyright `pilyeooong`, marketing/support URL `https://pilyeooong.github.io`. ASO상 `name.txt`는 `앱이름 - 키워드`(30자 이하), 주+보조 카테고리 2개 필수.
- **ASC 배포**: 공용 fastlane(`asc/`), `sync_metadata`/`configure_release_defaults` lane. 인증값(Key ID `338L943K3M`, Team ID `L97Y6P77C6` 등)은 공용. `keys/`·`.env`는 커밋 금지.
- **인라인 타입 캐스팅(`as`) 지양**, 앱인토스 관련 조사는 공식 MCP 문서만 사용(본 앱과는 직접 관련 없음).
- **운영 주의**: 멀티세션 포트/시뮬레이터 충돌 방지, 시뮬레이터는 `simctl` headless 운용으로 사용자 포커스 강탈 금지, 셸 커맨드는 포그라운드 실행. 설정 화면에 저작권/개인정보/지원 URL 버튼 추가 금지(메타데이터에서만 관리).

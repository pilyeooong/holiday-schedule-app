fastlane documentation
----

# Installation

Make sure you have the latest version of the Xcode command line tools installed:

```sh
xcode-select --install
```

For _fastlane_ installation instructions, see [Installing _fastlane_](https://docs.fastlane.tools/#installing-fastlane)

# Available Actions

## iOS

### ios sync_store

```sh
[bundle exec] fastlane ios sync_store
```

메타데이터 + 스크린샷 동기화 (심사 제출 없음)

### ios sync_metadata

```sh
[bundle exec] fastlane ios sync_metadata
```

메타데이터만 동기화. APP_VERSION 지정 시 새 버전 자동 생성. AUTOMATIC_RELEASE=true 시 심사 통과 즉시 자동 출시.

### ios configure_release_defaults

```sh
[bundle exec] fastlane ios configure_release_defaults
```

신규 앱 기본 출시값 자동 등록: 연령 등급, 콘텐츠 권한 타사 콘텐츠 없음, 무료 가격, 전 세계 지역, App Privacy 수집 없음

### ios sync_iap

```sh
[bundle exec] fastlane ios sync_iap
```

IAP 상품, 현지화, 가격, 판매 지역을 App Store Connect API로 멱등 동기화

### ios create_version

```sh
[bundle exec] fastlane ios create_version
```

기존 앱에 새 버전(edit version) 생성. APP_VERSION 환경변수 필수.

### ios sync_screenshots

```sh
[bundle exec] fastlane ios sync_screenshots
```

스크린샷만 동기화

### ios create_app

```sh
[bundle exec] fastlane ios create_app
```

신규 앱 생성 (Bundle ID 등록 + App 레코드 생성). APP_NAME 환경변수 필수.

### ios pull_store

```sh
[bundle exec] fastlane ios pull_store
```

App Store Connect에서 현재 메타데이터/스크린샷 다운로드

----

This README.md is auto-generated and will be re-generated every time [_fastlane_](https://fastlane.tools) is run.

More information about _fastlane_ can be found on [fastlane.tools](https://fastlane.tools).

The documentation of _fastlane_ can be found on [docs.fastlane.tools](https://docs.fastlane.tools).

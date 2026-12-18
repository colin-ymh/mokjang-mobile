# 모바일 공통 기반

웹 `mokjang/packages/constants/src/color.ts` 및 `apps/app/src/components/molecules/common/mobile-domain.styles.ts` 기준으로 색상과 입력 규격을 맞춘다. 단위는 RN dp이며 기본 시스템 글꼴과 접근성 글자 크기를 사용한다.

- 디자인 토큰: `src/constants/style/tokens.ts` (여백, 모서리, 타이포그래피, 터치 영역)
- 레이아웃: `ScreenLayout`, `PageHeader` (스크롤 및 키보드 대응, 헤더·하단 액션 슬롯). 탭 밖 화면은 `edges`에 `bottom`을 포함한다.
- 입력: `BorderInput`, `SelectField`, `DateField`, `CheckButton`; 셀렉트는 별도 BottomSheet에서 선택해 레이아웃 높이가 바뀌지 않는다.
- 액션: `Button` primary/secondary/destructive, loading/disabled; `SectionTabs`, `BottomSheet`, `ScreenState`.
- 네비게이션: 기존 경로 보존, 번역·아이콘·Safe Area 대응. 도메인 디자인 확정 시 각 스택과 탭 구성 확정.
- 날짜: `getDateFromString`은 날짜 전용 문자열을 로컬 날짜로 읽고 ISO 타임스탬프는 그대로 파싱한다. `getDateStringFromDate`, `getTimeStringFromDate`로 표시한다.
- `src/utils/check.ts`, `format.ts`, `error-handler.ts`의 기존 함수 및 API를 재사용한다. 웹과 API 계약을 동기화할 때 플랫폼 전용 기능을 확인한다.

도메인 화면에 공통 컴포넌트를 적용하기 전에 iOS/Android에서 큰 글자, 좁은 화면, 키보드, 날짜·선택 모달, 뒤로가기, 로딩 및 오류 상태를 검증한다.

개발 빌드 로그인 화면의 **공통 UI 검증** 버튼에서 인증이나 데이터 수정 없이 공통 요소를 확인할 수 있다. 릴리스 빌드에는 해당 진입점과 화면 등록이 없다.

## 검증 결과

- iPhone 17 Pro 시뮬레이터에서 공통 검증 화면 렌더링과 입력·버튼·고정 하단 영역 배치를 확인했다.
- Pixel 7 Android API 34 에뮬레이터에서 검증 화면 진입, 긴 드롭다운 항목 선택 전후 입력 높이 유지, 날짜 선택(2026-12-14) 및 시간 유지 확인.
- TypeScript, Jest, ESLint를 실행한다. 기존 화면의 인라인 스타일 경고는 도메인 UI 적용 시 정리한다.
- 실제 단말 및 출시 빌드 검증은 도메인 작업 단계에서 수행한다.

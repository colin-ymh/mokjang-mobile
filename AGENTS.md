# mokjang-mobile

- 기본 한국어로 응답한다. React Native + TypeScript, React Navigation, Redux Toolkit, i18next, Axios 기반이다.
- 공통 UI는 `src/components/atoms/common`, 도메인 화면은 `src/components/organisms`, 모델·상수·유틸리티는 기존 `src/models`, `src/constants`, `src/utils`에 둔다.
- 색상은 `src/constants/style/color.ts`, 디자인 수치는 `tokens.ts`에서 사용한다. 웹의 공통 디자인 변경 시 해당 값을 확인하고 동기화한다. 날짜 전용 문자열과 타임스탬프는 구분한다.
- Safe Area, 키보드, 접근성, iOS/Android 동작 및 ko/en을 확인한다. 공통 요소를 재사용하고 화면별 복제를 피한다.
- 인증·API 계약을 보존한다. 환경 변수, 키, 프로덕션 설정을 임의로 조회하거나 변경하지 않는다.
- 변경 파일만 Prettier로 포맷하고 `npm run typecheck`, `npm run lint`, 관련 테스트를 실행한다. 자동 커밋하지 않는다.
- 도메인 UI는 디자인 확정 이후 개발한다. 공통 기반은 `docs/foundation.md`를 참고한다.

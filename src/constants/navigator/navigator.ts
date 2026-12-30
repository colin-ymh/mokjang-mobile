export const AUTH_STACK = {
  LOGIN: {NAME: 'LoginScreen', TITLE: '로그인 화면'},
  TEST_LOGIN: {NAME: 'TestLoginScreen', TITLE: '소셜로그인 화면'},
  MAIN_BOTTOM_TAB: {NAME: 'MainBottomTabNav', TITLE: '메인 스택'},
  CHURCH_ONBOARDING: {NAME: 'ChurchOnboarding', TITLE: '교회 시작'},
  REGISTER: {NAME: 'RegisterScreen', TITLE: '회원등록 화면'},
  APP: {NAME: 'AppScreen', TITLE: '앱'},
  FOUNDATION: {NAME: 'FoundationScreen', TITLE: '공통 UI 검증'},
} as const;

export type AuthStackParams = {
  [KEY in keyof typeof AUTH_STACK as (typeof AUTH_STACK)[KEY]['NAME']]: undefined;
};

export const MAIN_BOTTOM_TAB = {
  HOME: {NAME: 'HomeScreen', TITLE: '홈 화면'},
  MEMBER: {NAME: 'MemberScreen', TITLE: '교인 화면'},
  VISITATION: {NAME: 'VisitationScreen', TITLE: '심방 화면'},
  ATTENDANCE: {NAME: 'AttendanceScreen', TITLE: '출석 화면'},
  EDUCATION: {NAME: 'EducationScreen', TITLE: '교육 화면'},
  TASK: {NAME: 'TaskScreen', TITLE: '업무 화면'},
  CALENDAR: {NAME: 'CalendarScreen', TITLE: '일정표 화면'},
  SETTINGS: {NAME: 'ChurchSettingsScreen', TITLE: '교회 설정'},
} as const;

export type MainBottomTabParams = {
  [KEY in keyof typeof MAIN_BOTTOM_TAB as (typeof MAIN_BOTTOM_TAB)[KEY]['NAME']]: undefined;
};

export const ATTENDANCE_STACK = {
  WORSHIP_LIST: {NAME: 'WorshipListScreen', TITLE: '예배 목록'},
  OVERVIEW: {NAME: 'AttendanceOverviewScreen', TITLE: '예배출석'},
  ROSTER: {NAME: 'RosterScreen', TITLE: '출석 체크'},
} as const;

export type AttendanceStackParams = {
  [ATTENDANCE_STACK.WORSHIP_LIST.NAME]: undefined;
  [ATTENDANCE_STACK.OVERVIEW.NAME]: {
    worshipId: string;
    worshipTitle: string;
    worshipDay: number;
    repeatPeriod?: number;
  };
  [ATTENDANCE_STACK.ROSTER.NAME]: {
    worshipId: string;
    worshipTitle: string;
    worshipDay: number;
    sessionDate?: string;
    groupId?: string;
  };
};

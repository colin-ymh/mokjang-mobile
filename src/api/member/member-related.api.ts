import authorizeAxios from '../authorize-axios';
import {IS_PRODUCTION, SERVER_URL, TEST_SERVER_URL} from '../../constants/env';
import {Member} from '../../models/member/member';
import {Visitation} from '../../models/visitation/visitation';
export type FamilyRecord = {
  id?: string;
  familyMemberId: string;
  familyMember: Member;
  relation: string;
};
export type HistoryKind =
  | 'groups'
  | 'officers'
  | 'ministry-groups'
  | 'educations';
export type HistoryRecord = {
  id: string;
  groupSnapShot?: string;
  officerSnapShot?: string;
  ministryGroupSnapShot?: string;
  ministrySnapShot?: string;
  startDate?: string;
  endDate?: string;
  educationTerm?: {title?: string; name?: string};
  status?: string;
};
export type AttendanceRecord = {
  id: string;
  sessionDate?: string;
  attendanceStatus: string;
  note?: string;
  worshipSession?: {sessionDate?: string; title?: string};
};
const base = IS_PRODUCTION ? SERVER_URL : TEST_SERVER_URL;
const memberPath = (churchId: number, memberId: string) =>
  `${base}/churches/${churchId}/members/${memberId}`;
export const getMemberFamily = (
  churchId: number,
  memberId: string,
  cursor?: string,
) =>
  authorizeAxios.get(`${memberPath(churchId, memberId)}/family`, {
    params: {limit: 30, cursor},
  });
export const addMemberFamily = (
  churchId: number,
  memberId: string,
  familyMemberId: string,
  relation: string,
) =>
  authorizeAxios.post(`${memberPath(churchId, memberId)}/family`, {
    familyMemberId,
    relation,
  });
export const editMemberFamily = (
  churchId: number,
  memberId: string,
  familyMemberId: string,
  relation: string,
) =>
  authorizeAxios.patch(
    `${memberPath(churchId, memberId)}/family/${familyMemberId}`,
    {relation},
  );
export const deleteMemberFamily = (
  churchId: number,
  memberId: string,
  familyMemberId: string,
) =>
  authorizeAxios.delete(
    `${memberPath(churchId, memberId)}/family/${familyMemberId}`,
  );
export const getMemberHistory = (
  churchId: number,
  memberId: string,
  kind: HistoryKind,
  page = 1,
) =>
  authorizeAxios.get(`${memberPath(churchId, memberId)}/histories/${kind}`, {
    params: {page, take: 30},
  });
export const getMemberAttendance = (
  churchId: number,
  memberId: string,
  worshipId: string,
  cursor?: string,
) =>
  authorizeAxios.get(`${memberPath(churchId, memberId)}/worship/attendances`, {
    params: {worshipId, cursor, limit: 30, sortDirection: 'DESC'},
  });
export const getMemberVisits = (churchId: number, memberId: string, page = 1) =>
  authorizeAxios.get(`${base}/churches/${churchId}/visitations`, {
    params: {memberId, page, take: 30, orderDirection: 'DESC'},
  });
export type RelatedRecord =
  | FamilyRecord
  | HistoryRecord
  | AttendanceRecord
  | Visitation;

export const getMemberWorshipAvailable = (churchId: number, memberId: string) =>
  authorizeAxios.get(`${memberPath(churchId, memberId)}/worship/available`);

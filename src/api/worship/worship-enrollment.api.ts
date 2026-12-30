import authorizeAxios from '../authorize-axios';
import {IS_PRODUCTION, SERVER_URL, TEST_SERVER_URL} from '../../constants/env';
import {Member} from '../../models/member/member';
import {WorshipAttendance} from '../../models/worship/worship';
export type Enrollment = {
  id: string;
  member: Member;
  attendanceRate: number;
  worshipAttendances: (WorshipAttendance & {sessionDate: string})[];
};
export const getWorshipEnrollments = (
  churchId: number,
  worshipId: string,
  params: {
    page: number;
    take: number;
    order: string;
    orderDirection: 'ASC' | 'DESC';
    groupId?: string;
    fromSessionDate: string;
    toSessionDate: string;
  },
) =>
  authorizeAxios.get(
    `${
      IS_PRODUCTION ? SERVER_URL : TEST_SERVER_URL
    }/churches/${churchId}/worships/${worshipId}/enrollments`,
    {params},
  );

export const refreshWorshipEnrollments = (
  churchId: number,
  worshipId: string,
) =>
  authorizeAxios.post(
    `${
      IS_PRODUCTION ? SERVER_URL : TEST_SERVER_URL
    }/churches/${churchId}/worships/${worshipId}/enrollments/refresh`,
  );

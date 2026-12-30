import axios from 'axios';
import {createDemoAdapter} from '../test-support/demo-api';

jest.mock('react-native-config', () => ({}));
jest.mock('@react-native-cookies/cookies', () => ({}));

const base = '/churches/-1';
const client = () => axios.create({adapter: createDemoAdapter()});

test('demo member CRUD, group filtering and cursor pagination are isolated', async () => {
  const api = client();
  const first = await api.get(`${base}/members/v2?limit=30`);
  expect(first.data.data).toHaveLength(30);
  expect(first.data.hasMore).toBe(true);
  const second = await api.get(`${base}/members/v2`, {
    params: {cursor: first.data.nextCursor, limit: 30},
  });
  expect(second.data.data).toHaveLength(6);
  const groups = await api.get(`${base}/members/v2?groupId=g1`);
  expect(
    groups.data.data.every((m: any) => ['g3', 'g4'].includes(m.groupId)),
  ).toBe(true);
  const created = await api.post(`${base}/members`, {
    name: '가상 등록 확인',
    mobilePhone: '01000009999',
  });
  const id = created.data.data.id;
  await api.patch(`${base}/members/${id}`, {name: '가상 수정 확인'});
  expect((await api.get(`${base}/members/${id}`)).data.data.name).toBe(
    '가상 수정 확인',
  );
  await api.delete(`${base}/members/${id}`);
  await expect(api.get(`${base}/members/${id}`)).rejects.toMatchObject({
    response: {status: 404},
  });
  await expect(api.get('/churches/1/members/v2')).rejects.toMatchObject({
    response: {status: 400},
  });
});

test('demo worship attendance toggles and notes persist and rates are fractions', async () => {
  const api = client();
  const session = await api.post(
    `${base}/worships/w1/sessions?sessionDate=2026-12-20`,
  );
  const path = `${base}/worships/w1/sessions/${session.data.data.id}/attendances`;
  const rows = (await api.get(`${path}/v2`)).data.data;
  const id = rows[0].id;
  await api.patch(`${path}/${id}`, {
    attendanceStatus: 'present',
    note: '가상 메모',
  });
  const updated = (await api.get(`${path}/v2`)).data.data.find(
    (r: any) => r.id === id,
  );
  expect(updated).toMatchObject({
    attendanceStatus: 'present',
    note: '가상 메모',
  });
  const overview = await api.get(`${base}/worships/w1/enrollments`, {
    params: {fromSessionDate: '2020-01-01', toSessionDate: '2099-01-01'},
  });
  expect(
    overview.data.data.every(
      (r: any) => r.attendanceRate >= 0 && r.attendanceRate <= 1,
    ),
  ).toBe(true);
});

test('demo visitation creation, editing notes and deletion persist', async () => {
  const api = client();
  const body = {
    title: '가상 등록 심방',
    status: 'reserve',
    visitationMethod: 'inPerson',
    startDate: '2026-12-20T10:00:00',
    endDate: '2026-12-20T10:30:00',
    memberIds: ['m1'],
    inChargeId: 'm2',
    visitationDetails: [{visitationContent: '초기', visitationPray: '기도'}],
  };
  const visit = await api.post(`${base}/visitations`, body);
  const path = `${base}/visitations/${visit.data.data.id}`;
  await api.patch(path, {...body, title: '수정 심방'});
  await api.patch(`${path}/details`, {visitationContent: '수정 내용'});
  expect((await api.get(path)).data.data).toMatchObject({
    title: '수정 심방',
    visitationDetails: [
      {visitationContent: '수정 내용', visitationPray: '기도'},
    ],
  });
  await api.delete(path);
  await expect(api.get(path)).rejects.toMatchObject({response: {status: 404}});
});

import axios, {
  AxiosAdapter,
  AxiosError,
  AxiosResponse,
  InternalAxiosRequestConfig,
} from 'axios';
import authorizeAxios from './authorize-axios';
import {Member} from '../models/member/member';
import {User} from '../models/user/user';
import {
  CreateVisitationBody,
  Visitation,
} from '../models/visitation/visitation';
import {Worship, WorshipAttendance} from '../models/worship/worship';
import {FamilyRecord} from './member/member-related.api';
import {getDateStringFromDate} from '../utils/date';
import {getLatestWorshipDate} from '../utils/worship-date';

export const DEMO_USER: User = {
  id: -1,
  name: '가상 관리자',
  mobilePhone: '',
  churchUser: [
    {id: -1, churchId: -1, role: 'admin', church: {id: -1, name: '가상 교회'}},
  ],
};

const originalAdapter = axios.defaults.adapter;
export const isDemoActive = () =>
  typeof authorizeAxios.defaults.adapter === 'function';
export function stopDemo() {
  authorizeAxios.defaults.adapter = originalAdapter;
}

export function createDemoAdapter(): AxiosAdapter {
  const groups = [
    {id: 'g1', name: '청년부', order: 1, childGroupIds: ['g3', 'g4']},
    {id: 'g2', name: '장년부', order: 2},
    {id: 'g3', name: '기쁨 목장', order: 1, parentGroupId: 'g1'},
    {id: 'g4', name: '사랑 목장', order: 2, parentGroupId: 'g1'},
  ];
  const officers = [
    {id: 1, name: '집사'},
    {id: 2, name: '권사'},
    {id: 3, name: '장로'},
  ];
  const names = [
    '김가은',
    '김다온',
    '박서준',
    '이하늘',
    '정하린',
    '최유나',
    '강지민',
    '윤도현',
    '한서윤',
    '오민준',
    '서지우',
    '조은우',
  ];
  const members: Member[] = Array.from({length: 36}, (_, index) => {
    const group = index % 5 === 0 ? null : groups[[1, 2, 3][index % 3]];
    const officer = officers[index % officers.length];
    return {
      id: `m${index + 1}`,
      name: `${names[index % names.length]}${
        index >= names.length
          ? ' 가상' + Math.floor(index / names.length + 1)
          : ''
      }`,
      mobilePhone: `0100000${String(index + 1).padStart(4, '0')}`,
      gender: index % 2 ? 'male' : 'female',
      birth: `199${index % 10}-03-15`,
      isLunar: false,
      groupId: group?.id,
      group,
      officerId: officer.id,
      officer,
      baptism: index % 2 ? 'baptized' : 'none',
      marriage: index % 2 ? 'married' : 'single',
      registeredAt: '2024-01-01',
      occupation: '가상 직업',
      address: '가상 주소',
    };
  });
  const worships: Worship[] = [
    {
      id: 'w1',
      title: '주일예배',
      description: '주일 오전 11시',
      worshipDay: 0,
      repeatPeriod: 1,
    },
    {
      id: 'w2',
      title: '수요예배',
      description: '수요일 저녁 7시',
      worshipDay: 3,
      repeatPeriod: 1,
    },
    {
      id: 'w3',
      title: '청년 예배',
      description: '주일 오후 2시',
      worshipDay: 0,
      repeatPeriod: 1,
      worshipTargetGroupIds: ['g1'],
    },
  ];
  const today = getDateStringFromDate(new Date());
  const visits: Visitation[] = [0, 1, 2, 3].map(index => ({
    id: `v${index + 1}`,
    title: [
      '신규 교인 방문',
      '가정 심방',
      '청년부 전화 심방',
      '새가족 정착 상담',
    ][index],
    status: ['reserve', 'inProgress', 'done', 'reserve'][index],
    visitationMethod: index === 2 ? 'remote' : 'inPerson',
    startDate: `${today}T${String(9 + index * 2).padStart(2, '0')}:00:00`,
    endDate: `${today}T${String(10 + index * 2).padStart(2, '0')}:00:00`,
    inCharge: members[(index + 1) % members.length],
    members: [members[index]],
    reports: [],
    visitationDetails: [
      {
        id: `vd${index}`,
        visitationContent: '<p>가상 심방 기록입니다.</p>',
        visitationPray: '<p>가정과 건강을 위해 기도합니다.</p>',
      },
    ],
  }));
  const families = new Map<string, FamilyRecord[]>([
    [
      members[0].id,
      [
        {
          familyMemberId: members[1].id,
          familyMember: members[1],
          relation: 'family',
        },
      ],
    ],
  ]);
  const attendance = new Map<
    string,
    Map<
      string,
      {attendanceStatus: WorshipAttendance['attendanceStatus']; note?: string}
    >
  >();
  let nextId = 100;
  const newId = (prefix: string) => `${prefix}${nextId++}`;
  const inGroup = (member: Member, id?: string) =>
    !id ||
    id === 'all' ||
    (id === 'null'
      ? !member.groupId
      : member.groupId === id ||
        groups.find(g => g.id === member.groupId)?.parentGroupId === id);
  const match = (value: string | undefined, needle?: string) =>
    !needle || (value || '').toLowerCase().includes(needle.toLowerCase());
  const resolveMember = (id: string) => members.find(m => m.id === id);
  const sorted = <T>(
    items: T[],
    key: (item: T) => string,
    direction?: string,
  ) =>
    [...items].sort(
      (a, b) =>
        key(a).localeCompare(key(b), 'ko') * (direction === 'DESC' ? -1 : 1),
    );
  const roster = (worshipId: string, date: string) => {
    const key = `${worshipId}:${date}`;
    if (!attendance.has(key)) attendance.set(key, new Map());
    const state = attendance.get(key)!;
    const targets = worships.find(
      w => w.id === worshipId,
    )?.worshipTargetGroupIds;
    return members
      .filter(m => !targets?.length || targets.some(id => inGroup(m, id)))
      .map((member, index): WorshipAttendance => {
        const status = state.get(member.id) || {
          attendanceStatus:
            index % 4 === 0 ? ('absent' as const) : ('present' as const),
        };
        return {
          id: member.id,
          ...status,
          worshipEnrollment: {
            id: `e-${member.id}`,
            memberId: member.id,
            member,
          },
        };
      });
  };
  const datesFor = (worship: Worship) =>
    Array.from({length: 5}, (_, index) => {
      const d = getLatestWorshipDate(worship.worshipDay);
      d.setDate(d.getDate() - index * 7);
      return getDateStringFromDate(d);
    });
  const toVisit = (
    body: CreateVisitationBody,
    existing?: Visitation,
  ): Visitation => ({
    id: existing?.id || newId('v'),
    title: body.title,
    status: body.status,
    visitationMethod: body.visitationMethod,
    startDate: body.startDate,
    endDate: body.endDate,
    inCharge: resolveMember(body.inChargeId),
    members: body.memberIds.map(resolveMember).filter((m): m is Member => !!m),
    visitationDetails:
      body.visitationDetails || existing?.visitationDetails || [],
    reports:
      body.receiverIds
        ?.map(resolveMember)
        .filter((m): m is Member => !!m)
        .map(receiver => ({receiver})) ||
      existing?.reports ||
      [],
  });
  return async (config: InternalAxiosRequestConfig) => {
    const [pathname, rawQuery = ''] = (config.url || '/')
      .replace(/^https?:\/\/[^/]+/, '')
      .split('?');
    const path = pathname.split('/').filter(Boolean);
    const urlParams = new Map(
      rawQuery
        .split('&')
        .filter(Boolean)
        .map(pair => {
          const [key, value = ''] = pair.split('=');
          return [decodeURIComponent(key), decodeURIComponent(value)];
        }),
    );
    const method = config.method?.toLowerCase() || 'get';
    const query = (key: string): string | undefined => {
      const value = config.params?.[key] ?? urlParams.get(key);
      return value == null || value === '' ? undefined : String(value);
    };
    const body =
      typeof config.data === 'string' && config.data.startsWith('{')
        ? JSON.parse(config.data)
        : config.data || {};
    const reply = (data: unknown, status = 200): AxiosResponse => ({
      data,
      status,
      statusText: String(status),
      headers: {},
      config,
    });
    const ok = (data: unknown, status?: number) => reply({data}, status);
    const fail = (status: number, message: string): never => {
      throw new AxiosError(
        message,
        'DEMO_ERROR',
        config,
        undefined,
        reply({message, statusCode: status, error: 'Demo API'}, status),
      );
    };
    const list = <T>(items: T[]) => {
      const take = Number(query('take') || query('limit') || 30);
      const offset = query('cursor')
        ? Number(query('cursor'))
        : (Number(query('page') || 1) - 1) * take;
      return reply({
        data: items.slice(offset, offset + take),
        nextCursor: offset + take < items.length ? String(offset + take) : null,
        hasMore: offset + take < items.length,
        totalCount: items.length,
      });
    };
    if (path.join('/') === 'me' && method === 'get') return ok(DEMO_USER);
    if (path[0] !== 'churches' || path[1] !== '-1')
      return fail(
        400,
        '가상 데이터 모드에서는 실제 교회 API를 호출할 수 없습니다.',
      );
    const [, , domain, id, sub, value, resource, record] = path;
    if (domain === 'management' && method === 'get') {
      if (id === 'groups')
        return list(
          groups.filter(g => g.parentGroupId === query('parentGroupId')),
        );
      if (id === 'officers') return list(officers);
    }
    if (domain === 'members') {
      if (id === 'v2' && method === 'get') {
        const matchesField = (
          field: string | number | undefined,
          key: string,
        ) => !query(key) || query(key)!.split(',').includes(String(field));
        const inRange = (
          field: string | undefined,
          start: string,
          end: string,
        ) =>
          (!query(start) || (!!field && field >= query(start)!)) &&
          (!query(end) || (!!field && field <= query(end)!));
        return list(
          sorted(
            members.filter(
              m =>
                inGroup(m, query('groupId')) &&
                (match(m.name, query('search')) ||
                  match(m.mobilePhone, query('search')?.replace(/-/g, ''))) &&
                matchesField(m.officerId, 'officerIds') &&
                matchesField(m.marriage, 'marriageStatuses') &&
                matchesField(m.baptism, 'baptismStatuses') &&
                inRange(m.birth, 'birthFrom', 'birthTo') &&
                inRange(m.registeredAt, 'registeredFrom', 'registeredTo'),
            ),
            m => m.name,
            query('sortDirection'),
          ),
        );
      }
      if (!id && method === 'post') {
        const member = {...body, id: newId('m')} as Member;
        members.push(member);
        return ok(member, 201);
      }
      const member = resolveMember(id);
      if (!member) return fail(404, '교인을 찾을 수 없습니다.');
      if (!sub) {
        if (method === 'get') return ok(member);
        if (method === 'patch') {
          Object.assign(member, body);
          return ok(member);
        }
        if (method === 'delete') {
          members.splice(members.indexOf(member), 1);
          return ok(null, 204);
        }
      }
      if (sub === 'family') {
        const entries = families.get(id) || [];
        families.set(id, entries);
        if (method === 'get') return list(entries);
        if (method === 'post') {
          const relative = resolveMember(body.familyMemberId);
          if (!relative) return fail(404, '가족을 찾을 수 없습니다.');
          entries.push({
            familyMemberId: relative.id,
            familyMember: relative,
            relation: body.relation,
          });
          return ok(null, 201);
        }
        const row = entries.find(f => f.familyMemberId === value);
        if (!row) return fail(404, '가족을 찾을 수 없습니다.');
        if (method === 'patch') {
          row.relation = body.relation;
          return ok(row);
        }
        if (method === 'delete') {
          entries.splice(entries.indexOf(row), 1);
          return ok(null, 204);
        }
      }
      if (sub === 'histories' && method === 'get')
        return list(
          value === 'groups' && member.group
            ? [
                {
                  id: `h-${id}`,
                  groupSnapShot: member.group.name,
                  startDate: '2024-01-01',
                },
              ]
            : [],
        );
      if (sub === 'worship' && value === 'available') return ok(worships);
      if (sub === 'worship' && value === 'attendances') {
        const worship =
          worships.find(w => w.id === query('worshipId')) || worships[0];
        return list(
          datesFor(worship).flatMap(date =>
            roster(worship.id, date)
              .filter(row => row.id === id)
              .map(row => ({
                ...row,
                id: `${date}-${id}`,
                sessionDate: date,
                worshipSession: {sessionDate: date, title: worship.title},
              })),
          ),
        );
      }
    }
    if (domain === 'visitations') {
      if (!id && method === 'get')
        return list(
          sorted(
            visits.filter(
              v =>
                match(v.title, query('title')) &&
                (!query('status') || v.status === query('status')) &&
                (!query('memberId') ||
                  v.members.some(m => m.id === query('memberId'))) &&
                (!query('inChargeId') ||
                  v.inCharge?.id === query('inChargeId')) &&
                (!query('fromStartDate') ||
                  v.startDate.slice(0, 10) >= query('fromStartDate')!) &&
                (!query('toStartDate') ||
                  v.startDate.slice(0, 10) <= query('toStartDate')!),
            ),
            v => v.startDate,
            query('orderDirection'),
          ),
        );
      if (!id && method === 'post') {
        const visit = toVisit(body);
        visits.push(visit);
        return ok(visit, 201);
      }
      const visit = visits.find(v => v.id === id);
      if (!visit) return fail(404, '심방을 찾을 수 없습니다.');
      if (method === 'get') return ok(visit);
      if (method === 'delete') {
        visits.splice(visits.indexOf(visit), 1);
        return ok(null, 204);
      }
      if (method === 'patch' && sub === 'details') {
        visit.visitationDetails = [{...visit.visitationDetails[0], ...body}];
        return ok(visit);
      }
      if (
        method === 'patch' &&
        (sub === 'add-receivers' || sub === 'delete-receivers')
      ) {
        const existing = new Set(visit.reports?.map(r => r.receiver.id));
        for (const receiverId of body.receiverIds || []) {
          if (sub === 'add-receivers') existing.add(receiverId);
          else existing.delete(receiverId);
        }
        visit.reports = Array.from(existing)
          .map(resolveMember)
          .filter((m): m is Member => !!m)
          .map(receiver => ({receiver}));
        return ok(visit);
      }
      if (method === 'patch') {
        if (body.memberIds) Object.assign(visit, toVisit(body, visit));
        else Object.assign(visit, body);
        return ok(visit);
      }
    }
    if (domain === 'worships') {
      if (!id && method === 'get') return list(worships);
      const worship = worships.find(w => w.id === id);
      if (!worship) return fail(404, '예배를 찾을 수 없습니다.');
      if (!sub && method === 'get') return ok(worship);
      if (sub === 'statistics' && method === 'get') {
        const from = query('from');
        const to = query('to');
        const groupId = query('groupId');
        const dates = datesFor(worship).filter(
          date => (!from || date >= from) && (!to || date <= to),
        );
        const records = dates.flatMap(date =>
          roster(id, date).filter(row =>
            inGroup(row.worshipEnrollment.member, groupId),
          ),
        );
        const period = records.length
          ? Math.round(
              (records.filter(row => row.attendanceStatus === 'present')
                .length /
                records.length) *
                100,
            )
          : 0;
        return reply({attendanceRate: {period}});
      }
      if (sub === 'enrollments') {
        const dates = datesFor(worship).filter(
          date =>
            (!query('fromSessionDate') || date >= query('fromSessionDate')!) &&
            (!query('toSessionDate') || date <= query('toSessionDate')!),
        );
        const rows = members
          .filter(
            m =>
              inGroup(m, query('groupId')) &&
              (!worship.worshipTargetGroupIds?.length ||
                worship.worshipTargetGroupIds.some(g => inGroup(m, g))),
          )
          .map(member => {
            const history = dates.flatMap(date =>
              roster(id, date)
                .filter(r => r.id === member.id)
                .map(r => ({...r, id: `${date}-${r.id}`, sessionDate: date})),
            );
            return {
              id: `e-${member.id}`,
              member,
              attendanceRate: history.length
                ? history.filter(r => r.attendanceStatus === 'present').length /
                  history.length
                : 0,
              worshipAttendances: history,
            };
          });
        if (query('order') === 'attendanceRate') {
          return list(
            [...rows].sort(
              (a, b) =>
                (a.attendanceRate - b.attendanceRate) *
                (query('orderDirection') === 'DESC' ? -1 : 1),
            ),
          );
        }
        return list(
          sorted(
            rows,
            row =>
              query('order') === 'name'
                ? row.member.name
                : `${row.member.group?.name || ''} ${row.member.name}`,
            query('orderDirection'),
          ),
        );
      }
      if (sub === 'sessions' && !value && method === 'post') {
        const date = query('sessionDate') || today;
        return ok({id: date, worshipId: id, sessionDate: date}, 201);
      }
      if (sub === 'sessions' && resource === 'attendances') {
        const rows = roster(id, value);
        if (method === 'get')
          return list(
            rows.filter(r =>
              inGroup(r.worshipEnrollment.member, query('groupId')),
            ),
          );
        if (method === 'patch') {
          const state = attendance.get(`${id}:${value}`)!;
          if (record === 'all-attended')
            rows.forEach(r =>
              state.set(r.id, {attendanceStatus: 'present', note: r.note}),
            );
          else {
            const row = rows.find(r => r.id === record);
            if (!row) return fail(404, '출석 기록을 찾을 수 없습니다.');
            state.set(record, {
              attendanceStatus: body.attendanceStatus ?? row.attendanceStatus,
              note: body.note ?? row.note,
            });
          }
          return ok(null);
        }
      }
    }
    return fail(
      404,
      `가상 데이터 미지원 요청: ${method.toUpperCase()} ${pathname}`,
    );
  };
}

export function startDemo() {
  if (!__DEV__) return;
  authorizeAxios.defaults.adapter = createDemoAdapter();
}

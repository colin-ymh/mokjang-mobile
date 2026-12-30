import type {
  Church,
  Manager,
  Template,
  PermissionUnit,
  JoinRequest,
} from '../src/api/management/management.api';
import {
  AxiosAdapter,
  AxiosError,
  AxiosResponse,
  InternalAxiosRequestConfig,
} from 'axios';
import {Member} from '../src/models/member/member';
import {User} from '../src/models/user/user';
import {
  CreateVisitationBody,
  Visitation,
} from '../src/models/visitation/visitation';
import {Worship, WorshipAttendance} from '../src/models/worship/worship';
import {FamilyRecord} from '../src/api/member/member-related.api';
import {getDateStringFromDate} from '../src/utils/date';
import {getLatestWorshipDate} from '../src/utils/worship-date';

export const DEMO_USER: User = {
  id: -1,
  name: '가상 관리자',
  mobilePhone: '',
  churchUser: [
    {id: -1, churchId: -1, role: 'admin', church: {id: -1, name: '가상 교회'}},
  ],
};

export function createDemoAdapter(): AxiosAdapter {
  type DemoOrganization = {
    id: string;
    name: string;
    order: number;
    parentGroupId?: string;
    childGroupIds?: string[];
    leaderMemberId?: string;
    leaderMember?: Member;
  };
  const groups: DemoOrganization[] = [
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
  const officerRecords: DemoOrganization[] = officers.map((officer, index) => ({
    ...officer,
    id: String(officer.id),
    order: index + 1,
  }));
  const ministryGroups: DemoOrganization[] = [
    {id: 'mg1', name: '예배 사역', order: 1},
    {id: 'mg2', name: '찬양팀', order: 1, parentGroupId: 'mg1'},
  ];
  const services: {id: string; name: string; groupId: string}[] = [
    {id: 'ms1', name: '인도', groupId: 'mg2'},
    {id: 'ms2', name: '보컬', groupId: 'mg2'},
  ];
  const ministryAssignments = new Map<
    string,
    {memberId: string; ministryId?: string}[]
  >();
  const units: PermissionUnit[] = [
    {id: 1, domain: 'member', action: 'read'},
    {id: 2, domain: 'worshipAttendance', action: 'write'},
    {id: 3, domain: 'visitation', action: 'read'},
  ];
  const templates: Template[] = [
    {
      id: 'role1',
      title: '부서 관리자',
      description: '담당 그룹 교인 및 출석 관리',
      unitIds: [1, 2],
      permissionUnits: units.slice(0, 2),
    },
  ];
  const church: Church = {
    name: '가상 교회',
    pastor: '김은호',
    phone: '02-000-0000',
    address: '서울시 중구',
    detailAddress: '2층',
    identifyNumber: '000-00-00000',
    denomination: '예장',
    memberCount: 36,
    groupCount: groups.length,
    ministryGroupCount: ministryGroups.length,
  };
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
  const inGroup = (member: Member, id?: string) => {
    if (!id || id === 'all') return true;
    if (id === 'null') return !member.groupId;
    let current = member.groupId;
    while (current) {
      if (current === id) return true;
      current = groups.find(group => group.id === current)?.parentGroupId;
    }
    return false;
  };
  const managers: Manager[] = [
    {
      id: '-1',
      role: 'owner',
      user: {name: '가상 관리자'},
      isPermissionActive: true,
      joinedAt: '2024-01-01',
    },
    {
      id: 'user2',
      role: 'manager',
      member: members[1],
      isPermissionActive: true,
      joinedAt: '2024-11-03',
      permissionTemplate: templates[0],
      permissionScopes: [{group: {id: 'g1', name: '청년부'}}],
    },
  ];
  const joins: JoinRequest[] = [
    {
      id: 'j1',
      user: {name: '윤지안', mobilePhone: '01000000000'},
      createdAt: '2026-12-20',
    },
  ];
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
    if (!domain) {
      if (method === 'get')
        return ok({
          ...church,
          memberCount: members.length,
          groupCount: groups.length,
          ministryGroupCount: ministryGroups.length,
        });
      if (method === 'patch') {
        Object.assign(church, body);
        return ok(church);
      }
    }
    if (domain === 'refresh-member-count' && method === 'patch')
      return ok({memberCount: members.length});
    if (domain === 'management') {
      const records =
        id === 'groups'
          ? groups
          : id === 'officers'
          ? officerRecords
          : id === 'ministry-groups'
          ? ministryGroups
          : undefined;
      if (!records) return fail(404, '조직을 찾을 수 없습니다.');
      const ministry = id === 'ministry-groups';
      const parentKey = ministry ? 'parentMinistryGroupId' : 'parentGroupId';
      const memberList = (groupId: string) => {
        if (ministry) {
          const assignments = ministryAssignments.get(groupId) ?? [];
          return members
            .filter(member =>
              assignments.some(item => item.memberId === member.id),
            )
            .map(member => ({
              ...member,
              ministries: services.filter(service =>
                assignments.some(
                  item =>
                    item.memberId === member.id &&
                    item.ministryId === service.id,
                ),
              ),
            }));
        }
        return members.filter(member =>
          id === 'officers'
            ? String(member.officer?.id) === groupId
            : member.groupId === groupId,
        );
      };
      if (!sub) {
        if (method === 'get')
          return list(
            records
              .filter(item => item.parentGroupId === query(parentKey))
              .sort((a, b) => a.order - b.order)
              .map(item => ({
                ...item,
                [ministry ? 'childMinistryGroupIds' : 'childGroupIds']: records
                  .filter(child => child.parentGroupId === item.id)
                  .map(child => child.id),
                membersCount: memberList(item.id).length,
              })),
          );
        if (method === 'post') {
          const parentGroupId = body[parentKey] ?? undefined;
          const item: DemoOrganization = {
            id: newId('org'),
            name: body.name,
            order:
              records.filter(
                organization => organization.parentGroupId === parentGroupId,
              ).length + 1,
            parentGroupId,
          };
          records.push(item);
          return ok(item, 201);
        }
      }
      if (sub === 'refresh-count' && method === 'patch')
        return ok({count: records.length});
      if (sub === 'unassigned-member' && method === 'get')
        return list(
          members.filter(member =>
            ministry
              ? !Array.from(ministryAssignments.values()).some(items =>
                  items.some(item => item.memberId === member.id),
                )
              : id === 'officers'
              ? !member.officer
              : !member.groupId,
          ),
        );
      const group = records.find(item => item.id === sub);
      if (!group) return fail(404, '조직을 찾을 수 없습니다.');
      if (!value && method === 'get') return ok(group);
      if (!value && method === 'delete') {
        if (
          memberList(group.id).length ||
          records.some(item => item.parentGroupId === group.id)
        )
          return fail(409, '구성원 또는 하위 조직이 있습니다.');
        records.splice(records.indexOf(group), 1);
        return ok(null);
      }
      if (value === 'name' && method === 'patch') {
        group.name = body.name;
        return ok(group);
      }
      if (value === 'leader' && method === 'patch') {
        group.leaderMemberId =
          body.newLeaderMemberId ?? body.newMinistryGroupLeaderId;
        group.leaderMember = members.find(
          member => member.id === group.leaderMemberId,
        );
        return ok(group);
      }
      if (value === 'structure' && method === 'patch') {
        const parent =
          body[parentKey] === undefined
            ? group.parentGroupId
            : body[parentKey] ?? undefined;
        let ancestor = parent;
        while (ancestor) {
          if (ancestor === group.id)
            return fail(400, '하위 조직으로 이동할 수 없습니다.');
          ancestor = records.find(item => item.id === ancestor)?.parentGroupId;
        }
        const oldParent = group.parentGroupId;
        group.parentGroupId = parent;
        if (oldParent !== parent)
          records
            .filter(item => item.parentGroupId === oldParent)
            .sort((a, b) => a.order - b.order)
            .forEach((item, i) => {
              item.order = i + 1;
            });
        const siblings = records
          .filter(item => item !== group && item.parentGroupId === parent)
          .sort((a, b) => a.order - b.order);
        siblings.splice(Math.max(0, Number(body.order) - 1), 0, group);
        siblings.forEach((item, i) => {
          item.order = i + 1;
        });
        return ok(group);
      }
      if (value === 'members') {
        if (method === 'get')
          return list(
            sorted(
              memberList(group.id),
              member => member.name,
              query('orderDirection'),
            ),
          );
        if (method === 'patch') {
          if (ministry) {
            const previous = ministryAssignments.get(group.id) ?? [];
            ministryAssignments.set(group.id, [
              ...previous.filter(
                item =>
                  !body.members.some(
                    (incoming: {memberId: string}) =>
                      incoming.memberId === item.memberId,
                  ),
              ),
              ...body.members,
            ]);
          } else {
            members
              .filter(member => body.memberIds.includes(member.id))
              .forEach(member => {
                if (id === 'officers')
                  member.officer = {id: Number(group.id), name: group.name};
                else {
                  member.groupId = group.id;
                  member.group = group;
                }
              });
          }
          return ok(null);
        }
      }
      if (value === 'ministries' && ministry) {
        if (!resource && method === 'get')
          return list(services.filter(item => item.groupId === group.id));
        if (!resource && method === 'post') {
          services.push({id: newId('ms'), name: body.name, groupId: group.id});
          return ok(null, 201);
        }
        const service = services.find(
          item => item.id === resource && item.groupId === group.id,
        );
        if (!service) return fail(404, '사역을 찾을 수 없습니다.');
        if (record === 'members') {
          const assigned = ministryAssignments.get(group.id) ?? [];
          const remaining = assigned.filter(
            item =>
              item.memberId !== body.memberId || item.ministryId !== service.id,
          );
          if (method === 'patch')
            remaining.push({memberId: body.memberId, ministryId: service.id});
          ministryAssignments.set(group.id, remaining);
        } else if (method === 'patch') service.name = body.name;
        else if (method === 'delete')
          services.splice(services.indexOf(service), 1);
        return ok(null);
      }
    }
    if (domain === 'managers' || domain === 'church-users') {
      if (!id && method === 'get')
        return list(
          managers.filter(
            person =>
              match(person.member?.name ?? person.user?.name, query('name')) &&
              (!query('isPermissionActive') ||
                String(person.isPermissionActive) ===
                  query('isPermissionActive')),
          ),
        );
      const person = managers.find(item => item.id === id);
      if (!person) return fail(404, '관리자를 찾을 수 없습니다.');
      if (method === 'get') return ok(person);
      if (method === 'patch') {
        if (sub === 'permission-scope') {
          if (person.role === 'owner')
            return fail(403, '소유자의 범위는 변경할 수 없습니다.');
          person.permissionScopes = body.isAllGroups
            ? [{isAllGroups: true}]
            : groups
                .filter(group => body.groupIds.includes(group.id))
                .map(group => ({group: {id: group.id, name: group.name}}));
        }
        if (sub === 'assign-permission-template')
          person.permissionTemplate = templates.find(
            item => item.id === body.permissionTemplateId,
          );
        if (sub === 'unassign-permission-template')
          person.permissionTemplate = undefined;
        if (sub === 'toggle-permission-activity')
          person.isPermissionActive = !person.isPermissionActive;
        if (sub === 'link-member' || sub === 'change-member')
          person.member = resolveMember(body.linkMemberId ?? body.memberId);
        if (sub === 'unlink-member') person.member = undefined;
        if (sub === 'leave-church')
          managers.splice(managers.indexOf(person), 1);
        return ok(person);
      }
    }
    if (domain === 'permissions') {
      if (id === 'units' && method === 'get') return list(units);
      if (id === 'templates') {
        if (!sub && method === 'get') return list(templates);
        if (!sub && method === 'post') {
          const item: Template = {
            id: newId('role'),
            title: body.title,
            description: body.description,
            unitIds: body.unitIds,
            permissionUnits: units.filter(unit =>
              body.unitIds.includes(unit.id),
            ),
          };
          templates.push(item);
          return ok(item, 201);
        }
        const item = templates.find(entry => entry.id === sub);
        if (!item) return fail(404, '권한 유형을 찾을 수 없습니다.');
        if (value === 'managers' && method === 'get')
          return list(
            managers.filter(
              person => person.permissionTemplate?.id === item.id,
            ),
          );
        if (method === 'get') return ok(item);
        if (method === 'patch') {
          Object.assign(item, body, {
            permissionUnits: units.filter(unit =>
              body.unitIds?.includes(unit.id),
            ),
          });
          return ok(item);
        }
        if (method === 'delete') {
          templates.splice(templates.indexOf(item), 1);
          return ok(null);
        }
      }
    }
    if (domain === 'join') {
      if (!id && method === 'get') return list(joins);
      const request = joins.find(item => item.id === id);
      if (
        request &&
        method === 'patch' &&
        (sub === 'approve' || sub === 'reject')
      ) {
        if (sub === 'approve' && !resolveMember(body.linkMemberId))
          return fail(400, '연결할 교인을 선택하세요.');
        joins.splice(joins.indexOf(request), 1);
        return ok(null);
      }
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
      if (!id && method === 'get') {
        const order = query('order');
        if (order !== 'title' && order !== 'worshipDay') return list(worships);
        const direction = query('orderDirection') === 'DESC' ? -1 : 1;
        return list(
          [...worships].sort(
            (a, b) =>
              direction *
              (order === 'title'
                ? a.title.localeCompare(b.title)
                : a.worshipDay - b.worshipDay),
          ),
        );
      }
      if (!id && method === 'post') {
        const created = {...body, id: newId('worship')} as Worship;
        worships.push(created);
        return ok(created, 201);
      }
      const worship = worships.find(w => w.id === id);
      if (!worship) return fail(404, '예배를 찾을 수 없습니다.');
      if (!sub && method === 'get') return ok(worship);
      if (!sub && method === 'patch') {
        Object.assign(worship, body);
        return ok(worship);
      }
      if (!sub && method === 'delete') {
        worships.splice(worships.indexOf(worship), 1);
        return ok({});
      }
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
        return reply({
          attendanceRate: {period},
          memberCount: new Set(
            records.map(row => row.worshipEnrollment.member.id),
          ).size,
        });
      }
      if (sub === 'enrollments' && value === 'refresh' && method === 'post')
        return ok({});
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

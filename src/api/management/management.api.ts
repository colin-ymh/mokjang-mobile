import {isAxiosError} from 'axios';
import {getAge, getDateFromString} from '../../utils/date';
import {MemberApi} from '../member/member.api';
import authorizeAxios from '../authorize-axios';
import {IS_PRODUCTION, SERVER_URL, TEST_SERVER_URL} from '../../constants/env';
import {Member} from '../../models/member/member';

export type Query = Record<string, string | number | boolean | undefined>;
export type Church = {
  name: string;
  joinCode?: string;
  pastor: string;
  phone: string;
  address: string;
  detailAddress: string;
  identifyNumber: string;
  denomination: string;
  memberCount: number;
  groupCount: number;
  ministryGroupCount: number;
};
export type CreateChurchInput = Pick<
  Church,
  'name' | 'identifyNumber' | 'phone' | 'denomination' | 'address' | 'pastor'
> & {detailAddress?: string};
export type PermissionUnit = {id: number; domain: string; action: string};
export type Template = {
  id: string;
  title: string;
  description: string;
  memberCount?: number;
  unitIds?: number[];
  permissionUnits?: PermissionUnit[];
};
export type Manager = {
  id: string;
  role: string;
  isPermissionActive?: boolean;
  joinedAt?: string;
  user?: {name?: string; mobilePhone?: string};
  member?: Member;
  permissionTemplate?: Template;
  permissionScopes?: {
    isAllGroups?: boolean;
    group?: {id: string; name: string} | null;
  }[];
};
export type JoinRequest = {
  id: string;
  user?: {name?: string; mobilePhone?: string};
  createdAt?: string;
};
export type ManagementMember = Member & {
  age?: number;
  ministries?: {id: string; name: string}[];
};
export type OrganizationKind = 'group' | 'officer' | 'ministry';
export type Organization = {
  id: string;
  name: string;
  order?: number;
  membersCount?: number;
  leaderMemberId?: string;
  leaderMember?: Member;
  childGroupIds?: string[];
  childGroups?: Organization[];
  childMinistryGroupIds?: string[];
  childMinistryGroups?: Organization[];
};
export type OrganizationRow = {
  value: string;
  name: string;
  label: string;
  ancestorIds: string[];
  record: Organization;
};
export const organizationPaths = {
  group: '/management/groups',
  officer: '/management/officers',
  ministry: '/management/ministry-groups',
} as const;
export const organizationParent = {
  group: 'parentGroupId',
  ministry: 'parentMinistryGroupId',
} as const;

const base = IS_PRODUCTION ? SERVER_URL : TEST_SERVER_URL;
const url = (churchId: number, path: string) =>
  `${base}/churches/${churchId}${path}`;
const unwrap = <T>(body: T | {data: T}): T =>
  body && typeof body === 'object' && 'data' in body ? body.data : body;

type OrganizationListener = (
  churchId: number,
  rows?: readonly OrganizationRow[],
) => void;
const organizationListeners = new Set<OrganizationListener>();
export function subscribeToOrganizationChanges(listener: OrganizationListener) {
  organizationListeners.add(listener);
  return () => {
    organizationListeners.delete(listener);
  };
}

function serializeOrganizationId(
  parent: string | null,
): string | number | null {
  const numericParent = parent === null ? NaN : Number(parent);
  return parent !== null &&
    /^\d+$/.test(parent) &&
    Number.isSafeInteger(numericParent) &&
    numericParent > 0
    ? numericParent
    : parent;
}

export const management = {
  async createChurch(input: CreateChurchInput) {
    try {
      await authorizeAxios.get(`${base}/subscribe/current`);
    } catch (error) {
      if (!isAxiosError(error) || error.response?.status !== 404) throw error;
      await authorizeAxios.post(`${base}/subscribe/trial`);
    }
    await authorizeAxios.post(`${base}/churches`, input);
  },
  async approveJoinRequest(
    churchId: number,
    requestId: string,
    memberId: string,
  ) {
    await management.write(churchId, 'patch', `/join/${requestId}/approve`, {
      linkMemberId: serializeOrganizationId(memberId),
      userRole: 'manager',
    });
  },
  async requestChurchJoin(joinCode: string) {
    await authorizeAxios.post(`${base}/churches/join`, {joinCode});
  },
  async get<T>(churchId: number, path: string, params?: Query): Promise<T> {
    const response = await authorizeAxios.get<T | {data: T}>(
      url(churchId, path),
      {params},
    );
    return unwrap(response.data);
  },
  async list<T extends {id: string | number}>(
    churchId: number,
    path: string,
    params?: Query,
  ): Promise<T[]> {
    const seen = new Set<string>();
    const rows: T[] = [];
    for (let page = 1; ; page++) {
      const batch = await management.get<T[]>(churchId, path, {
        ...params,
        page,
        take: 30,
      });
      if (!Array.isArray(batch)) throw new Error('Invalid list response');
      let added = 0;
      for (const item of batch) {
        const id = String(item.id);
        if (seen.has(id)) continue;
        seen.add(id);
        rows.push(item);
        added++;
      }
      if (batch.length < 30 || !added) return rows;
    }
  },
  async createOrganization(
    churchId: number,
    kind: OrganizationKind,
    name: string,
    parent: string | null,
  ) {
    await management.write(churchId, 'post', organizationPaths[kind], {
      name,
      ...(kind === 'officer' || parent === null
        ? {}
        : {[organizationParent[kind]]: serializeOrganizationId(parent)}),
    });
  },
  async setOrganizationLeader(
    churchId: number,
    kind: Exclude<OrganizationKind, 'officer'>,
    organizationId: string,
    memberId: string,
    startDate: string,
  ) {
    await management.write(
      churchId,
      'patch',
      `${organizationPaths[kind]}/${organizationId}/leader`,
      {
        [kind === 'group' ? 'newLeaderMemberId' : 'newMinistryGroupLeaderId']:
          serializeOrganizationId(memberId),
        startDate,
      },
    );
  },
  async moveOrganization(
    churchId: number,
    kind: OrganizationKind,
    id: string,
    move: {parent: string | null; order: number},
    previousParent: string | null,
    confirmedRows?: readonly OrganizationRow[],
  ) {
    const parent = move.parent;
    await management.write(
      churchId,
      'patch',
      `${organizationPaths[kind]}/${id}/structure`,
      {
        order: move.order,
        ...(kind !== 'officer' && previousParent !== parent
          ? {[organizationParent[kind]]: serializeOrganizationId(parent)}
          : {}),
      },
      confirmedRows,
    );
  },
  async write(
    churchId: number,
    method: 'post' | 'patch' | 'delete',
    path: string,
    data?: object,
    confirmedGroups?: readonly OrganizationRow[],
  ) {
    await authorizeAxios.request({url: url(churchId, path), method, data});
    if (
      /^\/management\/groups(?:$|\/[^/]+(?:\/(?:name|structure))?$)/.test(path)
    ) {
      organizationReads.delete(`${churchId}:group`);
      organizationListeners.forEach(listener =>
        listener(churchId, confirmedGroups),
      );
    }
  },
};

const organizationReads = new Map<string, Promise<OrganizationRow[]>>();

export function getOrganizations(churchId: number, kind: OrganizationKind) {
  const key = `${churchId}:${kind}`;
  const pending = organizationReads.get(key);
  if (pending) return pending;
  const request = loadOrganizations(churchId, kind).finally(() => {
    if (organizationReads.get(key) === request) organizationReads.delete(key);
  });
  organizationReads.set(key, request);
  return request;
}

async function loadOrganizations(
  churchId: number,
  kind: OrganizationKind,
): Promise<OrganizationRow[]> {
  const visited = new Set<string>();
  const rows: OrganizationRow[] = [];
  async function visit(
    ancestors: string[],
    parentLabel: string,
    embeddedItems?: Organization[],
  ) {
    const parentId = ancestors[ancestors.length - 1];
    const params =
      parentId && kind !== 'officer'
        ? {[organizationParent[kind]]: parentId}
        : undefined;
    const items =
      embeddedItems ??
      (await management.list<Organization>(
        churchId,
        organizationPaths[kind],
        params,
      ));
    for (const record of [...items].sort(
      (a, b) => (a.order ?? 0) - (b.order ?? 0),
    )) {
      const value = String(record.id);
      if (visited.has(value)) continue;
      visited.add(value);
      const label = parentLabel
        ? `${parentLabel} / ${record.name}`
        : record.name;
      rows.push({
        value,
        name: record.name,
        label,
        ancestorIds: ancestors,
        record,
      });
      const children =
        kind === 'group' ? record.childGroups : record.childMinistryGroups;
      const ids =
        kind === 'group' ? record.childGroupIds : record.childMinistryGroupIds;
      if (kind !== 'officer' && (children?.length || ids?.length)) {
        const embeddedChildren =
          kind === 'ministry' &&
          children?.length &&
          (!ids ||
            ids.every(id =>
              children.some(child => String(child.id) === String(id)),
            ))
            ? children
            : undefined;
        await visit([...ancestors, value], label, embeddedChildren);
      }
    }
  }
  await visit([], '');
  return rows;
}

export function updateScopeSelection(
  selected: readonly string[],
  id: string,
  rows: readonly OrganizationRow[],
) {
  if (selected.includes(id)) return selected.filter(value => value !== id);
  const row = rows.find(item => item.value === id);
  if (!row || row.ancestorIds.some(ancestor => selected.includes(ancestor)))
    return [...selected];
  const descendants = new Set(
    rows.filter(item => item.ancestorIds.includes(id)).map(item => item.value),
  );
  return [...selected.filter(value => !descendants.has(value)), id];
}

export const organizationNestDelayMs = 1200;

export function isOrganizationNestZone(distance: number) {
  return distance >= 0.28 && distance <= 0.72;
}

export function getOrganizationDropPosition(
  distance: number,
  hoverDuration?: number,
) {
  if (
    isOrganizationNestZone(distance) &&
    hoverDuration !== undefined &&
    hoverDuration >= organizationNestDelayMs
  )
    return 'inside';
  return distance < 0.5 ? 'before' : 'after';
}

export const maxGroupDepth = 5;

export function getOrganizationMove(
  rows: readonly OrganizationRow[],
  sourceId: string,
  targetId: string,
  position: 'before' | 'inside' | 'after',
  maxDepth?: number,
) {
  const source = rows.find(row => row.value === sourceId);
  const target = rows.find(row => row.value === targetId);
  if (
    !source ||
    !target ||
    source === target ||
    target.ancestorIds.includes(sourceId)
  )
    return;
  if (maxDepth !== undefined) {
    const destinationDepth =
      target.ancestorIds.length + (position === 'inside' ? 2 : 1);
    const depthChange = destinationDepth - (source.ancestorIds.length + 1);
    if (
      destinationDepth > maxDepth ||
      rows.some(
        row =>
          row.ancestorIds.includes(sourceId) &&
          row.ancestorIds.length + 1 + depthChange > maxDepth,
      )
    )
      return;
  }
  const sourceParent = source.ancestorIds.at(-1) ?? null;
  const parent =
    position === 'inside' ? target.value : target.ancestorIds.at(-1) ?? null;
  const siblings = rows.filter(
    row => (row.ancestorIds.at(-1) ?? null) === parent,
  );
  const sourceIndex = siblings.indexOf(source);
  if (position === 'inside') {
    if (siblings.at(-1) === source) return;
    const last = siblings.at(-1);
    return {
      parent,
      order: last ? (last.record.order ?? siblings.length) + 1 : 1,
    };
  }
  const targetIndex = siblings.indexOf(target);
  const after = position === 'after';
  if (sourceIndex >= 0 && sourceIndex === targetIndex + (after ? 1 : -1))
    return;
  return {
    parent,
    order: Math.max(
      1,
      (target.record.order ?? targetIndex + 1) +
        Number(after) -
        Number(sourceParent === parent && sourceIndex < targetIndex),
    ),
  };
}

export function applyOrganizationMove(
  rows: readonly OrganizationRow[],
  sourceId: string,
  move: {parent: string | null; order: number},
): OrganizationRow[] {
  const source = rows.find(row => row.value === sourceId);
  if (!source) return [...rows];

  const children = new Map<string | null, OrganizationRow[]>();
  for (const row of rows) {
    if (row.value === sourceId) continue;
    const parent = row.ancestorIds.at(-1) ?? null;
    const siblings = children.get(parent) ?? [];
    siblings.push(row);
    children.set(parent, siblings);
  }
  const destination = children.get(move.parent) ?? [];
  destination.splice(move.order - 1, 0, source);
  children.set(move.parent, destination);

  const flatten = (
    parent: string | null,
    ancestors: string[],
    parentLabel: string,
  ): OrganizationRow[] =>
    (children.get(parent) ?? []).flatMap((row, index) => {
      const label = parentLabel ? `${parentLabel} / ${row.name}` : row.name;
      return [
        {
          ...row,
          ancestorIds: ancestors,
          label,
          record: {...row.record, order: index + 1},
        },
        ...flatten(row.value, [...ancestors, row.value], label),
      ];
    });

  return flatten(null, [], '');
}

export async function getAllSettingsMembers(
  churchId: number,
  order: string,
  direction: string,
): Promise<ManagementMember[]> {
  const memberApi = new MemberApi();
  const items: ManagementMember[] = [];
  const cursors = new Set<string>();
  let cursor: string | undefined;
  while (true) {
    const result = await memberApi.getMembers({
      churchId,
      cursor,
      sortDirection: direction === 'DESC' ? 'DESC' : 'ASC',
    });
    const response = result.data as {
      data: ManagementMember[];
      hasMore?: boolean;
      nextCursor?: string;
    };
    if (!Array.isArray(response.data))
      throw new Error('Invalid member response');
    items.push(...response.data);
    if (!response.hasMore) break;
    if (!response.nextCursor || cursors.has(response.nextCursor))
      throw new Error('Invalid member cursor');
    cursor = response.nextCursor;
    cursors.add(cursor);
  }
  if (order === 'name') return items;
  const scale = direction === 'DESC' ? -1 : 1;
  const age = (member: ManagementMember) =>
    member.age ?? getAge(getDateFromString(member.birth || ''));
  return items.sort(
    (a, b) =>
      scale *
      (order === 'age'
        ? age(a) - age(b)
        : (a.officer?.name ?? '').localeCompare(b.officer?.name ?? '')),
  );
}

import authorizeAxios from '../src/api/authorize-axios';
import {getOrganizationPreviewOffsets} from '../src/utils/organization-drag-preview';
import axios, {type InternalAxiosRequestConfig} from 'axios';
import {createDemoAdapter} from '../test-support/demo-api';
import {
  applyOrganizationMove,
  getOrganizationMove,
  maxGroupDepth,
  getOrganizations,
  management,
  subscribeToOrganizationChanges,
  getOrganizationDropPosition,
  organizationNestDelayMs,
  OrganizationRow,
  updateScopeSelection,
} from '../src/api/management/management.api';

jest.mock('react-native-config', () => ({}));
jest.mock('@react-native-cookies/cookies', () => ({}));
const row = (
  value: string,
  ancestorIds: string[],
  order: number,
): OrganizationRow => ({
  value,
  name: value,
  label: value,
  ancestorIds,
  record: {id: value, name: value, order},
});
const rows = [
  row('a', [], 1),
  row('a1', ['a'], 1),
  row('a2', ['a'], 2),
  row('b', [], 2),
  row('c', [], 3),
];

test('selecting a parent replaces explicit descendants without removing unrelated groups', () => {
  expect(updateScopeSelection(['a1', 'a2', 'b'], 'a', rows)).toEqual([
    'b',
    'a',
  ]);
  expect(updateScopeSelection(['a', 'b'], 'a1', rows)).toEqual(['a', 'b']);
  expect(updateScopeSelection(['a', 'b'], 'a', rows)).toEqual(['b']);
});

test('organization reordering preserves parent and rejects cycles', () => {
  expect(getOrganizationMove(rows, 'a', 'c', 'after')).toEqual({
    parent: null,
    order: 3,
  });
  expect(getOrganizationMove(rows, 'b', 'a', 'inside')).toEqual({
    parent: 'a',
    order: 3,
  });
  expect(getOrganizationMove(rows, 'a1', 'c', 'before')).toEqual({
    parent: null,
    order: 3,
  });
  expect(getOrganizationMove(rows, 'a', 'a1', 'inside')).toBeUndefined();
});

test('only a sustained hover in the middle of a group enables nesting', () => {
  const delay = organizationNestDelayMs;
  expect(getOrganizationDropPosition(0.35, delay - 1)).toBe('before');
  expect(getOrganizationDropPosition(0.65, delay - 1)).toBe('after');
  expect(getOrganizationDropPosition(0.55, delay)).toBe('inside');
  expect(getOrganizationDropPosition(0.75, delay)).toBe('after');
  expect(getOrganizationDropPosition(0.45)).toBe('before');
});

test('drag preview creates a gap in both directions without moving the source block', () => {
  const locations = new Map(
    ['a', 'b', 'b1', 'c', 'd'].map((id, index) => [
      id,
      {x: 0, y: index * 50, width: 300, height: 50},
    ]),
  );
  const moving = new Set(['b', 'b1']);
  expect([...getOrganizationPreviewOffsets(locations, moving, 0)]).toEqual([
    ['a', 100],
  ]);
  expect([...getOrganizationPreviewOffsets(locations, moving, 250)]).toEqual([
    ['c', -100],
    ['d', -100],
  ]);
});

test('moving a group to a different depth repositions its whole subtree', () => {
  const tree = [...rows, row('b1', ['b'], 1)];
  const nested = applyOrganizationMove(
    tree,
    'b',
    getOrganizationMove(tree, 'b', 'a1', 'inside')!,
  );
  expect(nested.map(item => item.value)).toEqual([
    'a',
    'a1',
    'b',
    'b1',
    'a2',
    'c',
  ]);
  expect(nested.find(item => item.value === 'b1')).toMatchObject({
    ancestorIds: ['a', 'a1', 'b'],
    label: 'a / a1 / b / b1',
  });
  const promoted = applyOrganizationMove(
    nested,
    'b',
    getOrganizationMove(nested, 'b', 'c', 'after')!,
  );
  expect(promoted.map(item => item.value)).toEqual([
    'a',
    'a1',
    'a2',
    'c',
    'b',
    'b1',
  ]);
  expect(promoted.find(item => item.value === 'b1')?.ancestorIds).toEqual([
    'b',
  ]);
});

test('group moves can reach level five but cannot place a group or its subtree deeper', () => {
  const tree = [
    row('a', [], 1),
    row('a2', ['a'], 1),
    row('a3', ['a', 'a2'], 1),
    row('a4', ['a', 'a2', 'a3'], 1),
    row('a5', ['a', 'a2', 'a3', 'a4'], 1),
    row('b', [], 2),
    row('b2', ['b'], 1),
    row('c', [], 3),
  ];
  expect(
    getOrganizationMove(tree, 'c', 'a4', 'inside', maxGroupDepth)?.parent,
  ).toBe('a4');
  expect(
    getOrganizationMove(tree, 'c', 'a5', 'inside', maxGroupDepth),
  ).toBeUndefined();
  expect(
    getOrganizationMove(tree, 'b', 'a5', 'before', maxGroupDepth),
  ).toBeUndefined();
  expect(
    getOrganizationMove(tree, 'b', 'a3', 'inside', maxGroupDepth)?.parent,
  ).toBe('a3');
});

test('the demo saves manager scope separately from role and keeps owner scope protected', async () => {
  const api = axios.create({adapter: createDemoAdapter()});
  const path = '/churches/-1/managers/user2';
  await api.patch(path + '/permission-scope', {
    isAllGroups: true,
    groupIds: [],
  });
  let manager = (await api.get(path)).data.data;
  expect(manager.permissionScopes).toEqual([{isAllGroups: true}]);
  expect(manager.permissionTemplate.id).toBe('role1');
  await api.patch(path + '/permission-scope', {
    isAllGroups: false,
    groupIds: ['g2'],
  });
  manager = (await api.get(path)).data.data;
  expect(manager.permissionScopes).toEqual([
    {group: {id: 'g2', name: '장년부'}},
  ]);
  await expect(
    api.patch('/churches/-1/managers/-1/permission-scope', {
      isAllGroups: false,
      groupIds: [],
    }),
  ).rejects.toMatchObject({response: {status: 403}});
});

test('group moves send a numeric parent ID for API validation', async () => {
  const original = authorizeAxios.defaults.adapter;
  const adapter = jest.fn(async (config: InternalAxiosRequestConfig) => ({
    config,
    data: null,
    headers: {},
    status: 200,
    statusText: 'OK',
  }));
  authorizeAxios.defaults.adapter = adapter;
  try {
    await management.moveOrganization(
      5,
      'group',
      '8',
      {parent: '12', order: 2},
      '3',
    );
    expect(JSON.parse(adapter.mock.calls[0][0].data)).toEqual({
      parentGroupId: 12,
      order: 2,
    });
    await management.moveOrganization(
      5,
      'group',
      '8',
      {parent: null, order: 1},
      '12',
    );
    expect(JSON.parse(adapter.mock.calls[1][0].data)).toEqual({
      parentGroupId: null,
      order: 1,
    });
  } finally {
    authorizeAxios.defaults.adapter = original;
  }
});

test('ministry group creation and movement use the ministry parent field with a numeric ID', async () => {
  const original = authorizeAxios.defaults.adapter;
  const adapter = jest.fn(async (config: InternalAxiosRequestConfig) => ({
    config,
    data: null,
    headers: {},
    status: 200,
    statusText: 'OK',
  }));
  authorizeAxios.defaults.adapter = adapter;
  try {
    await management.createOrganization(5, 'ministry', 'Root', null);
    await management.createOrganization(5, 'ministry', 'Child', '12');
    await management.moveOrganization(
      5,
      'ministry',
      '8',
      {parent: '12', order: 2},
      '3',
    );
    expect(
      adapter.mock.calls.map(([config]) => JSON.parse(config.data)),
    ).toEqual([
      {name: 'Root'},
      {name: 'Child', parentMinistryGroupId: 12},
      {order: 2, parentMinistryGroupId: 12},
    ]);
  } finally {
    authorizeAxios.defaults.adapter = original;
  }
});

test('joining approval sends the linked numeric member ID and manager role', async () => {
  const original = authorizeAxios.defaults.adapter;
  const adapter = jest.fn(async (config: InternalAxiosRequestConfig) => ({
    config,
    data: null,
    headers: {},
    status: 200,
    statusText: 'OK',
  }));
  authorizeAxios.defaults.adapter = adapter;
  try {
    await management.approveJoinRequest(5, '7', '12');
    const [[request]] = adapter.mock.calls;
    expect(request.url).toBe('/churches/5/join/7/approve');
    expect(request.method).toBe('patch');
    expect(JSON.parse(request.data)).toEqual({
      linkMemberId: 12,
      userRole: 'manager',
    });
  } finally {
    authorizeAxios.defaults.adapter = original;
  }
});

test('leader assignment sends the numeric member ID required by the backend DTO', async () => {
  const original = authorizeAxios.defaults.adapter;
  const adapter = jest.fn(async (config: InternalAxiosRequestConfig) => ({
    config,
    data: null,
    headers: {},
    status: 200,
    statusText: 'OK',
  }));
  authorizeAxios.defaults.adapter = adapter;
  try {
    await management.setOrganizationLeader(
      5,
      'ministry',
      '8',
      '12',
      '2026-12-30',
    );
    const [[request]] = adapter.mock.calls;
    expect(request.url).toBe('/churches/5/management/ministry-groups/8/leader');
    expect(request.method).toBe('patch');
    expect(JSON.parse(request.data)).toEqual({
      newMinistryGroupLeaderId: 12,
      startDate: '2026-12-30',
    });
  } finally {
    authorizeAxios.defaults.adapter = original;
  }
});

test('a successful drag save publishes the confirmed tree without querying it again', async () => {
  const original = authorizeAxios.defaults.adapter;
  const adapter = jest.fn(async (config: InternalAxiosRequestConfig) => ({
    config,
    data: null,
    headers: {},
    status: 200,
    statusText: 'OK',
  }));
  const listener = jest.fn();
  const unsubscribe = subscribeToOrganizationChanges(listener);
  authorizeAxios.defaults.adapter = adapter;
  try {
    await management.moveOrganization(
      5,
      'group',
      '8',
      {parent: '12', order: 2},
      '3',
      rows,
    );
    expect(adapter).toHaveBeenCalledTimes(1);
    expect(adapter.mock.calls[0][0].method).toBe('patch');
    expect(listener).toHaveBeenCalledWith(5, rows);
  } finally {
    unsubscribe();
    authorizeAxios.defaults.adapter = original;
  }
});

test('embedded ministry groups retain their depth without extra requests', async () => {
  const original = authorizeAxios.defaults.adapter;
  const adapter = jest.fn(async (config: InternalAxiosRequestConfig) => ({
    config,
    data: {
      data: [
        {
          id: '1',
          name: 'Ministries',
          childMinistryGroupIds: ['2'],
          childMinistryGroups: [
            {
              id: 2,
              name: 'Care',
              childMinistryGroups: [{id: 3, name: 'Visits'}],
            },
          ],
        },
      ],
    },
    headers: {},
    status: 200,
    statusText: 'OK',
  }));
  authorizeAxios.defaults.adapter = adapter;
  try {
    const ministries = await getOrganizations(5, 'ministry');
    expect(ministries.map(({ancestorIds}) => ancestorIds)).toEqual([
      [],
      ['1'],
      ['1', '2'],
    ]);
    expect(adapter).toHaveBeenCalledTimes(1);
  } finally {
    authorizeAxios.defaults.adapter = original;
  }
});

test('deep group moves preserve the new parent and the descendant path after a refetch', async () => {
  const original = authorizeAxios.defaults.adapter;
  authorizeAxios.defaults.adapter = createDemoAdapter();
  try {
    const child = await authorizeAxios.post('/churches/-1/management/groups', {
      name: 'Child group',
      parentGroupId: 'g4',
    });
    const childId = child.data.data.id;
    const before = await getOrganizations(-1, 'group');
    const move = getOrganizationMove(before, 'g4', 'g3', 'inside')!;
    await management.moveOrganization(-1, 'group', 'g4', move, 'g1');
    const after = await getOrganizations(-1, 'group');
    expect(after.find(item => item.value === 'g4')?.ancestorIds).toEqual([
      'g1',
      'g3',
    ]);
    expect(after.find(item => item.value === childId)?.ancestorIds).toEqual([
      'g1',
      'g3',
      'g4',
    ]);
  } finally {
    authorizeAxios.defaults.adapter = original;
  }
});

test('the demo supports organization movement, an approval and editing a role', async () => {
  const api = axios.create({adapter: createDemoAdapter()});
  const base = '/churches/-1';
  await api.patch(base + '/management/groups/g4/structure', {
    parentGroupId: 'g2',
    order: 1,
  });
  const moved = await api.get(base + '/management/groups', {
    params: {parentGroupId: 'g2'},
  });
  expect(moved.data.data.map((item: {id: string}) => item.id)).toEqual(['g4']);
  await api.patch(base + '/join/j1/approve', {linkMemberId: 'm1'});
  expect((await api.get(base + '/join')).data.data).toHaveLength(0);
  await api.patch(base + '/permissions/templates/role1', {
    title: '교인 조회',
    description: '교인 조회만',
    unitIds: [1],
  });
  expect(
    (await api.get(base + '/permissions/templates/role1')).data.data
      .permissionUnits,
  ).toHaveLength(1);
});

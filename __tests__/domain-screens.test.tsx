import {Church, management} from '../src/api/management/management.api';
import SortTabs from '../src/components/atoms/common/tabs/sort-tabs';
import ChurchInformation from '../src/components/organisms/church-settings/church-information';
import {churchDenominations} from '../src/constants/church-denominations';
import authorizeAxios from '../src/api/authorize-axios';
import {createDemoAdapter} from '../test-support/demo-api';
import ManagerSettings from '../src/components/organisms/church-settings/manager-settings';
import {
  SettingsField,
  SettingsRow,
  useSettingsResource,
} from '../src/components/organisms/church-settings/settings-ui';
import {V2AppliedFilters} from '../src/components/atoms/common/layout/v2-list-controls';
import React from 'react';
import Renderer from 'react-test-renderer';
import CalendarGrid from '../src/components/atoms/common/date-field/calendar-grid';
import DateField from '../src/components/atoms/common/date-field/date-field';
import WebView from '@dr.pogodin/react-native-webview';
import {SectionList, FlatList, Image, Linking, TextInput} from 'react-native';
import MemberProfileCard from '../src/components/molecules/member/member-profile-card';
import {MainText} from '../src/components/atoms/common/text/main-text';
import MemberDetail from '../src/components/organisms/member-screen/member-detail';
import MemberEdit from '../src/components/organisms/member-screen/member-edit';
import BorderInput from '../src/components/atoms/common/input/border-input';
import SafeAreaModal from '../src/components/atoms/common/layout/safe-area-modal';
import {SkeletonRows} from '../src/components/atoms/common/state/skeleton';
import MemberList from '../src/components/organisms/member-screen/member-list';
import VisitationList from '../src/components/organisms/visitation-screen/visitation-list';
import RosterScreen from '../src/components/organisms/worship-screen/roster-screen';
import AttendanceOverview from '../src/components/organisms/worship-screen/attendance-overview';
import BottomSheet from '../src/components/atoms/common/popup/bottom-sheet';
import HierarchyList from '../src/components/atoms/common/layout/hierarchy-list';
import {STATUS_COLOR} from '../src/constants/style/color';
import SelectField from '../src/components/atoms/common/input/select-field';
import V2IconButton from '../src/components/atoms/common/button/v2-icon-button';
import {plainTextFromHtml, htmlFromPlainText} from '../src/utils/rich-text';
const member = {
  id: 'm1',
  name: 'Fixture member',
  mobilePhone: '01000000000',
  group: {id: 'g1', name: 'Group 1'},
};
const otherMember = {
  id: 'm2',
  name: 'Other member',
  mobilePhone: '01000000001',
  group: {id: 'g2', name: 'Group 2'},
};
const mockUpdateMember = jest.fn(async () => ({}));
const mockMembers = jest.fn(async () => ({
  data: {data: [member, otherMember], hasMore: false},
}));
const mockVisits = jest.fn(async () => ({
  data: {
    data: [
      {
        id: 'v1',
        title: 'Fixture visit',
        startDate: '2026-12-14T10:00:00',
        endDate: '2026-12-14T10:30:00',
        members: [member],
        inCharge: member,
        status: 'reserve',
      },
    ],
  },
}));
const mockRoster = jest.fn(async () => ({
  data: {
    data: [
      {id: 'a1', attendanceStatus: 'present', worshipEnrollment: {member}},
      {
        id: 'a2',
        attendanceStatus: 'absent',
        worshipEnrollment: {
          member: {...otherMember, group: undefined, groupId: 'g2'},
        },
      },
      {
        id: 'a3',
        attendanceStatus: 'unknown',
        worshipEnrollment: {
          member: {...otherMember, id: 'm3', group: null},
        },
      },
    ],
    hasMore: false,
  },
}));
const mockRefreshRoster = jest.fn(async () => ({}));
const mockSession = jest.fn(async () => ({data: {data: {id: 's1'}}}));
const mockEnrollments = jest.fn(async (..._args: unknown[]) => ({
  data: {data: []},
}));
const mockStatistics = jest.fn(async (_filter: unknown) => ({
  data: {attendanceRate: {period: 83}},
}));
jest.mock('react-native-config', () => ({
  APP_CLIENT_PROTOCOL: 'https',
  APP_CLIENT_HOST: 'app.example.test',
}));
jest.mock('@dr.pogodin/react-native-webview', () => 'WebView');
jest.mock('@react-native-cookies/cookies', () => ({
  get: jest.fn(),
  set: jest.fn(),
  clearAll: jest.fn(),
}));
jest.mock('@react-native-community/datetimepicker', () => 'DateTimePicker');
jest.mock(
  'react-native-safe-area-context',
  () => require('react-native-safe-area-context/jest/mock').default,
);
jest.mock('react-redux', () => ({
  useSelector: (f: any) => f({user: {user: {churchUser: [{churchId: 5}]}}}),
}));
let mockCalendarLanguage = 'en';
jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
    i18n: {resolvedLanguage: mockCalendarLanguage},
  }),
}));
jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({goBack: jest.fn()}),
  useRoute: () => ({
    params: {
      worshipId: 'w1',
      worshipTitle: 'Fixture worship',
      worshipDay: 1,
      sessionDate: '2026-12-14',
    },
  }),
}));
jest.mock('../src/hooks/use-church-groups', () => ({
  __esModule: true,
  default: () => ({
    groups: [
      {value: 'g1', label: 'Group 1', ancestorIds: []},
      {value: 'g2', label: 'Group 2', ancestorIds: []},
    ],
    error: false,
    retry: jest.fn(),
  }),
}));
jest.mock('../src/api/member/member.api', () => ({
  MemberApi: jest.fn().mockImplementation(() => ({
    getMembers: mockMembers,
    getMember: jest.fn(async () => ({data: {data: member}})),
    updateMember: mockUpdateMember,
  })),
}));
jest.mock('../src/api/visitation/visitation.api', () => ({
  VisitationApi: jest
    .fn()
    .mockImplementation(() => ({getVisitations: mockVisits})),
}));
const mockRefreshEnrollments = jest.fn(
  async (_churchId: number, _worshipId: string) => undefined,
);
jest.mock('../src/api/worship/worship-enrollment.api', () => ({
  refreshWorshipEnrollments: (churchId: number, worshipId: string) =>
    mockRefreshEnrollments(churchId, worshipId),
  getWorshipEnrollments: (...args: unknown[]) => mockEnrollments(...args),
}));
jest.mock('../src/api/worship/worship.api', () => ({
  WorshipApi: jest.fn().mockImplementation(() => ({
    getStatistics: (filter: unknown) => mockStatistics(filter),
    getWorships: jest.fn(async () => ({
      data: {
        data: [
          {
            id: 'w1',
            title: 'Fixture worship',
            worshipDay: 1,
            repeatPeriod: 1,
          },
        ],
      },
    })),
  })),
}));
jest.mock('../src/api/worship/worship-sessions.api', () => ({
  WorshipSessionsApi: jest
    .fn()
    .mockImplementation(() => ({getWorshipSessionByDate: mockSession})),
}));
jest.mock('../src/api/worship/worship-attendances.api', () => ({
  WorshipAttendancesApi: jest.fn().mockImplementation(() => ({
    getWorshipAttendances: mockRoster,
    refreshWorshipAttendances: mockRefreshRoster,
  })),
}));
const render = async (element: React.ReactElement) => {
  let tree!: Renderer.ReactTestRenderer;
  await Renderer.act(async () => {
    tree = Renderer.create(element);
  });
  return tree;
};
test('member profile shows the photo and opens the configured phone actions', async () => {
  const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
  const tree = await render(
    <MemberProfileCard
      member={{
        name: '김다온',
        officer: {id: 1, name: '집사'},
        profileImageUrl: 'https://example.test/avatar.jpg',
        mobilePhone: '01055551111',
      }}
    />,
  );
  try {
    const image = tree.root
      .findAllByType(Image)
      .find(
        node => node.props.source.uri === 'https://example.test/avatar.jpg',
      )!;
    expect(image.props.source.uri).toBe('https://example.test/avatar.jpg');
    const placeholder = require('../src/assets/default-profile.png');
    const hasPlaceholder = () =>
      tree.root
        .findAllByType(Image)
        .some(node => node.props.source === placeholder);
    expect(hasPlaceholder()).toBe(true);
    await Renderer.act(async () => image.props.onLoad());
    expect(hasPlaceholder()).toBe(true);
    expect(
      tree.root.findAllByType(MainText).map(node => node.props.children),
    ).toEqual(expect.arrayContaining(['김다온 집사', '010-5555-1111']));
    const actions = tree.root.findAllByType(V2IconButton);
    expect(actions.map(action => action.props.disabled)).toEqual([
      false,
      false,
    ]);
    await Renderer.act(async () => {
      actions.forEach(action => action.props.onPress());
      image.props.onError();
    });
    expect(open.mock.calls).toEqual([['tel:01055551111'], ['sms:01055551111']]);
    expect(tree.root.findByType(Image).props.source).toBe(
      require('../src/assets/default-profile.png'),
    );
  } finally {
    open.mockRestore();
    await Renderer.act(async () => tree.unmount());
  }
});

test.each([
  ['', 'domain.notEntered'],
  ['CONCEALED', 'domain.privateInfo'],
])(
  'member profile disables contact when the phone number is unavailable',
  async (mobilePhone, label) => {
    const tree = await render(
      <MemberProfileCard member={{name: '김다온', mobilePhone}} />,
    );
    expect(
      tree.root.findAllByType(MainText).map(text => text.props.children),
    ).toEqual(
      expect.arrayContaining(['김다온', 'domain.affiliationNotEntered', label]),
    );
    expect(
      tree.root
        .findAllByType(V2IconButton)
        .map(button => button.props.disabled),
    ).toEqual([true, true]);
    await Renderer.act(async () => tree.unmount());
  },
);

test('member editing stacks above the detail and formats the saved number', async () => {
  const onClose = jest.fn();
  const tree = await render(
    <MemberDetail
      visible
      churchId={5}
      memberId={member.id}
      onClose={onClose}
      onDeleted={jest.fn()}
      onUpdated={jest.fn()}
    />,
  );
  try {
    const edit = tree.root
      .findAllByType(V2IconButton)
      .find(button => button.props.icon === 'edit');
    await Renderer.act(async () => edit?.props.onPress());
    const editor = tree.root.findByType(MemberEdit);
    expect(editor.props.visible).toBe(true);
    expect(tree.root.findAllByType(SafeAreaModal)[0].props.visible).toBe(true);
    expect(
      editor
        .findAllByType(BorderInput)
        .some(input => input.props.value === '010-0000-0000'),
    ).toBe(true);
    await Renderer.act(async () => editor.props.onClose());
    expect(editor.props.visible).toBe(false);
    expect(tree.root.findAllByType(SafeAreaModal)[0].props.visible).toBe(true);
    expect(onClose).not.toHaveBeenCalled();
  } finally {
    await Renderer.act(async () => tree.unmount());
  }
});

test('member photo previews locally and saves the uploaded URL', async () => {
  const image = 'data:image/jpeg;base64,/9j/2Q==';
  const signedUrl = 'https://storage.example.test/upload';
  const publicUrl = 'https://storage.example.test/profile.jpg';
  const fetchMock = jest
    .spyOn(global, 'fetch')
    .mockResolvedValueOnce({
      ok: true,
      json: async () => ({items: [{signedUrl, publicUrl}]}),
    } as Response)
    .mockResolvedValueOnce({ok: true} as Response);
  const tree = await render(
    <MemberEdit
      visible
      churchId={5}
      member={member}
      onClose={jest.fn()}
      onUpdated={jest.fn()}
    />,
  );

  try {
    const picker = tree.root.findByType(WebView);
    await Renderer.act(async () =>
      picker.props.onMessage({nativeEvent: {data: image}}),
    );
    expect(
      tree.root
        .findAllByType(Image)
        .some(node => node.props.source.uri === image),
    ).toBe(true);
    expect(fetchMock).not.toHaveBeenCalled();
    const save = tree.root
      .findAllByType(V2IconButton)
      .find(button => button.props.icon === 'check');
    await Renderer.act(async () => save?.props.onPress());
    expect(fetchMock.mock.calls[1]).toEqual([
      signedUrl,
      expect.objectContaining({method: 'PUT', credentials: 'omit'}),
    ]);
    expect(mockUpdateMember).toHaveBeenCalledWith({
      churchId: 5,
      memberId: member.id,
      body: {profileImageUrl: publicUrl},
    });
  } finally {
    fetchMock.mockRestore();
    await Renderer.act(async () => tree.unmount());
  }
});

test.each([
  ['ko', '2026년', '12월', '일'],
  ['en', '2026', 'Dec', 'Sun'],
])(
  'calendar month and weekday labels use the app language %s',
  async (language, year, month, weekday) => {
    mockCalendarLanguage = language;
    const tree = await render(
      <CalendarGrid value={new Date(2026, 11, 28)} onChange={jest.fn()} />,
    );
    try {
      const labels = tree.root
        .findAllByType(MainText)
        .map(text => text.props.children);
      expect(labels).toEqual(expect.arrayContaining([year, month, weekday]));
    } finally {
      mockCalendarLanguage = 'en';
      await Renderer.act(async () => tree.unmount());
    }
  },
);

test('calendar keeps six week rows while advancing several months in one update', async () => {
  const tree = await render(
    <CalendarGrid value={new Date(2026, 1, 1)} onChange={jest.fn()} />,
  );
  try {
    const grid = tree.root.findByType(CalendarGrid);
    const countRows = () =>
      grid.findAll(
        node =>
          node.props.style?.flexDirection === 'row' &&
          Array.isArray(node.props.children) &&
          node.props.children.length === 7,
      ).length;
    const initialRows = countRows();
    expect(initialRows).toBeGreaterThanOrEqual(7);
    const next = grid
      .findAll(node => node.props.accessibilityLabel === 'domain.nextMonth')
      .find(node => typeof node.props.onPress === 'function');
    expect(next).toBeDefined();
    await Renderer.act(async () => {
      next?.props.onPress();
      next?.props.onPress();
      next?.props.onPress();
    });
    expect(countRows()).toBe(initialRows);
    expect(
      grid
        .findAllByType(SelectField)
        .find(field => field.props.label === 'domain.calendarMonth')?.props
        .value,
    ).toBe('4');
  } finally {
    await Renderer.act(async () => tree.unmount());
  }
});

test('an empty date accepts typed dates and opens the calendar separately', async () => {
  const change = jest.fn();
  const validity = jest.fn();
  const tree = await render(
    <DateField
      mode="date"
      value={null}
      initialDate={new Date(2000, 0, 1)}
      onChange={change}
      onValidityChange={validity}
    />,
  );
  try {
    const input = tree.root.findByType(TextInput);
    expect(input.props.value).toBe('');
    await Renderer.act(async () => input.props.onChangeText('20250229'));
    expect(validity).toHaveBeenLastCalledWith(false);
    expect(change).not.toHaveBeenCalled();

    await Renderer.act(async () => input.props.onChangeText('20240229'));
    expect(input.props.value).toBe('2024-02-29');
    expect(validity).toHaveBeenLastCalledWith(true);
    expect(change).toHaveBeenCalledWith(new Date(2024, 1, 29));

    const calendar = tree.root
      .findAll(node => node.props.accessibilityLabel === 'domain.openCalendar')
      .find(node => typeof node.props.onPress === 'function');
    expect(calendar).toBeDefined();
    await Renderer.act(async () => calendar?.props.onPress());
    const sheet = tree.root.findByType(BottomSheet);
    expect(sheet.props.visible).toBe(true);
    const grid = tree.root.findByType(CalendarGrid);
    expect(grid.props.value).toEqual(new Date(2000, 0, 1));
    const dropdown = (label: string) =>
      grid
        .findAllByType(SelectField)
        .find(field => field.props.label === label);
    await Renderer.act(async () =>
      dropdown('domain.calendarYear')?.props.onChange('1988'),
    );
    await Renderer.act(async () =>
      dropdown('domain.calendarMonth')?.props.onChange('1'),
    );
    expect(grid.props.value).toEqual(new Date(1988, 1, 1));
    expect(sheet.props.confirm.label).toBe('common.confirm');
    expect(change).toHaveBeenCalledTimes(1);
    await Renderer.act(async () => sheet.props.confirm.onPress());
    expect(sheet.props.visible).toBe(false);
    expect(change).toHaveBeenCalledTimes(2);
    expect(change).toHaveBeenLastCalledWith(new Date(1988, 1, 1));
  } finally {
    await Renderer.act(async () => tree.unmount());
  }
});

test('member list replaces its initial skeleton with rows and keeps them during pull to refresh', async () => {
  type Response = Awaited<ReturnType<typeof mockMembers>>;
  let deliver!: (value: Response) => void;
  const defer = () =>
    mockMembers.mockImplementationOnce(
      () =>
        new Promise(resolve => {
          deliver = resolve;
        }),
    );
  defer();
  const tree = await render(<MemberList />);
  const list = () => tree.root.findByType(FlatList);
  try {
    expect(tree.root.findByType(SkeletonRows).props.kind).toBe('member');
    expect(list().props.refreshing).toBe(false);
    await Renderer.act(async () =>
      deliver({data: {data: [member], hasMore: false}}),
    );
    expect(tree.root.findAllByType(SkeletonRows)).toHaveLength(0);
    expect(list().props.data).toEqual([member]);

    defer();
    await Renderer.act(async () => {
      list().props.onRefresh();
    });
    expect(list().props.refreshing).toBe(true);
    expect(list().props.data).toEqual([member]);
    expect(tree.root.findAllByType(SkeletonRows)).toHaveLength(0);
    await Renderer.act(async () =>
      deliver({data: {data: [otherMember], hasMore: false}}),
    );
    expect(list().props.refreshing).toBe(false);
    expect(list().props.data).toEqual([otherMember]);
  } finally {
    await Renderer.act(async () => tree.unmount());
  }
});

test('member list uses server group filter and sort order', async () => {
  const tree = await render(<MemberList />);
  expect(
    tree.root.findAllByType(FlatList).some(l => l.props.data?.length === 2),
  ).toBe(true);
  const filter = tree.root
    .findAllByType(V2IconButton)
    .find(n => n.props.label === 'domain.filters')!;
  await Renderer.act(async () => filter.props.onPress());
  const groupTrigger = tree.root.findAll(
    node =>
      node.props.accessibilityLabel === 'domain.searchGroup' &&
      typeof node.props.onPress === 'function',
  )[0];
  await Renderer.act(async () => groupTrigger.props.onPress());
  const group = tree.root.findByType(HierarchyList);
  await Renderer.act(async () => group.props.onSelect('g2'));
  const appliedFilters = () =>
    tree.root.findByType(V2AppliedFilters).props.items;
  expect(appliedFilters().filter(Boolean)).toEqual([]);
  expect(mockMembers).toHaveBeenLastCalledWith(
    expect.objectContaining({groupId: undefined}),
  );
  const sheet = tree.root
    .findAllByType(BottomSheet)
    .find(n => n.props.title === 'domain.filters')!;
  await Renderer.act(async () => sheet.props.confirm.onPress());
  expect(mockMembers).toHaveBeenLastCalledWith(
    expect.objectContaining({groupId: 'g2', sortDirection: 'ASC'}),
  );
  expect(appliedFilters()).toContainEqual({
    label: 'domain.group',
    value: 'Group 2',
  });
  await Renderer.act(async () =>
    tree.root.findByType(V2AppliedFilters).props.onEdit('domain.group'),
  );
  const focused = tree.root
    .findAllByType(BottomSheet)
    .find(node => node.props.title === 'domain.group')!;
  await Renderer.act(async () => focused.props.onShow());
  const focusedGroup = focused.findByType(HierarchyList);
  expect(focusedGroup.props.selected).toBe('g2');
  await Renderer.act(async () => focusedGroup.props.onSelect('g1'));
  expect(mockMembers).toHaveBeenLastCalledWith(
    expect.objectContaining({groupId: 'g2'}),
  );
  await Renderer.act(async () => focused.props.confirm.onPress());
  expect(mockMembers).toHaveBeenLastCalledWith(
    expect.objectContaining({groupId: 'g1'}),
  );
  await Renderer.act(async () => filter.props.onPress());
  const fullSheet = tree.root
    .findAllByType(BottomSheet)
    .find(node => node.props.title === 'domain.filters')!;
  await Renderer.act(async () => fullSheet.props.onReset());
  expect(appliedFilters()).toContainEqual({
    label: 'domain.group',
    value: 'Group 1',
  });
  await Renderer.act(async () => fullSheet.props.confirm.onPress());
  expect(appliedFilters().filter(Boolean)).toEqual([]);
  expect(mockMembers).toHaveBeenLastCalledWith(
    expect.objectContaining({groupId: undefined}),
  );
  await Renderer.act(async () => tree.unmount());
});
test('visitation list displays the scheduled date inside the visit card', async () => {
  const tree = await render(<VisitationList />);
  expect(tree.root.findByType(FlatList).props.data[0].id).toBe('v1');
  expect(
    tree.root.findAllByType(MainText).map(node => node.props.children),
  ).toContain('Mon, December 14 · 10:00');
  await Renderer.act(async () => tree.unmount());
});
test('visitation list applies status when the filter is confirmed', async () => {
  const tree = await render(<VisitationList />);
  const filter = tree.root
    .findAllByType(V2IconButton)
    .find(n => n.props.label === 'domain.filters')!;
  const activeSheet = () =>
    tree.root
      .findAllByType(BottomSheet)
      .find(n => n.props.title === 'domain.filters')!;
  const status = () =>
    tree.root
      .findAllByType(SelectField)
      .find(n => n.props.label === 'domain.status')!;
  await Renderer.act(async () => filter.props.onPress());
  expect(status().props.options).toEqual(
    expect.arrayContaining([
      expect.objectContaining({value: 'all', indicatorColor: undefined}),
      expect.objectContaining({
        value: 'done',
        indicatorColor: STATUS_COLOR.DONE,
      }),
    ]),
  );
  await Renderer.act(async () => status().props.onChange('done'));
  expect(mockVisits).toHaveBeenLastCalledWith(
    expect.objectContaining({status: undefined}),
  );
  await Renderer.act(async () => activeSheet().props.onClose());
  await Renderer.act(async () => filter.props.onPress());
  expect(status().props.value).toBe('all');
  await Renderer.act(async () => status().props.onChange('done'));
  await Renderer.act(async () => activeSheet().props.confirm.onPress());
  expect(mockVisits).toHaveBeenLastCalledWith(
    expect.objectContaining({status: 'done'}),
  );
  await Renderer.act(async () => tree.unmount());
});
test('attendance opens the roster immediately and filters it in place', async () => {
  const tree = await render(<RosterScreen />);
  expect(mockSession).toHaveBeenCalledWith(
    expect.objectContaining({sessionDate: '2026-12-14'}),
  );
  expect(
    tree.root
      .findByType(SectionList)
      .props.sections.map((section: any) => section.title),
  ).toEqual(['Group 1', 'Group 2', 'domain.noGroup']);
  expect(mockRoster).toHaveBeenLastCalledWith(
    expect.objectContaining({groupId: undefined}),
  );
  const refresh = tree.root
    .findAllByType(V2IconButton)
    .find(node => node.props.label === 'domain.syncAttendanceMembers')!;
  const reads = mockRoster.mock.calls.length;
  await Renderer.act(async () => refresh.props.onPress());
  expect(mockRefreshRoster).toHaveBeenCalledWith({
    churchId: 5,
    worshipId: 'w1',
    sessionId: 's1',
  });
  expect(mockRoster).toHaveBeenCalledTimes(reads + 1);
  const currentGroup = tree.root
    .findAllByType(SelectField)
    .find(node => node.props.label === 'domain.group')!;
  const refreshes = mockRefreshRoster.mock.calls.length;
  const sessions = mockSession.mock.calls.length;
  await Renderer.act(async () => currentGroup.props.onChange('g2'));
  expect(mockRoster).toHaveBeenLastCalledWith(
    expect.objectContaining({sessionId: 's1', groupId: 'g2'}),
  );
  expect(mockSession).toHaveBeenCalledTimes(sessions);
  expect(mockRefreshRoster).toHaveBeenCalledTimes(refreshes);
  const date = tree.root.findByType(DateField);
  await Renderer.act(async () => date.props.onChange(new Date(2026, 11, 7)));
  expect(mockSession).toHaveBeenLastCalledWith(
    expect.objectContaining({sessionDate: '2026-12-07'}),
  );
  expect(mockRoster).toHaveBeenLastCalledWith(
    expect.objectContaining({groupId: 'g2'}),
  );
  await Renderer.act(async () => tree.unmount());
});
test('attendance group selection updates records and statistics immediately', async () => {
  const props = {
    route: {
      params: {worshipId: 'w1', worshipTitle: 'Fixture worship', worshipDay: 1},
    },
    navigation: {goBack: jest.fn(), navigate: jest.fn()},
  } as React.ComponentProps<typeof AttendanceOverview>;
  const tree = await render(<AttendanceOverview {...props} />);
  expect(mockStatistics).toHaveBeenCalledTimes(1);
  const group = tree.root
    .findAllByType(SelectField)
    .find(node => node.props.label === 'domain.group')!;
  await Renderer.act(async () => group.props.onChange('g2'));
  expect(mockEnrollments).toHaveBeenLastCalledWith(
    5,
    'w1',
    expect.objectContaining({groupId: 'g2'}),
  );
  expect(mockStatistics).toHaveBeenLastCalledWith(
    expect.objectContaining({groupId: 'g2'}),
  );
  const openRoster = tree.root.findAll(
    node =>
      node.props.accessibilityLabel === 'domain.worshipRoster' &&
      typeof node.props.onPress === 'function',
  )[0];
  await Renderer.act(async () => openRoster.props.onPress());
  expect(props.navigation.navigate).toHaveBeenLastCalledWith(
    'RosterScreen',
    expect.objectContaining({groupId: 'g2'}),
  );
  await Renderer.act(async () => group.props.onChange('all'));
  await Renderer.act(async () => openRoster.props.onPress());
  expect(props.navigation.navigate).toHaveBeenLastCalledWith(
    'RosterScreen',
    expect.objectContaining({groupId: 'all'}),
  );
  await Renderer.act(async () => tree.unmount());
});

test('overview applies period presets and toggles sort direction directly', async () => {
  const props = {
    route: {
      params: {worshipId: 'w1', worshipTitle: 'Fixture worship', worshipDay: 1},
    },
    navigation: {goBack: jest.fn(), navigate: jest.fn()},
  } as React.ComponentProps<typeof AttendanceOverview>;
  const tree = await render(<AttendanceOverview {...props} />);
  const select = (label: string) =>
    tree.root
      .findAllByType(SelectField)
      .find(node => node.props.label === label)!;
  try {
    await Renderer.act(async () =>
      select('domain.period').props.onChange('week'),
    );
    const query = mockEnrollments.mock.calls[
      mockEnrollments.mock.calls.length - 1
    ]?.[2] as {fromSessionDate: string; toSessionDate: string};
    expect(
      Date.parse(query.toSessionDate) - Date.parse(query.fromSessionDate),
    ).toBe(7 * 86400000);

    const sortTabs = tree.root.findByType(SortTabs);
    await Renderer.act(async () => sortTabs.props.onChange('attendanceRate'));
    expect(mockEnrollments).toHaveBeenLastCalledWith(
      5,
      'w1',
      expect.objectContaining({
        order: 'attendanceRate',
        orderDirection: 'ASC',
      }),
    );
    const direction = tree.root.findAll(
      node =>
        node.props.accessibilityLabel === 'domain.rate, domain.ascending' &&
        typeof node.props.onPress === 'function',
    )[0];
    await Renderer.act(async () => direction.props.onPress());
    expect(mockEnrollments).toHaveBeenLastCalledWith(
      5,
      'w1',
      expect.objectContaining({
        order: 'attendanceRate',
        orderDirection: 'DESC',
      }),
    );
  } finally {
    await Renderer.act(async () => tree.unmount());
  }
});

test('refreshing attendance enrollments syncs the selected worship and reloads the list', async () => {
  const props = {
    route: {
      params: {worshipId: 'w1', worshipTitle: 'Fixture worship', worshipDay: 1},
    },
    navigation: {goBack: jest.fn(), navigate: jest.fn()},
  } as React.ComponentProps<typeof AttendanceOverview>;
  const tree = await render(<AttendanceOverview {...props} />);
  const action = tree.root
    .findAllByType(V2IconButton)
    .find(node => node.props.label === 'domain.syncAttendanceMembers')!;
  const priorLoads = mockEnrollments.mock.calls.length;
  await Renderer.act(async () => action.props.onPress());
  expect(mockRefreshEnrollments).toHaveBeenLastCalledWith(5, 'w1');
  expect(mockEnrollments).toHaveBeenCalledTimes(priorLoads + 1);
  await Renderer.act(async () => tree.unmount());
});

test('visit notes display plain text and escape new rich-text edits', () => {
  expect(plainTextFromHtml('<p>기도 &amp; 내용</p><p>두 번째</p>')).toBe(
    '기도 & 내용\n두 번째',
  );
  expect(htmlFromPlainText('A < B')).toBe('<p>A &lt; B</p>');
});

test('manager scope is displayed, edited and saved without changing its role', async () => {
  const original = authorizeAxios.defaults.adapter;
  authorizeAxios.defaults.adapter = createDemoAdapter();
  try {
    const tree = await render(
      <ManagerSettings
        churchId={-1}
        churchUserId="-1"
        back={jest.fn()}
        onLeave={jest.fn()}
      />,
    );
    try {
      const row = (title: string) =>
        tree.root
          .findAllByType(SettingsRow)
          .find(item => item.props.title === title);
      const target = tree.root
        .findAllByType(SettingsRow)
        .find(item => item.props.detail?.includes('부서 관리자'));
      await Renderer.act(async () => target!.props.onPress());
      expect(row('settings.template')?.props.detail).toBe('부서 관리자');
      expect(row('settings.scope')?.props.detail).toBe('청년부');
      await Renderer.act(async () => row('settings.scope')!.props.onPress());
      await Renderer.act(async () =>
        row('settings.allGroups')!.props.onPress(),
      );
      const editor = tree.root
        .findAllByType(BottomSheet)
        .find(item => item.props.title === 'settings.scope');
      await Renderer.act(async () => editor!.props.confirm.onPress());
      expect(row('settings.scope')?.props.detail).toBe('settings.allGroups');
      expect(row('settings.template')?.props.detail).toBe('부서 관리자');
    } finally {
      await Renderer.act(async () => tree.unmount());
    }
  } finally {
    authorizeAxios.defaults.adapter = original;
  }
});

function ChurchInformationFixture() {
  const info = useSettingsResource<Church | undefined>(
    () => management.get<Church>(-1, ''),
    '-1',
  );
  return (
    <ChurchInformation
      churchId={-1}
      info={info}
      owner={false}
      back={jest.fn()}
      onLeave={jest.fn()}
    />
  );
}

test('church edit opens road address search from the field and saves an existing denomination choice', async () => {
  const original = authorizeAxios.defaults.adapter;
  authorizeAxios.defaults.adapter = createDemoAdapter();
  try {
    const tree = await render(<ChurchInformationFixture />);
    try {
      const edit = tree.root
        .findAllByType(V2IconButton)
        .find(item => item.props.label === 'domain.edit');
      await Renderer.act(async () => edit!.props.onPress());
      expect(
        tree.root.findAllByType(SafeAreaModal).find(item => item.props.visible)
          ?.props.presentationStyle,
      ).toBe('fullScreen');
      const address = tree.root
        .findAllByType(SettingsField)
        .find(
          item =>
            item.props.label === 'settings.churchFields.address' &&
            item.props.value === '서울시 중구' &&
            typeof item.props.onPress === 'function',
        );
      await Renderer.act(async () => address!.props.onPress());
      const search = tree.root.findByType(WebView);
      expect(search.props.source.html).toContain('t1.kakaocdn.net');
      expect(tree.root.findByType(SafeAreaModal).props.presentationStyle).toBe(
        'fullScreen',
      );
      expect(tree.root.findAllByType(BottomSheet)).toHaveLength(0);
      await Renderer.act(async () =>
        search.props.onMessage({
          nativeEvent: {
            data: JSON.stringify({
              type: 'address',
              data: {roadAddress: '서울 중구 세종대로 110', bname: '태평로1가'},
            }),
          },
        }),
      );
      const denomination = tree.root
        .findAllByType(SelectField)
        .find(
          item => item.props.label === 'settings.churchFields.denomination',
        );
      expect(denomination?.props.presentation).toBe('picker');
      expect(denomination?.props.inline).toBeUndefined();
      expect(
        denomination!.props.options
          .slice(0, -1)
          .map((item: {value: string}) => item.value),
      ).toEqual(churchDenominations);
      await Renderer.act(async () =>
        denomination!.props.onChange(churchDenominations[0]),
      );
      await Renderer.act(async () =>
        tree.root
          .findAllByType(V2IconButton)
          .find(item => item.props.label === 'domain.save')!
          .props.onPress(),
      );
      const response = await authorizeAxios.get('/churches/-1');
      expect(response.data.data).toMatchObject({
        address: '서울 중구 세종대로 110 (태평로1가)',
        detailAddress: '2층',
        denomination: churchDenominations[0],
      });
    } finally {
      await Renderer.act(async () => tree.unmount());
    }
  } finally {
    authorizeAxios.defaults.adapter = original;
  }
});

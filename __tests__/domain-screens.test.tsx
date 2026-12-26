import React from 'react';
import Renderer from 'react-test-renderer';
import {SectionList, FlatList} from 'react-native';
import MemberList from '../src/components/organisms/member-screen/member-list';
import VisitationList from '../src/components/organisms/visitation-screen/visitation-list';
import RosterScreen from '../src/components/organisms/worship-screen/roster-screen';
import SelectField from '../src/components/atoms/common/input/select-field';
import Button from '../src/components/atoms/common/button/button';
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
        worshipEnrollment: {member: otherMember},
      },
    ],
    hasMore: false,
  },
}));
const mockSession = jest.fn(async () => ({data: {data: {id: 's1'}}}));
jest.mock('react-native-config', () => ({}));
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
jest.mock('react-i18next', () => ({
  useTranslation: () => ({t: (key: string) => key}),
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
  MemberApi: jest.fn().mockImplementation(() => ({getMembers: mockMembers})),
}));
jest.mock('../src/api/visitation/visitation.api', () => ({
  VisitationApi: jest
    .fn()
    .mockImplementation(() => ({getVisitations: mockVisits})),
}));
jest.mock('../src/api/worship/worship.api', () => ({
  WorshipApi: jest
    .fn()
    .mockImplementation(() => ({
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
  WorshipAttendancesApi: jest
    .fn()
    .mockImplementation(() => ({getWorshipAttendances: mockRoster})),
}));
const render = async (element: React.ReactElement) => {
  let tree!: Renderer.ReactTestRenderer;
  await Renderer.act(async () => {
    tree = Renderer.create(element);
  });
  return tree;
};
test('member list uses server group filter and sort order', async () => {
  const tree = await render(<MemberList />);
  expect(
    tree.root.findAllByType(FlatList).some(l => l.props.data?.length === 2),
  ).toBe(true);
  const group = tree.root
    .findAllByType(SelectField)
    .find(n => n.props.label === 'domain.group')!;
  await Renderer.act(async () => {
    group.props.onChange('g2');
  });
  expect(mockMembers).toHaveBeenLastCalledWith(
    expect.objectContaining({groupId: 'g2', sortDirection: 'ASC'}),
  );
  await Renderer.act(async () => tree.unmount());
});
test('visitation list groups visits by calendar day', async () => {
  const tree = await render(<VisitationList />);
  expect(tree.root.findByType(SectionList).props.sections[0].title).toBe(
    '2026-12-14',
  );
  await Renderer.act(async () => tree.unmount());
});
test('attendance requires group and displays sections per group', async () => {
  const tree = await render(<RosterScreen />);
  expect(mockSession).not.toHaveBeenCalled();
  const group = tree.root
    .findAllByType(SelectField)
    .find(n => n.props.label === 'domain.group')!;
  await Renderer.act(async () => {
    group.props.onChange('all');
  });
  const start = tree.root
    .findAllByType(Button)
    .find(n => n.props.text === 'domain.startRoster')!;
  await Renderer.act(async () => {
    await start.props.onPress();
  });
  expect(mockSession).toHaveBeenCalledWith(
    expect.objectContaining({sessionDate: '2026-12-14'}),
  );
  expect(
    tree.root
      .findByType(SectionList)
      .props.sections.map((section: any) => section.title),
  ).toEqual(['Group 1', 'Group 2']);
  await Renderer.act(async () => tree.unmount());
});
test('visit notes display plain text and escape new rich-text edits', () => {
  expect(plainTextFromHtml('<p>기도 &amp; 내용</p><p>두 번째</p>')).toBe(
    '기도 & 내용\n두 번째',
  );
  expect(htmlFromPlainText('A < B')).toBe('<p>A &lt; B</p>');
});

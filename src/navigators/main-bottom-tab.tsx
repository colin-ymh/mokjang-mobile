import ChurchSettingsScreen from '../components/organisms/church-settings/church-settings-screen';
import {useTranslation} from 'react-i18next';
import {Platform} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import Svg, {Path} from 'react-native-svg';
import {adaptive, colors, spacing} from '../constants/style/tokens';
import {getFocusedRouteNameFromRoute} from '@react-navigation/native';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';

import {
  ATTENDANCE_STACK,
  MAIN_BOTTOM_TAB,
  MainBottomTabParams,
} from '../constants/navigator/navigator';
import MemberScreen from '../screens/main-bottom-tab/member-screen';
import HomeScreen from '../screens/main-bottom-tab/home-screen';
import VisitationScreen from '../screens/main-bottom-tab/visitation-screen';
import AttendanceScreen from '../screens/main-bottom-tab/attendance-screen';
import EducationScreen from '../screens/main-bottom-tab/education-screen';
import TaskScreen from '../screens/main-bottom-tab/task-screen';
import CalendarScreen from '../screens/main-bottom-tab/calendar-screen';

import {useAdaptiveLayout} from '../components/atoms/common/layout/adaptive-layout';

const Tab = createBottomTabNavigator<MainBottomTabParams>();
const icons: Record<keyof MainBottomTabParams, string> = {
  HomeScreen: 'M3 10l9-7 9 7v11h-6v-7H9v7H3z',
  MemberScreen:
    'M16 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2 M10 11a4 4 0 100-8 4 4 0 000 8 M20 21v-2a4 4 0 00-3-4',
  VisitationScreen:
    'M20.8 8.6c0 4.2-8.8 10.4-8.8 10.4S3.2 12.8 3.2 8.6a4.6 4.6 0 018.8-1.9 4.6 4.6 0 018.8 1.9z',
  AttendanceScreen: 'M5 3h14v18H5z M8 12l3 3 5-6',
  EducationScreen: 'M3 5h7l2 2 2-2h7v15h-7l-2 2-2-2H3z M12 7v15',
  TaskScreen: 'M5 3h14v18H5z M8 8l1 1 2-2 M8 14l1 1 2-2 M13 8h3 M13 14h3',
  ChurchSettingsScreen: 'M4 6h16M8 6v4m8 4v4M4 16h16M4 11h8m4 0h4',
  CalendarScreen: 'M3 5h18v16H3z M7 3v4 M17 3v4 M3 10h18',
};

type MainBottomTabProps = {};

const MainBottomTab = ({}: MainBottomTabProps) => {
  const {t} = useTranslation();
  const {rail} = useAdaptiveLayout();
  const {top} = useSafeAreaInsets();
  return (
    <Tab.Navigator
      initialRouteName={MAIN_BOTTOM_TAB.MEMBER.NAME}
      screenOptions={({route}) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
        tabBarHideOnKeyboard: true,
        tabBarPosition: rail ? 'left' : 'bottom',
        tabBarVariant: rail ? 'material' : 'uikit',
        tabBarLabelPosition: 'below-icon',
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          paddingTop: spacing.xs,
          ...(rail
            ? {
                width: adaptive.rail,
                borderRightColor: colors.border,
                paddingTop:
                  Math.max(
                    top,
                    Platform.OS === 'ios' && Platform.isPad
                      ? adaptive.windowControls
                      : 0,
                  ) + spacing.sm,
              }
            : {}),
        },
        tabBarLabelStyle: {fontSize: 10, fontWeight: '600'},
        tabBarLabel: t(`navigation.${route.name}`),
        tabBarButtonTestID: `main-tab-${route.name}`,
        // React Navigation invokes this render prop with icon measurements.
        // eslint-disable-next-line react/no-unstable-nested-components
        tabBarIcon: ({color, size}) => (
          <Svg width={size} height={size} viewBox="0 0 24 24">
            <Path
              d={icons[route.name]}
              stroke={color}
              fill="none"
              strokeWidth={1.8}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </Svg>
        ),
      })}>
      <Tab.Screen
        name={MAIN_BOTTOM_TAB.HOME.NAME}
        component={HomeScreen}
        options={{tabBarItemStyle: {display: 'none'}}}
      />
      <Tab.Screen name={MAIN_BOTTOM_TAB.MEMBER.NAME} component={MemberScreen} />
      <Tab.Screen
        name={MAIN_BOTTOM_TAB.ATTENDANCE.NAME}
        component={AttendanceScreen}
        options={({route}) => {
          const screen = getFocusedRouteNameFromRoute(route);
          const hideTabs =
            screen === ATTENDANCE_STACK.OVERVIEW.NAME ||
            screen === ATTENDANCE_STACK.ROSTER.NAME;
          return hideTabs ? {tabBarStyle: {display: 'none'}} : {};
        }}
      />
      <Tab.Screen
        name={MAIN_BOTTOM_TAB.VISITATION.NAME}
        component={VisitationScreen}
      />
      <Tab.Screen
        name={MAIN_BOTTOM_TAB.EDUCATION.NAME}
        component={EducationScreen}
        options={{tabBarItemStyle: {display: 'none'}}}
      />
      <Tab.Screen
        name={MAIN_BOTTOM_TAB.TASK.NAME}
        component={TaskScreen}
        options={{tabBarItemStyle: {display: 'none'}}}
      />
      <Tab.Screen
        name={MAIN_BOTTOM_TAB.CALENDAR.NAME}
        component={CalendarScreen}
        options={{tabBarItemStyle: {display: 'none'}}}
      />
      <Tab.Screen
        name={MAIN_BOTTOM_TAB.SETTINGS.NAME}
        component={ChurchSettingsScreen}
      />
    </Tab.Navigator>
  );
};

export default MainBottomTab;

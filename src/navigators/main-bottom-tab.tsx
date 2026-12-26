import {Pressable, Text} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {useDispatch} from 'react-redux';
import {isDemoActive, stopDemo} from '../api/demo-api';
import {setUser} from '../redux/reducers/user-reducer';
import {DEFAULT_USER} from '../constants/default/default';
import {AUTH_STACK, AuthStackParams} from '../constants/navigator/navigator';
import {useTranslation} from 'react-i18next';
import Svg, {Path} from 'react-native-svg';
import {colors, spacing} from '../constants/style/tokens';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';

import {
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
  CalendarScreen: 'M3 5h18v16H3z M7 3v4 M17 3v4 M3 10h18',
};

type MainBottomTabProps = {};

const MainBottomTab = ({}: MainBottomTabProps) => {
  const {t} = useTranslation();
  const navigation =
    useNavigation<NativeStackNavigationProp<AuthStackParams>>();
  const dispatch = useDispatch();
  const demo = __DEV__ && isDemoActive();
  const exitDemo = () => {
    stopDemo();
    dispatch(setUser(DEFAULT_USER));
    navigation.reset({index: 0, routes: [{name: AUTH_STACK.LOGIN.NAME}]});
  };
  return (
    <Tab.Navigator
      initialRouteName={MAIN_BOTTOM_TAB.MEMBER.NAME}
      screenOptions={({route}) => ({
        headerShown: demo,
        headerTitle: '가상 데이터 · 개발 검증',
        // eslint-disable-next-line react/no-unstable-nested-components
        headerRight: () => (
          <Pressable
            accessibilityRole="button"
            onPress={exitDemo}
            style={{padding: spacing.md}}>
            <Text style={{color: colors.primary}}>종료</Text>
          </Pressable>
        ),
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
        tabBarHideOnKeyboard: true,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          paddingTop: spacing.xs,
        },
        tabBarLabelStyle: {fontSize: 10, fontWeight: '600'},
        tabBarLabel: t(`navigation.${route.name}`),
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
    </Tab.Navigator>
  );
};

export default MainBottomTab;

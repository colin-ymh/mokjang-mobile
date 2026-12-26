import {useCallback, useEffect, useRef, useState} from 'react';
import {FlatList, Pressable, View} from 'react-native';
import {useSelector} from 'react-redux';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import {useTranslation} from 'react-i18next';
import {RootState} from '../../../redux/store';
import {
  ATTENDANCE_STACK,
  AttendanceStackParams,
} from '../../../constants/navigator/navigator';
import {
  Enrollment,
  getWorshipEnrollments,
} from '../../../api/worship/worship-enrollment.api';
import {WorshipApi} from '../../../api/worship/worship.api';
import useChurchGroups from '../../../hooks/use-church-groups';
import {getDateStringFromDate, getDateFromString} from '../../../utils/date';
import ScreenLayout, {
  PageHeader,
} from '../../atoms/common/layout/screen-layout';
import {
  Field,
  InfoRow,
  SectionTitle,
  domainStyles,
} from '../../atoms/common/layout/domain-elements';
import SelectField from '../../atoms/common/input/select-field';
import DateField from '../../atoms/common/date-field/date-field';
import Button from '../../atoms/common/button/button';
import {MainText} from '../../atoms/common/text/main-text';
import ScreenState from '../../atoms/common/state/screen-state';
import {colors} from '../../../constants/style/tokens';
import {GREEN, RED} from '../../../constants/style/color';
const worshipApi = new WorshipApi();

export default function AttendanceOverview({
  route,
  navigation,
}: NativeStackScreenProps<
  AttendanceStackParams,
  typeof ATTENDANCE_STACK.OVERVIEW.NAME
>) {
  const {t} = useTranslation();
  const churchId = useSelector(
    (s: RootState) => s.user.user.churchUser?.[0]?.churchId,
  );
  const {groups} = useChurchGroups(churchId);
  const [group, setGroup] = useState('all'),
    [from, setFrom] = useState(() => {
      const d = new Date();
      d.setMonth(d.getMonth() - 3);
      return d;
    }),
    [to, setTo] = useState(new Date()),
    [order, setOrder] = useState('groupName'),
    [direction, setDirection] = useState<'ASC' | 'DESC'>('ASC'),
    [rows, setRows] = useState<Enrollment[]>([]),
    [loading, setLoading] = useState(false),
    [error, setError] = useState(false),
    [hasMore, setHasMore] = useState(false),
    [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [showStatistics, setShowStatistics] = useState(false);
  const [statistics, setStatistics] = useState<{
    attendanceRate: {period: number};
  }>();
  const [statisticsError, setStatisticsError] = useState(false);
  const [statisticsRequest, setStatisticsRequest] = useState(0);
  const fromDate = getDateStringFromDate(from);
  const toDate = getDateStringFromDate(to);
  const {worshipId, worshipTitle, worshipDay, repeatPeriod = 1} = route.params;

  useEffect(() => {
    if (!showStatistics || !churchId) return;
    let active = true;
    setStatistics(undefined);
    setStatisticsError(false);
    worshipApi
      .getStatistics({
        churchId,
        worshipId,
        groupId: group === 'all' ? undefined : group,
        from: fromDate,
        to: toDate,
      })
      .then(({data}) => {
        if (active) setStatistics(data);
      })
      .catch(() => {
        if (active) setStatisticsError(true);
      });
    return () => {
      active = false;
    };
  }, [
    showStatistics,
    churchId,
    worshipId,
    group,
    fromDate,
    toDate,
    statisticsRequest,
  ]);

  const selectedGroup =
    group === 'all'
      ? t('domain.allGroups')
      : groups.find(option => option.value === group)?.label ??
        t('domain.noGroup');
  const lastDate = new Date(from);
  lastDate.setHours(0, 0, 0, 0);
  lastDate.setDate(
    lastDate.getDate() + ((worshipDay - lastDate.getDay() + 7) % 7),
  );
  const periodDays = Math.max(1, repeatPeriod || 1) * 7;
  while (lastDate <= to) {
    lastDate.setDate(lastDate.getDate() + periodDays);
  }
  lastDate.setDate(lastDate.getDate() - periodDays);

  const version = useRef(0),
    page = useRef(1),
    busy = useRef(false);
  const load = async (reset = false) => {
    if (!churchId || (!reset && busy.current)) return;
    if (reset) {
      version.current++;
      page.current = 1;
      setRows([]);
      setHasMore(false);
      setExpanded(new Set());
    }
    const v = version.current;
    busy.current = true;
    setLoading(true);
    setError(false);
    try {
      const r = await getWorshipEnrollments(churchId, route.params.worshipId, {
        page: page.current,
        take: 30,
        order,
        orderDirection: direction,
        groupId: group === 'all' ? undefined : group,
        fromSessionDate: getDateStringFromDate(from),
        toSessionDate: getDateStringFromDate(to),
      });
      if (v !== version.current) return;
      const data: Enrollment[] = r.data.data ?? [];
      if (!Array.isArray(data)) throw new Error('Invalid enrollment data');
      setRows(prev => (reset ? data : [...prev, ...data]));
      setHasMore(data.length === 30);
      page.current++;
    } catch {
      if (v === version.current) setError(true);
    } finally {
      if (v === version.current) {
        busy.current = false;
        setLoading(false);
      }
    }
  };
  const invalidate = useCallback(() => {
    version.current++;
    busy.current = false;
  }, []);
  useEffect(() => {
    load(true);
    return invalidate; // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    churchId,
    route.params.worshipId,
    group,
    from,
    to,
    order,
    direction,
    invalidate,
  ]);
  const open = (sessionDate?: string) =>
    navigation.navigate(ATTENDANCE_STACK.ROSTER.NAME, {
      ...route.params,
      sessionDate,
    });
  return (
    <ScreenLayout
      header={
        <PageHeader
          title={t('domain.worshipOverview')}
          onBack={() => navigation.goBack()}
          action={
            <Button
              width="auto"
              text={t('domain.worshipRoster')}
              onPress={() => open()}
            />
          }
        />
      }>
      <FlatList
        data={rows}
        keyExtractor={r => String(r.id)}
        onEndReached={() => hasMore && load()}
        onEndReachedThreshold={0.3}
        ListHeaderComponent={
          <View style={domainStyles.section}>
            <SectionTitle>{route.params.worshipTitle}</SectionTitle>
            <SelectField
              label={t('domain.group')}
              value={group}
              options={[
                {value: 'all', label: t('domain.allGroups')},
                {value: 'null', label: t('domain.noGroup')},
                ...groups,
              ]}
              onChange={setGroup}
            />
            <View style={domainStyles.row}>
              <View style={domainStyles.cell}>
                <Field label={t('domain.from')}>
                  <DateField
                    mode="date"
                    value={from}
                    onChange={d => {
                      setFrom(d);
                      if (d > to) setTo(d);
                    }}
                  />
                </Field>
              </View>
              <View style={domainStyles.cell}>
                <Field label={t('domain.to')}>
                  <DateField
                    mode="date"
                    value={to}
                    onChange={d => {
                      setTo(d);
                      if (d < from) setFrom(d);
                    }}
                  />
                </Field>
              </View>
            </View>
            <Button
              variant="secondary"
              text={t(
                showStatistics
                  ? 'domain.hideStatistics'
                  : 'domain.showStatistics',
              )}
              onPress={() => setShowStatistics(value => !value)}
              disabled={!churchId}
            />
            {showStatistics && (
              <View style={domainStyles.section}>
                <InfoRow label={t('domain.worship')} value={worshipTitle} />
                <InfoRow label={t('domain.group')} value={selectedGroup} />
                <InfoRow
                  label={t('domain.lastWorshipDate')}
                  value={
                    getDateStringFromDate(lastDate) >= fromDate
                      ? getDateStringFromDate(lastDate)
                      : undefined
                  }
                />
                {statisticsError ? (
                  <ScreenState
                    kind="error"
                    onRetry={() => setStatisticsRequest(value => value + 1)}
                  />
                ) : statistics ? (
                  <InfoRow
                    label={t('domain.averageAttendanceRate')}
                    value={
                      typeof statistics.attendanceRate?.period === 'number'
                        ? `${statistics.attendanceRate.period}%`
                        : undefined
                    }
                  />
                ) : (
                  <ScreenState kind="loading" />
                )}
              </View>
            )}
            <SectionTitle>{t('domain.memberRecords')}</SectionTitle>
            <View style={[domainStyles.row, {alignItems: 'flex-end'}]}>
              <View style={domainStyles.cell}>
                <SelectField
                  label={t('domain.sort')}
                  value={order}
                  options={[
                    {value: 'groupName', label: t('domain.groupOrder')},
                    {value: 'name', label: t('domain.nameOrder')},
                    {value: 'attendanceRate', label: t('domain.rate')},
                  ]}
                  onChange={setOrder}
                />
              </View>
              <Button
                variant="secondary"
                width="auto"
                text={direction === 'ASC' ? '↑' : '↓'}
                onPress={() =>
                  setDirection(d => (d === 'ASC' ? 'DESC' : 'ASC'))
                }
              />
            </View>
          </View>
        }
        renderItem={({item}) => (
          <View style={[domainStyles.section, domainStyles.divider]}>
            <View style={domainStyles.toolbar}>
              <View style={domainStyles.cell}>
                <MainText fontSize={17} fontWeight={600}>
                  {item.member.name}
                </MainText>
                <MainText color={colors.muted}>
                  {item.member.group?.name || t('domain.noGroup')}
                </MainText>
              </View>
              <MainText fontSize={20} fontWeight={600} color={colors.primary}>
                {Math.round((item.attendanceRate || 0) * 100)}%
              </MainText>
            </View>
            <Button
              variant="secondary"
              text={t('domain.viewRecords')}
              width="auto"
              onPress={() =>
                setExpanded(prev => {
                  const next = new Set(prev);
                  if (next.has(item.id)) next.delete(item.id);
                  else next.add(item.id);
                  return next;
                })
              }
            />
            {expanded.has(item.id) &&
              (item.worshipAttendances ?? [])
                .filter(
                  a =>
                    a.attendanceStatus === 'present' ||
                    a.attendanceStatus === 'absent',
                )
                .map(a => {
                  const date = getDateStringFromDate(
                    getDateFromString(a.sessionDate),
                  );
                  return (
                    <Pressable
                      key={a.id}
                      accessibilityRole="button"
                      style={domainStyles.toolbar}
                      onPress={() => open(date)}>
                      <View style={domainStyles.cell}>
                        <MainText color={colors.primary}>{date}</MainText>
                        {a.note && (
                          <MainText color={colors.muted}>{a.note}</MainText>
                        )}
                      </View>
                      <MainText
                        color={
                          a.attendanceStatus === 'present'
                            ? GREEN.DARK
                            : RED.DARK
                        }>
                        {t(`domain.${a.attendanceStatus}`)}
                      </MainText>
                    </Pressable>
                  );
                })}
          </View>
        )}
        ListEmptyComponent={
          <ScreenState
            kind={loading ? 'loading' : error ? 'error' : 'empty'}
            onRetry={() => load(true)}
          />
        }
        ListFooterComponent={
          rows.length ? (
            loading ? (
              <ScreenState kind="loading" />
            ) : error ? (
              <ScreenState kind="error" onRetry={() => load()} />
            ) : hasMore ? (
              <Button
                variant="secondary"
                text={t('domain.loadMore')}
                onPress={() => load()}
              />
            ) : null
          ) : null
        }
      />
    </ScreenLayout>
  );
}

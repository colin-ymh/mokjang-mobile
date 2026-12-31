import {getMemberDisplayName} from '../../../utils/member-display-name';
import useScrollToTopButton from '../../../hooks/use-scroll-to-top-button';
import SortTabs from '../../atoms/common/tabs/sort-tabs';
import {V2Order} from '../../atoms/common/layout/v2-list-controls';
import {useCallback, useEffect, useRef, useState} from 'react';
import {FlatList, Pressable, StyleSheet, View} from 'react-native';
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
  refreshWorshipEnrollments,
} from '../../../api/worship/worship-enrollment.api';
import {WorshipApi} from '../../../api/worship/worship.api';
import {Worship} from '../../../models/worship/worship';
import {showErrorAlert} from '../../../utils/error-handler';
import useChurchGroups from '../../../hooks/use-church-groups';
import {getDateStringFromDate, getDateFromString} from '../../../utils/date';
import {AdaptiveDetail} from '../../atoms/common/layout/adaptive-layout';
import ScreenLayout, {
  floatingHeaderInset,
} from '../../atoms/common/layout/screen-layout';
import {
  Avatar,
  Field,
  domainStyles,
} from '../../atoms/common/layout/domain-elements';
import {v2SectionStyles} from '../../atoms/common/layout/v2-section';
import V2IconButton, {
  V2Icon,
  v2ActionStyles,
} from '../../atoms/common/button/v2-icon-button';
import BottomSheet from '../../atoms/common/popup/bottom-sheet';
import SelectField from '../../atoms/common/input/select-field';
import DateField from '../../atoms/common/date-field/date-field';
import Button from '../../atoms/common/button/button';
import {MainText} from '../../atoms/common/text/main-text';
import {
  Skeleton,
  SkeletonBlock,
  SkeletonRows,
} from '../../atoms/common/state/skeleton';
import ScreenState from '../../atoms/common/state/screen-state';
import {
  colors,
  control,
  radius,
  spacing,
  typography,
} from '../../../constants/style/tokens';
import {STATUS_FONT_COLOR} from '../../../constants/style/color';
import WorshipEditor from './worship-editor';
const worshipApi = new WorshipApi();

export default function AttendanceOverview({
  route,
  navigation,
}: NativeStackScreenProps<
  AttendanceStackParams,
  typeof ATTENDANCE_STACK.OVERVIEW.NAME
>) {
  return (
    <AttendanceOverviewContent
      params={route.params}
      onChange={navigation.setParams}
      onClose={navigation.goBack}
      addFocusListener={navigation.addListener}
      onOpenRoster={params =>
        navigation.navigate(ATTENDANCE_STACK.ROSTER.NAME, params)
      }
    />
  );
}

export function AttendanceOverviewContent({
  params,
  onChange,
  onClose,
  onOpenRoster,
  addFocusListener,
  presentation,
}: {
  params: AttendanceStackParams[typeof ATTENDANCE_STACK.OVERVIEW.NAME];
  onChange: (
    params: Partial<
      AttendanceStackParams[typeof ATTENDANCE_STACK.OVERVIEW.NAME]
    >,
  ) => void;
  onClose: () => void;
  presentation?: {inline: boolean; visible: boolean};
  addFocusListener?: (event: 'focus', listener: () => void) => () => void;
  onOpenRoster: (
    params: AttendanceStackParams[typeof ATTENDANCE_STACK.ROSTER.NAME],
  ) => void;
}) {
  const {t} = useTranslation();
  const listRef = useRef<FlatList<Enrollment>>(null);
  const scrollToTop = useScrollToTopButton(() =>
    listRef.current?.scrollToOffset({offset: 0, animated: true}),
  );

  const churchId = useSelector(
    (s: RootState) => s.user.user.churchUser?.[0]?.churchId,
  );
  const {groups, loading: groupsLoading} = useChurchGroups(churchId);
  const [filters, setFilters] = useState(defaultFilters);
  const {group, from, to, order, direction} = filters;
  const [rows, setRows] = useState<Enrollment[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [statistics, setStatistics] = useState<{
    attendanceRate: {period: number; overall?: number};
    memberCount?: number;
  }>();
  const [statisticsError, setStatisticsError] = useState(false);
  const [statisticsRequest, setStatisticsRequest] = useState(0);
  const [dateDraft, setDateDraft] = useState<Filters>();
  const [total, setTotal] = useState<number>();
  const periodOptions = [
    {value: 'week', label: t('domain.attendanceThisWeek')},
    {value: 'month', label: t('domain.attendanceThisMonth')},
    {value: 'previousMonth', label: t('domain.attendanceLastMonth')},
    {value: 'threeMonths', label: t('domain.attendanceLastThreeMonths')},
    {value: 'custom', label: t('domain.customPeriod')},
  ] satisfies {value: Period; label: string}[];
  const sortOptions = [
    {value: 'name', label: t('domain.nameOrder')},
    {value: 'groupName', label: t('domain.groupOrder')},
    {value: 'attendanceRate', label: t('domain.rate')},
  ];
  const changePeriod = (current: Filters, period: Period) => ({
    ...current,
    ...(period === 'custom' ? {} : datesForPeriod(period)),
    period,
  });
  const updateDate = (
    current: Filters,
    boundary: 'from' | 'to',
    date: Date,
  ): Filters =>
    boundary === 'from'
      ? {
          ...current,
          period: 'custom',
          from: date,
          to: date > current.to ? date : current.to,
        }
      : {
          ...current,
          period: 'custom',
          to: date,
          from: date < current.from ? date : current.from,
        };
  const [syncing, setSyncing] = useState(false);
  const syncLock = useRef(false);
  const returnedFromRoster = useRef(false);
  const [refresh, setRefresh] = useState(0);
  const [editingWorship, setEditingWorship] = useState<Worship>();
  const [openingEditor, setOpeningEditor] = useState(false);
  const editorLoading = useRef(false);
  const [worshipOptions, setWorshipOptions] = useState<Worship[]>([]);
  const [optionsLoading, setOptionsLoading] = useState(false);
  const [optionsError, setOptionsError] = useState(false);
  const [optionsRetry, setOptionsRetry] = useState(0);
  const fromDate = getDateStringFromDate(from);
  const toDate = getDateStringFromDate(to);
  const {worshipId, worshipTitle, worshipDay, repeatPeriod = 1} = params;

  const openEditor = async () => {
    if (!churchId || editorLoading.current) return;
    editorLoading.current = true;
    setOpeningEditor(true);
    try {
      const {data} = await worshipApi.getWorship({churchId, worshipId});
      const worship: Worship = data?.data ?? data;
      if (!worship || String(worship.id) !== String(worshipId)) {
        throw new Error(t('common.error'));
      }
      setEditingWorship(worship);
    } catch (reason) {
      showErrorAlert(reason);
    } finally {
      editorLoading.current = false;
      setOpeningEditor(false);
    }
  };
  useEffect(() => {
    if (!churchId) return;
    let active = true;
    setOptionsLoading(true);
    setOptionsError(false);
    const loadOptions = async () => {
      const options = new Map<string, Worship>();
      for (let pageNumber = 1; active; pageNumber++) {
        const {data} = await worshipApi.getWorships({
          churchId,
          page: pageNumber,
          take: 30,
        });
        const next: Worship[] = data.data;
        const previousSize = options.size;
        next.forEach(item => options.set(String(item.id), item));
        if (next.length < 30 || options.size === previousSize) break;
      }
      if (active) setWorshipOptions([...options.values()]);
    };
    loadOptions()
      .catch(() => {
        if (active) setOptionsError(true);
      })
      .finally(() => {
        if (active) setOptionsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [churchId, optionsRetry, refresh]);

  useEffect(() => {
    if (!churchId) return;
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
    churchId,
    worshipId,
    group,
    fromDate,
    toDate,
    statisticsRequest,
    refresh,
  ]);

  const groupOptions = [
    {value: 'all', label: t('domain.allGroups'), standalone: true},
    {value: 'null', label: t('domain.noGroup'), standalone: true},
    ...groups,
  ];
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

  const syncEnrollments = async () => {
    if (!churchId || syncLock.current || busy.current) return;
    syncLock.current = true;
    setSyncing(true);
    try {
      await refreshWorshipEnrollments(churchId, worshipId);
      setRefresh(n => n + 1);
    } catch (reason) {
      showErrorAlert(reason);
    } finally {
      syncLock.current = false;
      setSyncing(false);
    }
  };

  const version = useRef(0),
    page = useRef(1),
    busy = useRef(false);
  const load = async (reset = false) => {
    if (!churchId || (!reset && busy.current)) return;
    if (reset) {
      version.current++;
      page.current = 1;
      setRows([]);
      setTotal(undefined);
      setHasMore(false);
      setExpanded(new Set());
    }
    const v = version.current;
    busy.current = true;
    setLoading(true);
    setError(false);
    try {
      const r = await getWorshipEnrollments(churchId, worshipId, {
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
      const count = r.data.totalCount;
      if (typeof count === 'number') setTotal(count);
      setHasMore(
        typeof count === 'number'
          ? page.current * 30 < count
          : data.length === 30,
      );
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
    worshipId,
    group,
    from,
    to,
    order,
    direction,
    refresh,
    invalidate,
  ]);
  useEffect(
    () =>
      addFocusListener?.('focus', () => {
        if (!returnedFromRoster.current) return;
        returnedFromRoster.current = false;
        setRefresh(n => n + 1);
      }),
    [addFocusListener],
  );
  const open = (sessionDate?: string) => {
    returnedFromRoster.current = true;
    onOpenRoster({
      ...params,
      sessionDate,
      groupId: group,
    });
  };
  const reportedRate = statistics?.attendanceRate?.period;
  const rate =
    typeof reportedRate === 'number' && Number.isFinite(reportedRate)
      ? Math.max(0, Math.min(100, reportedRate))
      : undefined;
  const detail = (
    <ScreenLayout
      scrollToTop={scrollToTop}
      grouped
      edges={['top', 'left', 'right', 'bottom']}
      floatingHeader={
        <View pointerEvents="box-none" style={v2ActionStyles.bar}>
          <V2IconButton
            icon="back"
            label={t('common.back')}
            onPress={onClose}
          />
          <View style={v2ActionStyles.group}>
            <V2IconButton
              icon="edit"
              label={t('domain.editWorship')}
              loading={openingEditor}
              disabled={!churchId}
              onPress={openEditor}
            />
            <V2IconButton
              icon="retry"
              label={t('domain.syncAttendanceMembers')}
              loading={syncing}
              disabled={!churchId || loading}
              onPress={syncEnrollments}
            />
          </View>
        </View>
      }>
      <FlatList
        showsVerticalScrollIndicator={false}
        showsHorizontalScrollIndicator={false}
        ref={listRef}
        onScroll={scrollToTop.onScroll}
        scrollEventThrottle={16}
        contentContainerStyle={styles.listContent}
        data={rows}
        keyExtractor={r => String(r.id)}
        onEndReached={() => hasMore && load()}
        onEndReachedThreshold={0.3}
        ItemSeparatorComponent={RecordSeparator}
        ListHeaderComponent={
          <View style={styles.sections}>
            <SelectField
              label={t('domain.worshipLabel')}
              value={String(worshipId)}
              options={[
                {value: String(worshipId), label: worshipTitle},
                ...worshipOptions
                  .filter(worship => String(worship.id) !== String(worshipId))
                  .map(worship => ({
                    value: String(worship.id),
                    label: worship.title,
                  })),
              ]}
              onChange={value => {
                if (value === String(worshipId)) return;
                const selected = worshipOptions.find(
                  worship => String(worship.id) === value,
                );
                if (!selected) return;
                onChange({
                  worshipId: selected.id,
                  worshipTitle: selected.title,
                  worshipDay: selected.worshipDay,
                  repeatPeriod: selected.repeatPeriod,
                });
                setFilters(current => ({...current, group: 'all'}));
              }}
            />
            {optionsError ? (
              <ScreenState
                kind="error"
                onRetry={() => setOptionsRetry(n => n + 1)}
              />
            ) : optionsLoading && !worshipOptions.length ? (
              <Skeleton>
                <SkeletonBlock width="36%" />
              </Skeleton>
            ) : null}
            <View style={styles.scopeRow}>
              <View style={domainStyles.cell}>
                <SelectField
                  label={t('domain.group')}
                  value={group}
                  options={groupOptions}
                  hierarchy
                  presentation="picker"
                  appearance="grouped"
                  loading={groupsLoading && group !== 'all' && group !== 'null'}
                  onChange={value =>
                    setFilters(current => ({...current, group: value}))
                  }
                />
              </View>
              <View style={domainStyles.cell}>
                <SelectField
                  label={t('domain.period')}
                  value={filters.period}
                  options={periodOptions}
                  onChange={period => {
                    if (period === 'custom') {
                      setDateDraft(filters);
                    } else {
                      setFilters(current => changePeriod(current, period));
                    }
                  }}
                />
              </View>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('domain.worshipRoster')}
              onPress={() => open()}
              style={styles.rosterAction}>
              <MainText
                style={domainStyles.cell}
                color={colors.surface}
                fontWeight={600}>
                {t('domain.worshipRoster')}
              </MainText>
              <V2Icon name="next" color={colors.surface} size={18} />
            </Pressable>
            <View style={styles.statistics}>
              <View style={styles.statisticDetails}>
                <MainText fontWeight={600}>
                  {t('domain.averageAttendanceRate')}
                </MainText>
                {statisticsError ? (
                  <ScreenState
                    kind="error"
                    onRetry={() => setStatisticsRequest(value => value + 1)}
                  />
                ) : !statistics && churchId ? (
                  <Skeleton>
                    <View style={domainStyles.row}>
                      <SkeletonBlock width={60} height={36} />
                      <SkeletonBlock width="60%" height={8} round />
                    </View>
                  </Skeleton>
                ) : (
                  <View style={domainStyles.row}>
                    <MainText
                      color={colors.accentText}
                      fontSize={32}
                      fontWeight={700}>
                      {rate === undefined ? '—' : `${rate}%`}
                    </MainText>
                    {rate !== undefined && (
                      <View accessible={false} style={styles.track}>
                        <View style={[styles.progress, {width: `${rate}%`}]} />
                      </View>
                    )}
                  </View>
                )}
                {(getDateStringFromDate(lastDate) >= fromDate ||
                  typeof statistics?.memberCount === 'number') && (
                  <View style={styles.statisticMeta}>
                    {getDateStringFromDate(lastDate) >= fromDate && (
                      <MainText
                        color={colors.muted}
                        fontSize={typography.caption}>
                        {t('domain.lastWorshipDate')} ·{' '}
                        {getDateStringFromDate(lastDate)}
                      </MainText>
                    )}
                    {typeof statistics?.memberCount === 'number' && (
                      <MainText
                        color={colors.muted}
                        fontSize={typography.caption}
                        style={styles.statisticCount}>
                        {t('domain.attendanceMemberCount', {
                          count: statistics.memberCount,
                        })}
                      </MainText>
                    )}
                  </View>
                )}
              </View>
            </View>
            {total !== undefined && (
              <MainText color={colors.muted} fontSize={typography.caption}>
                {t('domain.attendanceMemberCount', {count: total})}
              </MainText>
            )}
            <View style={styles.sortBar}>
              <View style={styles.sortTabs}>
                <SortTabs
                  value={order}
                  options={sortOptions}
                  onChange={value =>
                    setFilters(current =>
                      current.order === value
                        ? current
                        : {...current, order: value, direction: 'ASC'},
                    )
                  }
                />
              </View>
              <V2Order
                label={
                  sortOptions.find(option => option.value === order)?.label ??
                  t('domain.groupOrder')
                }
                ascending={direction === 'ASC'}
                onPress={() =>
                  setFilters(current => ({
                    ...current,
                    direction: current.direction === 'ASC' ? 'DESC' : 'ASC',
                  }))
                }
              />
            </View>
          </View>
        }
        renderItem={({item, index}) => {
          const isExpanded = expanded.has(item.id);
          return (
            <View
              style={[
                styles.record,
                index === 0 && styles.first,
                index === rows.length - 1 && styles.last,
              ]}>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{expanded: isExpanded}}
                style={[domainStyles.toolbar, styles.memberRow]}
                onPress={() =>
                  setExpanded(prev => {
                    const next = new Set(prev);
                    if (next.has(item.id)) next.delete(item.id);
                    else next.add(item.id);
                    return next;
                  })
                }>
                <Avatar
                  uri={item.member.profileImageUrl}
                  size={control.touch}
                />
                <View style={[domainStyles.cell, styles.memberIdentity]}>
                  <MainText fontSize={typography.body} fontWeight={600}>
                    {getMemberDisplayName(item.member)}
                  </MainText>
                  <MainText color={colors.muted}>
                    {item.member.group?.name || t('domain.noGroup')}
                  </MainText>
                </View>
                <MainText fontWeight={600}>
                  {Math.round((item.attendanceRate || 0) * 100)}%
                </MainText>
                <V2Icon
                  name={isExpanded ? 'up' : 'down'}
                  size={16}
                  color={colors.muted}
                />
              </Pressable>
              {isExpanded &&
                (item.worshipAttendances ?? [])
                  .filter(a => {
                    const date = getDateStringFromDate(
                      getDateFromString(a.sessionDate),
                    );
                    return (
                      date >= fromDate &&
                      date <= toDate &&
                      (a.attendanceStatus === 'present' ||
                        a.attendanceStatus === 'absent')
                    );
                  })
                  .map(a => {
                    const date = getDateStringFromDate(
                      getDateFromString(a.sessionDate),
                    );
                    return (
                      <Pressable
                        key={a.id}
                        accessibilityRole="button"
                        style={[domainStyles.toolbar, styles.history]}
                        onPress={() => open(date)}>
                        <View style={domainStyles.cell}>
                          <MainText color={colors.accentText}>{date}</MainText>
                          {a.note && (
                            <MainText color={colors.muted}>{a.note}</MainText>
                          )}
                        </View>
                        <MainText
                          color={
                            a.attendanceStatus === 'present'
                              ? STATUS_FONT_COLOR.PRESENT
                              : STATUS_FONT_COLOR.ABSENT
                          }>
                          {t(`domain.${a.attendanceStatus}`)}
                        </MainText>
                      </Pressable>
                    );
                  })}
            </View>
          );
        }}
        ListEmptyComponent={
          loading ? (
            <SkeletonRows kind="attendance" />
          ) : (
            <View style={[v2SectionStyles.panel, v2SectionStyles.inset]}>
              <ScreenState
                kind={error ? 'error' : 'empty'}
                message={error ? undefined : t('domain.attendanceEmpty')}
                onRetry={() => load(true)}
              />
            </View>
          )
        }
        ListFooterComponent={
          rows.length ? (
            loading ? (
              <SkeletonRows kind="attendance" count={2} />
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
  return (
    <>
      {presentation ? (
        <AdaptiveDetail
          visible={presentation.visible}
          inline={presentation.inline}
          onClose={onClose}>
          {detail}
        </AdaptiveDetail>
      ) : (
        detail
      )}
      {dateDraft && (
        <BottomSheet
          visible
          title={t('domain.chooseAttendanceDates')}
          presentation="v2"
          tall
          scroll
          onClose={() => setDateDraft(undefined)}
          confirm={{
            label: t('common.confirm'),
            onPress: () => {
              const {from: start, to: end} = dateDraft;
              setFilters(current => ({
                ...current,
                from: start,
                to: end,
                period: 'custom',
              }));
              setDateDraft(undefined);
            },
          }}>
          <Field label={t('domain.from')}>
            <DateField
              mode="date"
              fieldLabel={t('domain.from')}
              value={dateDraft.from}
              onChange={date =>
                setDateDraft(
                  current => current && updateDate(current, 'from', date),
                )
              }
            />
          </Field>
          <Field label={t('domain.to')}>
            <DateField
              mode="date"
              fieldLabel={t('domain.to')}
              value={dateDraft.to}
              onChange={date =>
                setDateDraft(
                  current => current && updateDate(current, 'to', date),
                )
              }
            />
          </Field>
        </BottomSheet>
      )}
      {editingWorship && churchId != null && (
        <WorshipEditor
          churchId={churchId}
          worship={editingWorship}
          api={worshipApi}
          onClose={() => setEditingWorship(undefined)}
          onPreview={values =>
            onChange({
              worshipTitle: values.title,
              worshipDay: values.worshipDay,
              repeatPeriod: values.repeatPeriod,
            })
          }
          onSaved={input => {
            setEditingWorship(undefined);
            if (!input) {
              onClose();
              return;
            }
            onChange({
              worshipTitle: input.title,
              worshipDay: input.worshipDay,
              repeatPeriod: input.repeatPeriod,
            });
            const previousTargets =
              editingWorship.worshipTargetGroupIds ??
              editingWorship.worshipTargetGroups?.map(
                target => target.group.id,
              ) ??
              [];
            if (
              previousTargets.map(String).sort().join(',') !==
              input.worshipTargetGroupIds.slice().sort().join(',')
            ) {
              setFilters(current => ({...current, group: 'all'}));
            }
            setRefresh(n => n + 1);
          }}
        />
      )}
    </>
  );
}

type Period = 'week' | 'month' | 'previousMonth' | 'threeMonths' | 'custom';
type Filters = {
  group: string;
  from: Date;
  to: Date;
  order: string;
  direction: 'ASC' | 'DESC';
  period: Period;
};

function datesForPeriod(period: Exclude<Period, 'custom'>) {
  const today = new Date();
  const year = today.getFullYear();
  const month = today.getMonth();
  if (period === 'week') {
    const from = new Date(today);
    from.setDate(from.getDate() - 7);
    return {from, to: today};
  }
  if (period === 'month') return {from: new Date(year, month, 1), to: today};
  if (period === 'previousMonth')
    return {
      from: new Date(year, month - 1, 1),
      to: new Date(year, month, 0, 23, 59, 59),
    };
  const from = new Date(today);
  from.setDate(1);
  from.setMonth(month - 3);
  from.setDate(
    Math.min(
      today.getDate(),
      new Date(from.getFullYear(), from.getMonth() + 1, 0).getDate(),
    ),
  );
  return {from, to: today};
}

function defaultFilters(): Filters {
  return {
    group: 'all',
    order: 'groupName',
    direction: 'ASC',
    period: 'threeMonths',
    ...datesForPeriod('threeMonths'),
  };
}

function RecordSeparator() {
  return (
    <View style={styles.record}>
      <View style={v2SectionStyles.separator} />
    </View>
  );
}

const styles = StyleSheet.create({
  sortBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    columnGap: spacing.sm,
    flexWrap: 'wrap',
  },
  sortTabs: {flexShrink: 1},
  scopeRow: {flexDirection: 'row', gap: spacing.md, alignItems: 'flex-start'},
  statistics: {
    padding: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.control,
    borderWidth: 1,
    borderColor: colors.border,
  },
  statisticDetails: {gap: spacing.sm},
  statisticMeta: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    gap: spacing.xs,
  },
  statisticCount: {marginStart: 'auto', textAlign: 'right'},
  rosterAction: {
    minHeight: control.height,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.primary,
    borderRadius: radius.control,
  },
  listContent: {paddingTop: floatingHeaderInset, paddingBottom: spacing.lg},
  sections: {gap: spacing.lg, paddingBottom: spacing.md},
  track: {
    flex: 1,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.background,
    overflow: 'hidden',
  },
  progress: {height: '100%', borderRadius: 4, backgroundColor: colors.primary},
  record: {backgroundColor: colors.surface},
  first: {
    borderTopLeftRadius: radius.grouped,
    borderTopRightRadius: radius.grouped,
  },
  last: {
    borderBottomLeftRadius: radius.grouped,
    borderBottomRightRadius: radius.grouped,
  },
  memberRow: {minHeight: control.touch + spacing.xxl, padding: spacing.lg},
  memberIdentity: {gap: spacing.xs},
  history: {
    backgroundColor: colors.background,
    marginHorizontal: spacing.lg,
    marginBottom: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.control,
  },
});

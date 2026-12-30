import {useAppToast} from '../../atoms/common/popup/app-toast';
import {getMemberDisplayName} from '../../../utils/member-display-name';
import useScrollToTopButton from '../../../hooks/use-scroll-to-top-button';
import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  View,
  SectionList,
  StyleSheet,
  Pressable,
  useWindowDimensions,
} from 'react-native';
import {useNavigation, useRoute, RouteProp} from '@react-navigation/native';
import {useSelector} from 'react-redux';
import {useTranslation} from 'react-i18next';
import {RootState} from '../../../redux/store';
import {WorshipSessionsApi} from '../../../api/worship/worship-sessions.api';
import {WorshipAttendancesApi} from '../../../api/worship/worship-attendances.api';
import {WorshipApi} from '../../../api/worship/worship.api';
import {Worship, WorshipAttendance} from '../../../models/worship/worship';
import {
  ATTENDANCE_STACK,
  AttendanceStackParams,
} from '../../../constants/navigator/navigator';
import {getDateStringFromDate, getDateFromString} from '../../../utils/date';
import {
  getLatestWorshipDate,
  isWorshipSessionDate,
} from '../../../utils/worship-date';
import {showErrorAlert} from '../../../utils/error-handler';
import useChurchGroups from '../../../hooks/use-church-groups';
import ScreenLayout, {
  floatingHeaderInset,
} from '../../atoms/common/layout/screen-layout';
import V2IconButton, {
  V2Icon,
  v2ActionStyles,
} from '../../atoms/common/button/v2-icon-button';
import {v2SectionStyles} from '../../atoms/common/layout/v2-section';
import {
  Avatar,
  Field,
  domainStyles,
} from '../../atoms/common/layout/domain-elements';
import {MainText} from '../../atoms/common/text/main-text';
import Button from '../../atoms/common/button/button';
import DateField from '../../atoms/common/date-field/date-field';
import SelectField from '../../atoms/common/input/select-field';
import BorderInput from '../../atoms/common/input/border-input';
import BottomSheet from '../../atoms/common/popup/bottom-sheet';
import {SkeletonRows} from '../../atoms/common/state/skeleton';
import ScreenState from '../../atoms/common/state/screen-state';
import {
  colors,
  spacing,
  typography,
  control,
  radius,
} from '../../../constants/style/tokens';
import {
  DESTRUCTIVE,
  RED,
  STATUS_FONT_COLOR,
} from '../../../constants/style/color';
type Change = {attendanceStatus?: 'present' | 'absent'; note?: string};
type Receipt = {
  pending?: boolean;
  error?: boolean;
  change?: Change;
};
type Scope = {
  version: number;
  worshipId: string;
  sessionId: string;
  sessionDate: string;
  groupId?: string;
};
export default function RosterScreen() {
  const {t} = useTranslation();
  const showToast = useAppToast();
  const {height: windowHeight} = useWindowDimensions();
  const listRef = useRef<SectionList<WorshipAttendance>>(null);
  const scrollToTop = useScrollToTopButton(() =>
    listRef.current?.getScrollResponder()?.scrollTo({y: 0, animated: true}),
  );

  const navigation = useNavigation();
  const {params} =
    useRoute<
      RouteProp<AttendanceStackParams, typeof ATTENDANCE_STACK.ROSTER.NAME>
    >();
  const churchId = useSelector(
    (s: RootState) => s.user.user.churchUser?.[0]?.churchId,
  );
  const sessions = useMemo(() => new WorshipSessionsApi(), []),
    api = useMemo(() => new WorshipAttendancesApi(), []),
    worshipApi = useMemo(() => new WorshipApi(), []);
  const {
    groups,
    loading: groupsLoading,
    error: groupError,
    retry: retryGroups,
  } = useChurchGroups(churchId);
  const [worships, setWorships] = useState<Worship[]>([
    {
      id: params.worshipId,
      title: params.worshipTitle,
      worshipDay: params.worshipDay,
      repeatPeriod: 1,
    },
  ]);
  const {worshipId, worshipDay: day} = params;
  const [date, setDate] = useState(() => {
    const selected = getDateFromString(params.sessionDate || '');
    return selected &&
      selected <= new Date() &&
      isWorshipSessionDate(selected, day)
      ? selected
      : getLatestWorshipDate(day);
  });
  const sessionDate = getDateStringFromDate(date);
  const [groupId, setGroupId] = useState(params.groupId ?? 'all');
  const [records, setRecords] = useState<WorshipAttendance[]>([]),
    [receipts, setReceipts] = useState<Record<string, Receipt>>({}),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(false),
    [refreshing, setRefreshing] = useState(false),
    [hasMore, setHasMore] = useState(false),
    [noteId, setNoteId] = useState<string>(),
    [note, setNote] = useState('');
  const version = useRef(0),
    scope = useRef<Scope | undefined>(undefined),
    cursor = useRef<string | undefined>(undefined),
    busy = useRef(false),
    more = useRef(false),
    refreshLock = useRef(false),
    pending = useRef(new Set<string>()),
    current = useRef<WorshipAttendance[]>([]);
  const latestWorshipDate = getLatestWorshipDate(day);
  const isDateSelectable = (value: Date) => isWorshipSessionDate(value, day);
  const reset = useCallback(() => {
    version.current++;
    scope.current = undefined;
    cursor.current = undefined;
    busy.current = false;
    more.current = false;
    pending.current = new Set();
    current.current = [];
    setRecords([]);
    setReceipts({});
    setHasMore(false);
    setLoading(false);
    setError(false);
    setNoteId(undefined);
  }, []);
  useEffect(() => {
    let active = true;
    if (churchId)
      worshipApi
        .getWorships({churchId, take: 100})
        .then(res => {
          if (active && Array.isArray(res.data.data)) {
            const all: Worship[] = res.data.data;
            setWorships(prev =>
              all.some(x => x.id === params.worshipId)
                ? all
                : [...prev, ...all],
            );
          }
        })
        .catch(() => {});
    return () => {
      active = false;
    };
  }, [churchId, worshipApi, params.worshipId]);
  const invalidate = useCallback(() => {
    version.current++;
    scope.current = undefined;
  }, []);
  useEffect(() => invalidate, [churchId, invalidate]);
  const update = useCallback((next: WorshipAttendance[]) => {
    current.current = next;
    setRecords(next);
  }, []);
  const load = useCallback(
    async (target: Scope) => {
      if (
        !churchId ||
        busy.current ||
        refreshLock.current ||
        target.version !== version.current
      )
        return;
      busy.current = true;
      setLoading(true);
      setError(false);
      const requested = cursor.current;
      try {
        const res = await api.getWorshipAttendances({
          churchId,
          worshipId: target.worshipId,
          sessionId: target.sessionId,
          groupId: target.groupId,
          cursor: requested,
        });
        if (target.version !== version.current) return;
        const data: WorshipAttendance[] = res.data.data;
        if (!Array.isArray(data)) throw new Error('Invalid roster');
        const next = res.data.nextCursor ?? undefined;
        if (res.data.hasMore && (!next || next === requested))
          throw new Error('Invalid cursor');
        const known = new Set(current.current.map(a => a.id));
        update([...current.current, ...data.filter(a => !known.has(a.id))]);
        cursor.current = next;
        more.current = Boolean(res.data.hasMore);
        setHasMore(more.current);
      } catch {
        if (target.version === version.current) setError(true);
      } finally {
        if (target.version === version.current) {
          busy.current = false;
          setLoading(false);
        }
      }
    },
    [api, churchId, update],
  );
  const start = useCallback(async () => {
    if (!churchId) return;
    const previous = scope.current;
    reset();
    setLoading(true);
    const v = version.current;
    try {
      let sessionId: string;
      if (
        previous?.worshipId === worshipId &&
        previous.sessionDate === sessionDate
      ) {
        sessionId = previous.sessionId;
      } else {
        const res = await sessions.getWorshipSessionByDate({
          churchId,
          worshipId,
          sessionDate,
        });
        if (v !== version.current) return;
        const session = res.data.data ?? res.data;
        if (!session?.id) throw new Error('Invalid session');
        sessionId = String(session.id);
        try {
          await api.refreshWorshipAttendances({churchId, worshipId, sessionId});
        } catch (reason) {
          if (v === version.current) showErrorAlert(reason);
        }
      }
      if (v !== version.current) return;
      const target = {
        version: v,
        worshipId,
        sessionId,
        sessionDate,
        groupId: groupId === 'all' ? undefined : groupId,
      };
      scope.current = target;
      await load(target);
    } catch {
      if (v === version.current) {
        setError(true);
        setLoading(false);
      }
    }
  }, [api, churchId, groupId, load, reset, sessionDate, sessions, worshipId]);
  useEffect(() => {
    start();
  }, [start]);
  const refreshRoster = async () => {
    const target = scope.current;
    if (
      !churchId ||
      !target ||
      loading ||
      refreshLock.current ||
      pending.current.size
    )
      return;
    refreshLock.current = true;
    setRefreshing(true);
    try {
      await api.refreshWorshipAttendances({
        churchId,
        worshipId: target.worshipId,
        sessionId: target.sessionId,
      });
    } catch (reason) {
      if (scope.current === target) showErrorAlert(reason);
      return;
    } finally {
      refreshLock.current = false;
      setRefreshing(false);
    }
    if (scope.current === target) await start();
  };
  const save = async (id: string, change: Change) => {
    const target = scope.current;
    const previous = current.current.find(a => a.id === id);
    if (
      !churchId ||
      !target ||
      !previous ||
      refreshLock.current ||
      pending.current.has(id)
    )
      return false;
    pending.current.add(id);
    setReceipts(prev => ({...prev, [id]: {pending: true}}));
    update(current.current.map(a => (a.id === id ? {...a, ...change} : a)));
    try {
      await api.editWorshipAttendance({
        churchId,
        worshipId: target.worshipId,
        sessionId: target.sessionId,
        attendanceId: id,
        body: change,
      });
      if (target.version !== version.current) return false;
      setReceipts(prev => ({...prev, [id]: {}}));
      return true;
    } catch {
      if (target.version === version.current) {
        update(current.current.map(a => (a.id === id ? previous : a)));
        setReceipts(prev => ({...prev, [id]: {error: true, change}}));
      }
      return false;
    } finally {
      if (target.version === version.current) pending.current.delete(id);
    }
  };
  const activeWorship = worships.find(w => w.id === worshipId);
  const targetGroups = (
    activeWorship?.worshipTargetGroupIds ??
    activeWorship?.worshipTargetGroups?.map(target => target.group.id) ??
    []
  ).map(String);
  const allowedGroups = targetGroups.length
    ? groups.filter(
        g =>
          targetGroups.includes(g.value) ||
          g.ancestorIds.some(id => targetGroups.includes(id)),
      )
    : groups;
  const groupOptions = [
    {value: 'all', label: t('domain.allGroups'), standalone: true},
    {value: 'null', label: t('domain.noGroup'), standalone: true},
    ...allowedGroups,
  ];
  const grouped = new Map<string, {title: string; data: WorshipAttendance[]}>();
  for (const a of records) {
    const {group, groupId: memberGroupId} = a.worshipEnrollment.member;
    const id = String(group?.id ?? memberGroupId ?? 'null');
    const existing = grouped.get(id);
    if (existing) existing.data.push(a);
    else
      grouped.set(id, {
        title:
          groups.find(option => option.value === id)?.label ??
          group?.name ??
          t(id === 'null' ? 'domain.noGroup' : 'domain.group'),
        data: [a],
      });
  }
  const present = records.filter(
    item => item.attendanceStatus === 'present',
  ).length;
  const absent = records.filter(
    item => item.attendanceStatus === 'absent',
  ).length;
  const metrics = [
    {
      label: t('domain.attendanceLoaded'),
      value: records.length,
      tint: colors.text,
    },
    {
      label: t('domain.present'),
      value: present,
      tint: STATUS_FONT_COLOR.PRESENT,
    },
    {label: t('domain.absent'), value: absent, tint: STATUS_FONT_COLOR.ABSENT},
    {
      label: t('domain.unknown'),
      value: records.length - present - absent,
      tint: colors.muted,
    },
  ];
  const row = ({
    item,
    index,
    section,
  }: {
    item: WorshipAttendance;
    index: number;
    section: {data: readonly WorshipAttendance[]};
  }) => {
    const m = item.worshipEnrollment.member,
      receipt = receipts[item.id];
    return (
      <View
        style={[
          styles.row,
          index === 0 && styles.firstRow,
          index === section.data.length - 1 && styles.lastRow,
        ]}>
        <View style={domainStyles.row}>
          <Avatar uri={m.profileImageUrl} size={spacing.xxl} />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${getMemberDisplayName(m)}, ${t(
              'domain.note',
            )}`}
            style={[domainStyles.cell, styles.memberTarget]}
            onPress={() => {
              setNoteId(item.id);
              setNote(item.note || '');
            }}>
            <View style={styles.member}>
              <MainText
                fontSize={typography.body}
                fontWeight={600}
                style={styles.memberName}>
                {getMemberDisplayName(m)}
              </MainText>
              <V2Icon name="next" size={15} color={colors.muted} />
            </View>
            <MainText color={colors.muted} fontSize={typography.caption}>
              {item.note
                ? t('domain.attendanceHasNote')
                : t(`domain.${item.attendanceStatus}`)}
            </MainText>
          </Pressable>
          {(['present', 'absent'] as const).map(status => {
            const active = item.attendanceStatus === status;
            return (
              <V2IconButton
                key={status}
                surface="solid"
                icon={status === 'present' ? 'check' : 'close'}
                status={status}
                selected={active}
                disabled={!!receipt?.pending}
                label={`${getMemberDisplayName(m)}, ${t(`domain.${status}`)}`}
                onPress={() => {
                  if (!active) save(item.id, {attendanceStatus: status});
                }}
              />
            );
          })}
        </View>
        {receipt?.error && !receipt.pending ? (
          <View style={[domainStyles.row, styles.error]}>
            <MainText color={RED.DARK} style={domainStyles.cell}>
              {t('domain.saveFailed')}
            </MainText>
            <V2IconButton
              surface="plain"
              icon="retry"
              label={t('common.retry')}
              onPress={() => {
                if (receipt.change) save(item.id, receipt.change);
              }}
            />
          </View>
        ) : null}
      </View>
    );
  };
  const filtersDisabled =
    loading ||
    refreshing ||
    Object.values(receipts).some(receipt => receipt.pending);
  return (
    <ScreenLayout
      scrollToTop={scrollToTop}
      grouped
      edges={['top', 'left', 'right', 'bottom']}
      floatingHeader={
        <View pointerEvents="box-none" style={v2ActionStyles.bar}>
          <V2IconButton
            icon="back"
            label={t('common.back')}
            onPress={() => navigation.goBack()}
          />
          <MainText
            accessibilityRole="header"
            fontSize={typography.section}
            fontWeight={700}>
            {t('domain.attendanceRosterTitle')}
          </MainText>
          <V2IconButton
            icon="retry"
            label={t('domain.syncAttendanceMembers')}
            disabled={!scope.current || filtersDisabled || !!noteId}
            onPress={refreshRoster}
          />
        </View>
      }>
      <SectionList
        showsVerticalScrollIndicator={false}
        showsHorizontalScrollIndicator={false}
        ref={listRef}
        onScroll={scrollToTop.onScroll}
        scrollEventThrottle={16}
        contentContainerStyle={styles.listContent}
        style={styles.list}
        sections={Array.from(grouped.values())}
        keyExtractor={a => String(a.id)}
        renderItem={row}
        renderSectionHeader={({section}) => (
          <View style={styles.groupHeading}>
            <MainText style={domainStyles.cell} fontWeight={700}>
              {section.title}
            </MainText>
          </View>
        )}
        stickySectionHeadersEnabled={false}
        keyboardShouldPersistTaps="handled"
        onEndReached={() => {
          if (scope.current && more.current) load(scope.current);
        }}
        onEndReachedThreshold={0.3}
        ListHeaderComponent={
          <View style={styles.scope}>
            <View style={v2SectionStyles.heading}>
              <MainText
                accessibilityRole="header"
                fontSize={typography.title}
                fontWeight={700}>
                {activeWorship?.title ?? params.worshipTitle}
              </MainText>
            </View>
            <View style={styles.filterRow}>
              <View style={[domainStyles.cell, styles.dateFilter]}>
                <Field label={t('domain.date')}>
                  <DateField
                    fieldLabel={t('domain.date')}
                    maximumDate={latestWorshipDate}
                    isDateSelectable={isDateSelectable}
                    disabled={filtersDisabled}
                    mode="date"
                    value={date}
                    onChange={setDate}
                  />
                </Field>
              </View>
              <View style={domainStyles.cell}>
                <SelectField
                  appearance="grouped"
                  label={t('domain.group')}
                  presentation="picker"
                  hierarchy
                  disabled={filtersDisabled || groupsLoading}
                  value={groupId}
                  options={groupOptions}
                  onChange={setGroupId}
                />
              </View>
            </View>
            {groupError && (
              <Button
                variant="secondary"
                text={t('common.retry')}
                onPress={retryGroups}
              />
            )}
            <View style={styles.metrics}>
              {metrics.map(({label, value, tint}) => (
                <View key={label} style={styles.metric}>
                  <MainText
                    color={tint}
                    fontSize={typography.title}
                    fontWeight={700}>
                    {value}
                  </MainText>
                  <MainText color={colors.muted} fontSize={typography.caption}>
                    {label}
                  </MainText>
                </View>
              ))}
            </View>
          </View>
        }
        ListFooterComponent={
          loading || error || !records.length || hasMore ? (
            <View style={domainStyles.section}>
              {loading ? (
                <SkeletonRows kind="roster" count={records.length ? 2 : 4} />
              ) : error ? (
                <ScreenState
                  kind="error"
                  onRetry={() =>
                    scope.current ? load(scope.current) : start()
                  }
                />
              ) : !records.length ? (
                <View style={[v2SectionStyles.panel, v2SectionStyles.inset]}>
                  <ScreenState kind="empty" message={t('domain.rosterEmpty')} />
                </View>
              ) : hasMore ? (
                <Button
                  variant="secondary"
                  text={t('domain.loadMore')}
                  onPress={() => scope.current && load(scope.current)}
                />
              ) : null}
            </View>
          ) : null
        }
      />
      <BottomSheet
        presentation="v2"
        minHeight="56%"
        scroll
        title={
          getMemberDisplayName(
            records.find(record => record.id === noteId)?.worshipEnrollment
              .member,
          ) || t('domain.note')
        }
        visible={!!noteId}
        onClose={() => setNoteId(undefined)}
        confirm={{
          label: t('domain.save'),
          loading: !!noteId && !!receipts[noteId]?.pending,
          onPress: async () => {
            if (noteId && (await save(noteId, {note}))) {
              showToast(t('toast.saved'));
              setNoteId(undefined);
            }
          },
        }}>
        <Field label={t('domain.note')}>
          <BorderInput
            accessibilityLabel={t('domain.note')}
            placeholder={t('placeholder.attendanceNote')}
            multiline
            textAlignVertical="top"
            height={windowHeight * 0.34}
            value={note}
            onChangeText={setNote}
          />
        </Field>
        {!!noteId && receipts[noteId]?.error && (
          <MainText color={RED.DARK}>{t('domain.saveFailed')}</MainText>
        )}
      </BottomSheet>
    </ScreenLayout>
  );
}
const styles = StyleSheet.create({
  listContent: {paddingTop: floatingHeaderInset, paddingBottom: spacing.lg},
  list: {flex: 1},
  scope: {gap: spacing.md, paddingBottom: spacing.md},
  filterRow: {flexDirection: 'row', gap: spacing.md, alignItems: 'flex-start'},
  dateFilter: {flex: 1.4},
  row: {
    backgroundColor: colors.surface,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  lastRow: {
    borderBottomWidth: 0,
    borderBottomLeftRadius: radius.grouped,
    borderBottomRightRadius: radius.grouped,
    marginBottom: spacing.lg,
  },
  firstRow: {
    borderTopLeftRadius: radius.grouped,
    borderTopRightRadius: radius.grouped,
  },
  groupHeading: {paddingBottom: spacing.sm, paddingTop: spacing.sm},
  metrics: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    backgroundColor: colors.surface,
    padding: spacing.md,
    borderRadius: radius.grouped,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.sm,
  },
  metric: {flexGrow: 1, flexBasis: '20%', minWidth: 54, alignItems: 'center'},
  member: {flexDirection: 'row', alignItems: 'center', gap: spacing.xs},
  memberTarget: {
    minHeight: control.touch,
    justifyContent: 'center',
    gap: spacing.xs,
  },
  memberName: {flexShrink: 1},
  error: {
    backgroundColor: DESTRUCTIVE.EXTRA_LIGHT,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.control,
  },
});

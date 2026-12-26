import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {View, SectionList, StyleSheet, Pressable} from 'react-native';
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
import useChurchGroups from '../../../hooks/use-church-groups';
import ScreenLayout, {
  PageHeader,
} from '../../atoms/common/layout/screen-layout';
import {
  Field,
  SectionTitle,
  domainStyles,
} from '../../atoms/common/layout/domain-elements';
import {MainText} from '../../atoms/common/text/main-text';
import Button from '../../atoms/common/button/button';
import DateField from '../../atoms/common/date-field/date-field';
import SelectField from '../../atoms/common/input/select-field';
import BorderInput from '../../atoms/common/input/border-input';
import BottomSheet from '../../atoms/common/popup/bottom-sheet';
import ScreenState from '../../atoms/common/state/screen-state';
import {
  colors,
  spacing,
  typography,
  control,
  radius,
} from '../../../constants/style/tokens';
import {GREEN, RED} from '../../../constants/style/color';
type Change = {attendanceStatus?: 'present' | 'absent'; note?: string};
type Receipt = {
  pending?: boolean;
  error?: boolean;
  saved?: boolean;
  change?: Change;
};
type Scope = {
  version: number;
  worshipId: string;
  sessionId: string;
  groupId?: string;
};
export default function RosterScreen() {
  const {t} = useTranslation();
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
  const [worshipId, setWorshipId] = useState(params.worshipId),
    [date, setDate] = useState(() => {
      const selected = getDateFromString(params.sessionDate || '');
      return selected && isWorshipSessionDate(selected, params.worshipDay)
        ? selected
        : getLatestWorshipDate(params.worshipDay);
    }),
    [groupId, setGroupId] = useState<string>(),
    [started, setStarted] = useState(false);
  const [records, setRecords] = useState<WorshipAttendance[]>([]),
    [receipts, setReceipts] = useState<Record<string, Receipt>>({}),
    [loading, setLoading] = useState(false),
    [error, setError] = useState(false),
    [hasMore, setHasMore] = useState(false),
    [noteId, setNoteId] = useState<string>(),
    [note, setNote] = useState(''),
    [worshipError, setWorshipError] = useState(false);
  const version = useRef(0),
    scope = useRef<Scope | undefined>(undefined),
    cursor = useRef<string | undefined>(undefined),
    busy = useRef(false),
    more = useRef(false),
    pending = useRef(new Set<string>()),
    current = useRef<WorshipAttendance[]>([]);
  const day =
    worships.find(w => w.id === worshipId)?.worshipDay ?? params.worshipDay;
  const valid = isWorshipSessionDate(date, day);
  const dayLabel = t(`domain.weekdays.${day}`);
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
    setStarted(false);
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
        .catch(() => {
          if (active) setWorshipError(true);
        });
    return () => {
      active = false;
    };
  }, [churchId, worshipApi, params.worshipId]);
  const invalidate = useCallback(() => {
    version.current++;
    scope.current = undefined;
  }, []);
  useEffect(() => {
    reset();
    return invalidate;
  }, [churchId, reset, invalidate]);
  const update = (next: WorshipAttendance[]) => {
    current.current = next;
    setRecords(next);
  };
  const load = async (target: Scope) => {
    if (!churchId || busy.current || target.version !== version.current) return;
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
  };
  const start = async () => {
    if (!churchId || !valid || groupId === undefined || loading) return;
    reset();
    setStarted(true);
    setLoading(true);
    const v = version.current;
    try {
      const res = await sessions.getWorshipSessionByDate({
        churchId,
        worshipId,
        sessionDate: getDateStringFromDate(date),
      });
      if (v !== version.current) return;
      const session = res.data.data ?? res.data;
      if (!session?.id) throw new Error('Invalid session');
      const target = {
        version: v,
        worshipId,
        sessionId: String(session.id),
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
  };
  const save = async (id: string, change: Change) => {
    const target = scope.current;
    const previous = current.current.find(a => a.id === id);
    if (!churchId || !target || !previous || pending.current.has(id))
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
      setReceipts(prev => ({...prev, [id]: {saved: true}}));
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
  const targetGroups =
    worships.find(w => w.id === worshipId)?.worshipTargetGroupIds ?? [];
  const allowedGroups = targetGroups.length
    ? groups.filter(
        g =>
          targetGroups.includes(g.value) ||
          g.ancestorIds.some(id => targetGroups.includes(id)),
      )
    : groups;
  const groupOptions = [
    {value: 'all', label: t('domain.allGroups')},
    {value: 'null', label: t('domain.noGroup')},
    ...allowedGroups,
  ];
  const grouped = new Map<string, {title: string; data: WorshipAttendance[]}>();
  for (const a of records) {
    const g = a.worshipEnrollment.member.group;
    const id = g?.id ? String(g.id) : 'null';
    const existing = grouped.get(id);
    if (existing) existing.data.push(a);
    else
      grouped.set(id, {
        title:
          groupOptions.find(o => o.value === id)?.label ||
          g?.name ||
          t('domain.noGroup'),
        data: [a],
      });
  }
  const summary = `${t('domain.loaded', {count: records.length})} · ${t(
    'domain.present',
  )} ${records.filter(a => a.attendanceStatus === 'present').length} · ${t(
    'domain.absent',
  )} ${records.filter(a => a.attendanceStatus === 'absent').length}`;
  const row = ({item}: {item: WorshipAttendance}) => {
    const m = item.worshipEnrollment.member,
      receipt = receipts[item.id];
    return (
      <View style={styles.row}>
        <View style={domainStyles.row}>
          <Pressable
            accessibilityRole="button"
            style={domainStyles.cell}
            onPress={() => {
              setNoteId(item.id);
              setNote(item.note || '');
            }}>
            <MainText fontSize={17} fontWeight={600}>
              {m.name}
            </MainText>
            <MainText color={colors.muted} fontSize={typography.label}>
              {m.group?.name || t('domain.noGroup')}
              {item.note ? ` · ${t('domain.note')}` : ''}
            </MainText>
          </Pressable>
          {(['present', 'absent'] as const).map(status => {
            const active = item.attendanceStatus === status;
            const color = status === 'present' ? GREEN.DARK : RED.DARK;
            return (
              <Pressable
                key={status}
                accessibilityRole="button"
                accessibilityState={{
                  selected: active,
                  disabled: !!receipt?.pending,
                }}
                disabled={receipt?.pending}
                onPress={() => save(item.id, {attendanceStatus: status})}
                style={[
                  styles.choice,
                  active && {
                    borderColor: color,
                    backgroundColor:
                      status === 'present' ? GREEN.EXTRA_LIGHT : RED.LIGHT,
                  },
                ]}>
                <MainText
                  color={active ? color : colors.muted}
                  fontWeight={600}>
                  {active ? '✓ ' : ''}
                  {t(`domain.${status}`)}
                </MainText>
              </Pressable>
            );
          })}
        </View>
        {receipt?.pending ? (
          <MainText color={colors.muted}>{t('common.loading')}</MainText>
        ) : receipt?.saved ? (
          <MainText color={colors.muted}>{t('domain.saved')}</MainText>
        ) : receipt?.error ? (
          <View style={domainStyles.row}>
            <MainText color={RED.DARK}>{t('domain.saveFailed')}</MainText>
            <Button
              variant="secondary"
              width="auto"
              text={t('common.retry')}
              onPress={() => receipt.change && save(item.id, receipt.change)}
            />
          </View>
        ) : null}
      </View>
    );
  };
  return (
    <ScreenLayout
      header={
        <PageHeader
          title={t('domain.worshipRoster')}
          onBack={() => navigation.goBack()}
        />
      }>
      <SectionList
        style={styles.list}
        sections={Array.from(grouped.values())}
        keyExtractor={a => String(a.id)}
        renderItem={row}
        renderSectionHeader={({section}) => (
          <View style={styles.groupHeading}>
            <MainText fontWeight={600}>{section.title}</MainText>
          </View>
        )}
        stickySectionHeadersEnabled={false}
        keyboardShouldPersistTaps="handled"
        onEndReached={() => {
          if (scope.current && more.current) load(scope.current);
        }}
        onEndReachedThreshold={0.3}
        ListHeaderComponent={
          <View style={domainStyles.section}>
            <MainText style={domainStyles.hint}>
              {t('domain.rosterIntro')}
            </MainText>
            <SelectField
              label={t('domain.worship')}
              value={worshipId}
              options={worships.map(w => ({value: w.id, label: w.title}))}
              onChange={id => {
                reset();
                setWorshipId(id);
                const selected = worships.find(w => w.id === id);
                if (selected)
                  setDate(getLatestWorshipDate(selected.worshipDay));
              }}
            />
            {worshipError && (
              <MainText color={colors.muted}>{t('common.error')}</MainText>
            )}
            <View style={domainStyles.row}>
              <View style={domainStyles.cell}>
                <Field label={t('domain.date')}>
                  <DateField
                    mode="date"
                    value={date}
                    onChange={value => {
                      reset();
                      setDate(value);
                    }}
                  />
                </Field>
              </View>
              <View style={domainStyles.cell}>
                <SelectField
                  label={t('domain.group')}
                  value={groupId}
                  options={groupOptions}
                  onChange={value => {
                    reset();
                    setGroupId(value);
                  }}
                />
              </View>
            </View>
            <MainText
              color={valid ? colors.muted : RED.DARK}
              fontSize={typography.label}>
              {t('domain.weekdayHint', {day: dayLabel})}
            </MainText>
            {groupError && (
              <Button
                variant="secondary"
                text={t('common.retry')}
                onPress={retryGroups}
              />
            )}
            {!started && (
              <Button
                text={t('domain.startRoster')}
                disabled={!valid || groupId === undefined || loading}
                onPress={start}
              />
            )}
            {started && (
              <View style={styles.summary}>
                <SectionTitle>
                  {groupOptions.find(o => o.value === groupId)?.label ||
                    t('domain.group')}
                </SectionTitle>
                <MainText color={colors.muted}>
                  {t('domain.groupOrder')} · {summary}
                </MainText>
              </View>
            )}
          </View>
        }
        ListFooterComponent={
          started ? (
            <View style={domainStyles.section}>
              {loading ? (
                <ScreenState kind="loading" />
              ) : error ? (
                <ScreenState
                  kind="error"
                  onRetry={() =>
                    scope.current ? load(scope.current) : start()
                  }
                />
              ) : !records.length ? (
                <ScreenState kind="empty" />
              ) : hasMore ? (
                <Button
                  variant="secondary"
                  text={t('domain.loadMore')}
                  onPress={() => scope.current && load(scope.current)}
                />
              ) : (
                <MainText color={colors.muted}>
                  {t('domain.allLoaded')}
                </MainText>
              )}
              <MainText style={domainStyles.hint}>
                {t('domain.saveHint')}
              </MainText>
            </View>
          ) : null
        }
      />
      <BottomSheet
        title={t('domain.note')}
        visible={!!noteId}
        onClose={() => setNoteId(undefined)}>
        <BorderInput
          accessibilityLabel={t('domain.note')}
          multiline
          value={note}
          onChangeText={setNote}
        />
        <Button
          text={t('domain.save')}
          loading={!!noteId && !!receipts[noteId]?.pending}
          onPress={async () => {
            if (noteId && (await save(noteId, {note}))) setNoteId(undefined);
          }}
        />
      </BottomSheet>
    </ScreenLayout>
  );
}
const styles = StyleSheet.create({
  list: {flex: 1},
  row: {
    borderBottomWidth: 1,
    borderColor: colors.border,
    paddingVertical: spacing.lg,
    gap: spacing.sm,
  },
  groupHeading: {
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderColor: colors.border,
  },
  summary: {
    gap: spacing.sm,
    paddingVertical: spacing.lg,
    borderTopWidth: 1,
    borderColor: colors.border,
  },
  choice: {
    minHeight: control.height,
    minWidth: 60,
    paddingHorizontal: spacing.sm,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: radius.control,
    borderColor: colors.border,
  },
});

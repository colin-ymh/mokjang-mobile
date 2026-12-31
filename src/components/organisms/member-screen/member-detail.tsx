import {useAppToast} from '../../atoms/common/popup/app-toast';
import {getMemberDisplayName} from '../../../utils/member-display-name';
import MemberEdit from './member-edit';
import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {Alert, View} from 'react-native';
import {AdaptiveDetail} from '../../atoms/common/layout/adaptive-layout';
import {useTranslation} from 'react-i18next';
import {MemberApi} from '../../../api/member/member.api';
import {Member} from '../../../models/member/member';
import {Worship} from '../../../models/worship/worship';
import {Visitation} from '../../../models/visitation/visitation';
import {
  getMemberFamily,
  getMemberWorshipAvailable,
  getMemberHistory,
  getMemberAttendance,
  getMemberVisits,
  addMemberFamily,
  editMemberFamily,
  deleteMemberFamily,
  FamilyRecord,
  HistoryKind,
  HistoryRecord,
  AttendanceRecord,
  RelatedRecord,
} from '../../../api/member/member-related.api';
import {getDateFromString, getDateStringFromDate} from '../../../utils/date';
import {showErrorAlert} from '../../../utils/error-handler';
import ScreenLayout from '../../atoms/common/layout/screen-layout';
import {v2SectionStyles} from '../../atoms/common/layout/v2-section';
import V2IconButton, {
  v2ActionStyles,
} from '../../atoms/common/button/v2-icon-button';
import {
  Avatar,
  InfoRow,
  RecordRow,
  SectionTitle,
  domainStyles,
} from '../../atoms/common/layout/domain-elements';
import {MainText} from '../../atoms/common/text/main-text';
import Button from '../../atoms/common/button/button';
import SectionTabs from '../../atoms/common/tabs/section-tabs';
import SelectField from '../../atoms/common/input/select-field';
import {
  Skeleton,
  SkeletonBlock,
  SkeletonRows,
} from '../../atoms/common/state/skeleton';
import ScreenState from '../../atoms/common/state/screen-state';
import MemberProfileCard, {
  MemberProfileSkeleton,
} from '../../molecules/member/member-profile-card';
import MemberPicker from '../visitation-screen/member-picker';
import {colors, control} from '../../../constants/style/tokens';
type Tab = 'info' | 'family' | 'attendance' | 'visitation' | 'history';
const date = (value?: string) =>
  getDateStringFromDate(getDateFromString(value || ''));
export default function MemberDetail({
  visible,
  inline = false,
  churchId,
  memberId,
  onClose,
  onDeleted,
  onUpdated,
  onPreview,
}: {
  visible: boolean;
  inline?: boolean;
  churchId?: number;
  memberId?: string;
  onClose: () => void;
  onDeleted: () => void;
  onUpdated: () => void;
  onPreview?: (member: Member) => void;
}) {
  const {t} = useTranslation();
  const showToast = useAppToast();
  const [editing, setEditing] = useState(false);
  const [editorInline, setEditorInline] = useState(false);
  const api = useMemo(() => new MemberApi(), []);
  const [member, setMember] = useState<Member | null>(null),
    [currentId, setCurrentId] = useState(memberId),
    [tab, setTab] = useState<Tab>('info'),
    [profileLoading, setProfileLoading] = useState(
      Boolean(visible && churchId && memberId),
    ),
    [profileError, setProfileError] = useState(false),
    [profileAttempt, setProfileAttempt] = useState(0);
  const [records, setRecords] = useState<RelatedRecord[]>([]),
    [loading, setLoading] = useState(false),
    [error, setError] = useState(false),
    [hasMore, setHasMore] = useState(false),
    [attempt, setAttempt] = useState(0),
    [kind, setKind] = useState<HistoryKind>('groups'),
    [worships, setWorships] = useState<Worship[]>([]),
    [worshipsLoading, setWorshipsLoading] = useState(false),
    [worshipId, setWorshipId] = useState<string>(),
    [familyPicker, setFamilyPicker] = useState(false),
    [saving, setSaving] = useState(false);
  const cursor = useRef<string | undefined>(undefined),
    page = useRef(1),
    version = useRef(0),
    busy = useRef(false);
  useEffect(() => {
    if (visible) {
      setCurrentId(memberId);
      setTab('info');
    } else {
      setMember(null);
      setCurrentId(undefined);
      setEditing(false);
    }
  }, [visible, memberId]);
  useEffect(() => {
    let active = true;
    if (!visible || !churchId || !currentId) return;
    setMember(previous => (previous?.id === currentId ? previous : null));
    setProfileLoading(true);
    setProfileError(false);
    api
      .getMember({churchId, memberId: currentId})
      .then(r => {
        if (active) setMember(r.data.data ?? r.data);
      })
      .catch(() => {
        if (active) setProfileError(true);
      })
      .finally(() => {
        if (active) setProfileLoading(false);
      });
    return () => {
      active = false;
    };
  }, [visible, churchId, currentId, api, profileAttempt]);
  useEffect(() => {
    let active = true;
    if (!visible || !churchId || !currentId || tab !== 'attendance') return;
    setWorshipsLoading(true);
    getMemberWorshipAvailable(churchId, currentId)
      .then(r => {
        if (active) {
          const list: Worship[] = r.data.data ?? [];
          setWorships(list);
          setWorshipId(current =>
            list.some(w => w.id === current) ? current : list[0]?.id,
          );
        }
      })
      .catch(() => {
        if (active) setError(true);
      })
      .finally(() => {
        if (active) setWorshipsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [visible, churchId, currentId, tab]);
  const attendanceLoading = tab === 'attendance' && worshipsLoading;
  const load = async (reset: boolean, targetVersion = version.current) => {
    if (
      !churchId ||
      !currentId ||
      tab === 'info' ||
      (tab === 'attendance' && !worshipId) ||
      busy.current
    )
      return;
    busy.current = true;
    setLoading(true);
    setError(false);
    try {
      const response =
        tab === 'family'
          ? await getMemberFamily(churchId, currentId, cursor.current)
          : tab === 'attendance'
          ? await getMemberAttendance(
              churchId,
              currentId,
              worshipId!,
              cursor.current,
            )
          : tab === 'history'
          ? await getMemberHistory(churchId, currentId, kind, page.current)
          : await getMemberVisits(churchId, currentId, page.current);
      if (targetVersion !== version.current) return;
      const data: RelatedRecord[] = response.data.data ?? [];
      if (!Array.isArray(data)) throw new Error('Invalid records');
      setRecords(prev => (reset ? data : [...prev, ...data]));
      if (tab === 'family' || tab === 'attendance') {
        const next = response.data.nextCursor ?? undefined;
        setHasMore(
          Boolean(response.data.hasMore && next && next !== cursor.current),
        );
        cursor.current = next;
      } else {
        setHasMore(data.length === 30);
        page.current++;
      }
    } catch {
      if (targetVersion === version.current) setError(true);
    } finally {
      if (targetVersion === version.current) {
        setLoading(false);
        busy.current = false;
      }
    }
  };
  const invalidate = useCallback(() => {
    version.current++;
    busy.current = false;
  }, []);
  useEffect(() => {
    version.current++;
    busy.current = false;
    cursor.current = undefined;
    page.current = 1;
    setRecords([]);
    setHasMore(false);
    setError(false);
    setLoading(false);
    if (visible) load(true, version.current);
    return invalidate; // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, churchId, currentId, tab, kind, worshipId, attempt, invalidate]);
  const confirmDelete = () => {
    if (!churchId || !currentId || !member) return;
    Alert.alert(t('domain.delete'), member.name, [
      {text: t('domain.cancel'), style: 'cancel'},
      {
        text: t('domain.delete'),
        style: 'destructive',
        onPress: async () => {
          try {
            await api.deleteMember({churchId, memberId: currentId});
            showToast(t('toast.deleted'));
            onDeleted();
            onClose();
          } catch (e) {
            showErrorAlert(e);
          }
        },
      },
    ]);
  };
  const changeFamily = async (action: () => Promise<unknown>) => {
    if (saving) return;
    setSaving(true);
    try {
      await action();
      setAttempt(a => a + 1);
    } catch (e) {
      showErrorAlert(e);
    } finally {
      setSaving(false);
    }
  };
  const tabs: Tab[] = ['info', 'family', 'attendance', 'visitation', 'history'];
  const relations = [
    'family',
    'spouse',
    'father',
    'mother',
    'son',
    'daughter',
    'brother',
    'sister',
    'sibling',
    'grandfather',
    'grandmother',
    'sonInLaw',
    'daughterInLaw',
  ];
  return (
    <AdaptiveDetail
      visible={visible}
      inline={editing ? editorInline : inline}
      onClose={onClose}>
      <ScreenLayout
        grouped
        scroll
        edges={['top', 'left', 'right', 'bottom']}
        floatingHeader={
          <View pointerEvents="box-none" style={v2ActionStyles.bar}>
            <V2IconButton
              icon="back"
              label={t('common.back')}
              onPress={onClose}
            />
            {member && (
              <View pointerEvents="box-none" style={v2ActionStyles.group}>
                <V2IconButton
                  icon="edit"
                  label={t('domain.edit')}
                  disabled={saving}
                  onPress={() => {
                    setEditorInline(inline);
                    setEditing(true);
                  }}
                />
                <V2IconButton
                  icon="trash"
                  label={t('domain.delete')}
                  destructive
                  disabled={saving}
                  onPress={confirmDelete}
                />
              </View>
            )}
          </View>
        }>
        {profileLoading && !member ? (
          <Skeleton>
            <MemberProfileSkeleton />
            <SkeletonBlock height={control.touch} />
            <View style={[v2SectionStyles.panel, v2SectionStyles.inset]}>
              <SkeletonBlock width="28%" />
              <SkeletonBlock width="62%" height={18} />
              <SkeletonBlock width="46%" />
            </View>
          </Skeleton>
        ) : profileError && !member ? (
          <ScreenState
            kind="error"
            onRetry={() => setProfileAttempt(v => v + 1)}
          />
        ) : member ? (
          <>
            <MemberProfileCard member={member} />
            <SectionTabs
              value={tab}
              options={tabs.map(value => ({
                value,
                label: t(`domain.${value}`),
              }))}
              onChange={setTab}
            />
            {tab === 'info' ? (
              <>
                <SectionTitle>{t('domain.basic')}</SectionTitle>
                <View style={[v2SectionStyles.panel, v2SectionStyles.inset]}>
                  <InfoRow
                    label={t('domain.birth')}
                    value={date(member.birth)}
                  />
                  <InfoRow
                    label={t('domain.gender')}
                    value={
                      member.gender ? t(`domain.${member.gender}`) : undefined
                    }
                  />
                  <InfoRow label={t('domain.address')} value={member.address} />
                </View>
                <View style={[v2SectionStyles.panel, v2SectionStyles.inset]}>
                  <SectionTitle>{t('domain.church')}</SectionTitle>
                  <InfoRow
                    label={t('domain.group')}
                    value={member.group?.name}
                  />
                  <InfoRow
                    label={t('domain.officer')}
                    value={member.officer?.name}
                  />
                  <InfoRow
                    label={t('domain.registeredAt')}
                    value={date(member.registeredAt)}
                  />
                </View>
                <View style={[v2SectionStyles.panel, v2SectionStyles.inset]}>
                  <SectionTitle>{t('domain.personal')}</SectionTitle>
                  <InfoRow
                    label={t('domain.occupation')}
                    value={member.occupation}
                  />
                  <InfoRow label={t('domain.school')} value={member.school} />
                  <InfoRow
                    label={t('domain.detailAddress')}
                    value={member.detailAddress}
                  />
                </View>
              </>
            ) : (
              <>
                {tab === 'family' && (
                  <View style={domainStyles.toolbar}>
                    <SectionTitle>{t('domain.family')}</SectionTitle>
                    <Button
                      variant="secondary"
                      width="auto"
                      text={`+ ${t('domain.family')}`}
                      disabled={saving}
                      onPress={() => setFamilyPicker(true)}
                    />
                  </View>
                )}
                {tab === 'history' && (
                  <SelectField
                    label={t('domain.history')}
                    value={kind}
                    options={[
                      {value: 'groups', label: t('domain.group')},
                      {value: 'officers', label: t('domain.officer')},
                      {value: 'ministry-groups', label: t('domain.ministry')},
                      {
                        value: 'educations',
                        label: t('navigation.EducationScreen'),
                      },
                    ]}
                    onChange={setKind}
                  />
                )}
                {tab === 'attendance' && (
                  <SelectField
                    label={t('domain.worship')}
                    loading={attendanceLoading}
                    value={worshipId}
                    options={worships.map(w => ({value: w.id, label: w.title}))}
                    onChange={setWorshipId}
                  />
                )}
                {records.map((record, index) => {
                  if (tab === 'family') {
                    const f = record as FamilyRecord;
                    return (
                      <View key={f.familyMemberId} style={domainStyles.section}>
                        <RecordRow
                          leading={
                            <Avatar uri={f.familyMember.profileImageUrl} />
                          }
                          onPress={() => {
                            setCurrentId(f.familyMemberId);
                            setTab('info');
                          }}>
                          <MainText fontSize={17} fontWeight={600}>
                            {getMemberDisplayName(f.familyMember)}
                          </MainText>
                          <MainText color={colors.muted}>
                            {f.familyMember.group?.name || t('domain.noGroup')}
                          </MainText>
                        </RecordRow>
                        <View style={domainStyles.row}>
                          <View style={domainStyles.cell}>
                            <SelectField
                              label={t('domain.familyRelation')}
                              value={f.relation}
                              disabled={saving}
                              options={Array.from(
                                new Set([...relations, f.relation]),
                              ).map(value => ({
                                value,
                                label: t(`domain.relations.${value}`, {
                                  defaultValue: value,
                                }),
                              }))}
                              onChange={relation =>
                                churchId &&
                                currentId &&
                                changeFamily(() =>
                                  editMemberFamily(
                                    churchId,
                                    currentId,
                                    f.familyMemberId,
                                    relation,
                                  ),
                                )
                              }
                            />
                          </View>
                          <Button
                            text={t('domain.delete')}
                            variant="secondary"
                            width="auto"
                            disabled={saving}
                            onPress={() =>
                              Alert.alert(
                                t('domain.delete'),
                                f.familyMember.name,
                                [
                                  {text: t('domain.cancel'), style: 'cancel'},
                                  {
                                    text: t('domain.delete'),
                                    style: 'destructive',
                                    onPress: () =>
                                      churchId &&
                                      currentId &&
                                      changeFamily(() =>
                                        deleteMemberFamily(
                                          churchId,
                                          currentId,
                                          f.familyMemberId,
                                        ),
                                      ),
                                  },
                                ],
                              )
                            }
                          />
                        </View>
                      </View>
                    );
                  }
                  if (tab === 'history') {
                    const h = record as HistoryRecord;
                    return (
                      <View key={h.id || index} style={domainStyles.divider}>
                        <MainText fontSize={17} fontWeight={600}>
                          {h.groupSnapShot ||
                            h.officerSnapShot ||
                            h.ministryGroupSnapShot ||
                            h.ministrySnapShot ||
                            h.educationTerm?.title ||
                            h.educationTerm?.name ||
                            '—'}
                        </MainText>
                        <MainText color={colors.muted}>
                          {h.startDate
                            ? `${date(h.startDate)} - ${
                                date(h.endDate) || t('domain.current')
                              }`
                            : h.status}
                        </MainText>
                      </View>
                    );
                  }
                  if (tab === 'attendance') {
                    const a = record as AttendanceRecord;
                    return (
                      <View
                        key={a.id || index}
                        style={[domainStyles.divider, domainStyles.toolbar]}>
                        <View style={domainStyles.cell}>
                          <MainText fontWeight={600}>
                            {date(
                              a.sessionDate || a.worshipSession?.sessionDate,
                            )}
                          </MainText>
                          {a.note && (
                            <MainText color={colors.muted}>{a.note}</MainText>
                          )}
                        </View>
                        <MainText>
                          {t(`domain.${a.attendanceStatus}`, {
                            defaultValue: a.attendanceStatus,
                          })}
                        </MainText>
                      </View>
                    );
                  }
                  const v = record as Visitation;
                  return (
                    <View key={v.id || index} style={domainStyles.divider}>
                      <MainText fontWeight={600}>{v.title}</MainText>
                      <MainText color={colors.muted}>
                        {date(v.startDate)}
                      </MainText>
                    </View>
                  );
                })}
                {loading || attendanceLoading ? (
                  <SkeletonRows kind="record" count={records.length ? 2 : 3} />
                ) : error ? (
                  <ScreenState
                    kind="error"
                    onRetry={() => setAttempt(a => a + 1)}
                  />
                ) : !records.length ? (
                  <ScreenState
                    kind="empty"
                    message={t(
                      tab === 'family'
                        ? 'domain.noFamily'
                        : tab === 'history'
                        ? 'domain.noHistory'
                        : 'domain.noRecords',
                    )}
                  />
                ) : null}
                {hasMore && !loading && (
                  <Button
                    text={t('domain.loadMore')}
                    variant="secondary"
                    onPress={() => load(false)}
                  />
                )}
              </>
            )}
          </>
        ) : null}
        <MemberPicker
          visible={familyPicker}
          churchId={churchId}
          mode="single"
          title={t('domain.family')}
          onClose={() => setFamilyPicker(false)}
          onConfirm={selected => {
            setFamilyPicker(false);
            const picked = selected[0];
            if (
              churchId &&
              currentId &&
              picked &&
              String(picked.id) !== String(currentId)
            )
              changeFamily(() =>
                addMemberFamily(churchId, currentId, picked.id, 'family'),
              );
          }}
        />
      </ScreenLayout>
      <MemberEdit
        visible={visible && editing}
        churchId={churchId}
        member={member}
        onClose={() => setEditing(false)}
        onPreview={next => {
          setMember(current => (current?.id === next.id ? next : current));
          onPreview?.(next);
        }}
        onUpdated={() => {
          setProfileAttempt(value => value + 1);
          onUpdated();
        }}
      />
    </AdaptiveDetail>
  );
}

import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {FlatList, StyleSheet, View} from 'react-native';
import SafeAreaModal from '../../atoms/common/layout/safe-area-modal';
import {useSelector} from 'react-redux';
import {useTranslation} from 'react-i18next';
import {RootState} from '../../../redux/store';
import {MemberApi} from '../../../api/member/member.api';
import {Member} from '../../../models/member/member';
import {getChurchOfficerOptions} from '../../../api/member/group.api';
import DateField from '../../atoms/common/date-field/date-field';
import {getDateFromString, getDateStringFromDate} from '../../../utils/date';
import useChurchGroups from '../../../hooks/use-church-groups';
import MemberCard from '../../molecules/member/member-card';
import MemberDetail from './member-detail';
import MemberAdd from './member-add';
import MemberEdit from './member-edit';
import {MainText} from '../../atoms/common/text/main-text';
import Button from '../../atoms/common/button/button';
import BorderInput from '../../atoms/common/input/border-input';
import SelectField from '../../atoms/common/input/select-field';
import ScreenLayout, {
  PageHeader,
} from '../../atoms/common/layout/screen-layout';
import {Field, domainStyles} from '../../atoms/common/layout/domain-elements';
import ScreenState from '../../atoms/common/state/screen-state';
import {colors, spacing} from '../../../constants/style/tokens';
type ExtraFilters = {
  officerIds?: string;
  marriageStatuses?: string;
  baptismStatuses?: string;
  birthFrom?: string;
  birthTo?: string;
  registeredFrom?: string;
  registeredTo?: string;
};
const MemberList = () => {
  const {t} = useTranslation();
  const api = useMemo(() => new MemberApi(), []);
  const churchId = useSelector(
    (s: RootState) => s.user.user.churchUser?.[0]?.churchId,
  );
  const {
    groups,
    error: groupError,
    retry: retryGroups,
  } = useChurchGroups(churchId);
  const [members, setMembers] = useState<Member[]>([]),
    [search, setSearch] = useState(''),
    [query, setQuery] = useState(''),
    [group, setGroup] = useState('all'),
    [sort, setSort] = useState<'ASC' | 'DESC'>('ASC');
  const [loading, setLoading] = useState(false),
    [error, setError] = useState(false),
    [hasMore, setHasMore] = useState(false),
    [detail, setDetail] = useState<string>(),
    [add, setAdd] = useState(false),
    [edit, setEdit] = useState<Member | null>(null);
  const [filters, setFilters] = useState<ExtraFilters>({}),
    [draft, setDraft] = useState<ExtraFilters>({}),
    [filterOpen, setFilterOpen] = useState(false),
    [officers, setOfficers] = useState<{value: string; label: string}[]>([]),
    [officerError, setOfficerError] = useState(false);
  useEffect(() => {
    let active = true;
    if (churchId && filterOpen) {
      setOfficerError(false);
      getChurchOfficerOptions(churchId)
        .then(value => {
          if (active) setOfficers(value);
        })
        .catch(() => {
          if (active) setOfficerError(true);
        });
    }
    return () => {
      active = false;
    };
  }, [churchId, filterOpen]);
  const generation = useRef(0),
    cursor = useRef<string | undefined>(undefined),
    busy = useRef(false),
    more = useRef(false);
  useEffect(() => {
    const timer = setTimeout(() => setQuery(search.trim()), 400);
    return () => clearTimeout(timer);
  }, [search]);
  const load = useCallback(
    async (reset = false) => {
      if (!churchId || (!reset && (busy.current || !more.current))) return;
      if (reset) {
        generation.current++;
        cursor.current = undefined;
        more.current = false;
        setMembers([]);
        setHasMore(false);
      }
      const version = generation.current;
      busy.current = true;
      setLoading(true);
      setError(false);
      try {
        const requested = cursor.current;
        const response = await api.getMembers({
          churchId,
          cursor: requested,
          search: query,
          groupId: group === 'all' ? undefined : group,
          sortDirection: sort,
          ...filters,
        });
        if (version !== generation.current) return;
        const rows: Member[] = response.data.data;
        if (!Array.isArray(rows)) throw new Error('Invalid members response');
        const next = response.data.nextCursor ?? undefined;
        if (response.data.hasMore && (!next || next === requested))
          throw new Error('Invalid cursor');
        setMembers(previous => {
          const known = new Set(previous.map(m => m.id));
          return reset
            ? rows
            : [...previous, ...rows.filter(m => !known.has(m.id))];
        });
        cursor.current = next;
        more.current = Boolean(response.data.hasMore);
        setHasMore(more.current);
      } catch {
        if (version === generation.current) setError(true);
      } finally {
        if (version === generation.current) {
          busy.current = false;
          setLoading(false);
        }
      }
    },
    [api, churchId, query, group, sort, filters],
  );
  const invalidate = useCallback(() => {
    generation.current++;
    busy.current = false;
  }, []);
  useEffect(() => {
    load(true);
    return invalidate;
  }, [load, invalidate]);
  const options = [
    {value: 'all', label: t('domain.allGroups')},
    {value: 'null', label: t('domain.noGroup')},
    ...groups,
  ];
  return (
    <ScreenLayout
      header={
        <PageHeader
          title={t('domain.members')}
          action={
            <Button
              text={`+ ${t('domain.addMember')}`}
              width="auto"
              onPress={() => setAdd(true)}
            />
          }
        />
      }>
      <MainText style={domainStyles.hint}>{t('domain.searchIntro')}</MainText>
      <Field label={t('domain.searchLabel')}>
        <BorderInput
          accessibilityLabel={t('domain.searchLabel')}
          placeholder={t('domain.searchPlaceholder')}
          value={search}
          onChangeText={setSearch}
          returnKeyType="search"
          onSubmitEditing={() => setQuery(search.trim())}
        />
      </Field>
      <View style={styles.filterRow}>
        <View style={domainStyles.cell}>
          <SelectField
            label={t('domain.group')}
            value={group}
            options={options}
            onChange={setGroup}
          />
        </View>
        <Button
          text={t('domain.filters')}
          variant="secondary"
          width="auto"
          onPress={() => {
            setDraft(filters);
            setFilterOpen(true);
          }}
        />
      </View>
      {groupError && (
        <Button
          text={t('common.retry')}
          variant="secondary"
          onPress={retryGroups}
        />
      )}
      <View style={domainStyles.toolbar}>
        <MainText color={colors.muted}>
          {t('domain.loaded', {count: members.length})}
        </MainText>
        <Button
          text={`${t('domain.nameOrder')} ${sort === 'ASC' ? '↑' : '↓'}`}
          variant="secondary"
          width="auto"
          onPress={() => setSort(v => (v === 'ASC' ? 'DESC' : 'ASC'))}
        />
      </View>
      <FlatList
        style={styles.list}
        data={members}
        keyExtractor={m => String(m.id)}
        renderItem={({item}) => (
          <MemberCard member={item} onPress={setDetail} />
        )}
        keyboardShouldPersistTaps="handled"
        onEndReached={() => load()}
        onEndReachedThreshold={0.4}
        refreshing={loading && !members.length}
        onRefresh={() => load(true)}
        ListEmptyComponent={
          <ScreenState
            kind={error ? 'error' : loading ? 'loading' : 'empty'}
            onRetry={() => load(true)}
          />
        }
        ListFooterComponent={
          members.length ? (
            error ? (
              <ScreenState kind="error" onRetry={() => load(false)} />
            ) : loading ? (
              <ScreenState kind="loading" />
            ) : hasMore ? (
              <Button
                variant="secondary"
                text={t('domain.loadMore')}
                onPress={() => load()}
              />
            ) : (
              <View style={styles.listEnd} />
            )
          ) : null
        }
      />
      <SafeAreaModal
        visible={filterOpen}
        animationType="slide"
        onRequestClose={() => setFilterOpen(false)}>
        <ScreenLayout
          scroll
          edges={['top', 'left', 'right', 'bottom']}
          header={
            <PageHeader
              title={t('domain.filters')}
              onBack={() => setFilterOpen(false)}
            />
          }
          footer={
            <View style={domainStyles.row}>
              <View style={domainStyles.cell}>
                <Button
                  variant="secondary"
                  text={t('domain.all')}
                  onPress={() => setDraft({})}
                />
              </View>
              <View style={domainStyles.cell}>
                <Button
                  text={t('domain.apply')}
                  disabled={Boolean(
                    (draft.birthFrom &&
                      draft.birthTo &&
                      draft.birthFrom > draft.birthTo) ||
                      (draft.registeredFrom &&
                        draft.registeredTo &&
                        draft.registeredFrom > draft.registeredTo),
                  )}
                  onPress={() => {
                    setFilters(draft);
                    setFilterOpen(false);
                  }}
                />
              </View>
            </View>
          }>
          <SelectField
            label={t('domain.officer')}
            value={draft.officerIds || 'all'}
            options={[{value: 'all', label: t('domain.all')}, ...officers]}
            onChange={value =>
              setDraft(prev => ({
                ...prev,
                officerIds: value === 'all' ? undefined : value,
              }))
            }
          />
          {officerError && (
            <MainText color={colors.muted}>{t('common.error')}</MainText>
          )}
          <SelectField
            label={t('domain.marriage')}
            value={draft.marriageStatuses || 'all'}
            options={['all', 'married', 'single', 'marriageNone'].map(
              value => ({
                value,
                label:
                  value === 'all'
                    ? t('domain.all')
                    : t(`domain.marriageValues.${value}`),
              }),
            )}
            onChange={value =>
              setDraft(prev => ({
                ...prev,
                marriageStatuses: value === 'all' ? undefined : value,
              }))
            }
          />
          <SelectField
            label={t('domain.baptism')}
            value={draft.baptismStatuses || 'all'}
            options={[
              'all',
              'none',
              'baptized',
              'immersionBaptism',
              'infantBaptism',
              'catechumenate',
              'confirmation',
            ].map(value => ({
              value,
              label:
                value === 'all'
                  ? t('domain.all')
                  : t(`domain.baptismValues.${value}`),
            }))}
            onChange={value =>
              setDraft(prev => ({
                ...prev,
                baptismStatuses: value === 'all' ? undefined : value,
              }))
            }
          />
          {(
            ['birthFrom', 'birthTo', 'registeredFrom', 'registeredTo'] as const
          ).map(key => (
            <Field
              key={key}
              label={`${t(
                key.startsWith('birth')
                  ? 'domain.birth'
                  : 'domain.registeredAt',
              )} · ${t(key.endsWith('From') ? 'domain.from' : 'domain.to')}`}>
              <View style={domainStyles.row}>
                <View style={domainStyles.cell}>
                  {draft[key] ? (
                    <DateField
                      mode="date"
                      value={getDateFromString(draft[key] || '') ?? new Date()}
                      onChange={v =>
                        setDraft(prev => ({
                          ...prev,
                          [key]: getDateStringFromDate(v),
                        }))
                      }
                    />
                  ) : (
                    <Button
                      variant="secondary"
                      text={t('common.select')}
                      onPress={() =>
                        setDraft(prev => ({
                          ...prev,
                          [key]: getDateStringFromDate(new Date()),
                        }))
                      }
                    />
                  )}
                </View>
                {draft[key] && (
                  <Button
                    width="auto"
                    variant="secondary"
                    text={t('domain.clearDate')}
                    onPress={() =>
                      setDraft(prev => ({...prev, [key]: undefined}))
                    }
                  />
                )}
              </View>
            </Field>
          ))}
        </ScreenLayout>
      </SafeAreaModal>
      <MemberDetail
        visible={!!detail}
        churchId={churchId}
        memberId={detail}
        onClose={() => setDetail(undefined)}
        onDeleted={() => load(true)}
        onEdit={m => {
          setDetail(undefined);
          setEdit(m);
        }}
      />
      <MemberAdd
        visible={add}
        churchId={churchId}
        onClose={() => setAdd(false)}
        onCreated={() => load(true)}
      />
      <MemberEdit
        visible={!!edit}
        churchId={churchId}
        member={edit}
        onClose={() => setEdit(null)}
        onUpdated={() => load(true)}
      />
    </ScreenLayout>
  );
};
export default MemberList;

const styles = StyleSheet.create({
  filterRow: {flexDirection: 'row', alignItems: 'flex-end', gap: spacing.md},
  list: {flex: 1},
  listEnd: {height: spacing.sm},
});

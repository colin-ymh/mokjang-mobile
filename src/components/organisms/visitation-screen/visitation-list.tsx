import {
  AdaptivePanes,
  useAdaptiveLayout,
} from '../../atoms/common/layout/adaptive-layout';
import StatusDot from '../../atoms/common/state/status-dot';
import {getTaskStatusColor} from '../../../constants/style/task-status-color';
import {getMemberDisplayName} from '../../../utils/member-display-name';
import useScrollToTopButton from '../../../hooks/use-scroll-to-top-button';
import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {FlatList, StyleSheet, View} from 'react-native';
import {useSelector} from 'react-redux';
import {useTranslation} from 'react-i18next';
import {RootState} from '../../../redux/store';
import {VisitationApi} from '../../../api/visitation/visitation.api';
import {Visitation} from '../../../models/visitation/visitation';
import {Member} from '../../../models/member/member';
import MemberCard from '../../molecules/member/member-card';
import VisitationCard from '../../molecules/visitation/visitation-card';
import VisitationDetail from './visitation-detail';
import VisitationAdd from './visitation-add';
import MemberPicker from './member-picker';
import ScreenLayout, {
  floatingHeaderInset,
} from '../../atoms/common/layout/screen-layout';
import {
  V2AppliedFilters,
  V2FilterSearch,
  V2ListSearch,
  filterDateRange,
  V2Order,
} from '../../atoms/common/layout/v2-list-controls';
import {v2SectionStyles} from '../../atoms/common/layout/v2-section';
import {colors, spacing} from '../../../constants/style/tokens';
import {
  Avatar,
  Field,
  domainStyles,
} from '../../atoms/common/layout/domain-elements';
import {MainText} from '../../atoms/common/text/main-text';
import Button from '../../atoms/common/button/button';
import SelectField from '../../atoms/common/input/select-field';
import BottomSheet from '../../atoms/common/popup/bottom-sheet';
import DateField from '../../atoms/common/date-field/date-field';
import {SkeletonRows} from '../../atoms/common/state/skeleton';
import ScreenState from '../../atoms/common/state/screen-state';
import {getDateStringFromDate} from '../../../utils/date';
type VisitFilters = {status: string; manager?: Member; from?: Date; to?: Date};
const defaultFilters: VisitFilters = {status: 'all'};

function CardSeparator() {
  return <View style={styles.cardGap} />;
}

export default function VisitationList() {
  const {t} = useTranslation();
  const {split, listWidth} = useAdaptiveLayout();
  const listRef = useRef<FlatList<Visitation>>(null);
  const scrollToTop = useScrollToTopButton(() =>
    listRef.current?.scrollToOffset({offset: 0, animated: true}),
  );

  const api = useMemo(() => new VisitationApi(), []);
  const churchId = useSelector(
    (s: RootState) => s.user.user.churchUser?.[0]?.churchId,
  );
  const [visits, setVisits] = useState<Visitation[]>([]),
    [search, setSearch] = useState(''),
    [query, setQuery] = useState(''),
    [sort, setSort] = useState<'ASC' | 'DESC'>('DESC');
  const [applied, setApplied] = useState(defaultFilters);
  const [draft, setDraft] = useState<VisitFilters>();
  const [focus, setFocus] = useState<string>();
  const [filterSheetShown, setFilterSheetShown] = useState(false);
  const openFilters = (label?: string) => {
    setFilterSheetShown(false);
    setFocus(label);
    setDraft(applied);
    setPickManager(false);
  };
  const [pickManager, setPickManager] = useState(false);
  const {status, manager, from, to} = applied;
  const [detail, setDetail] = useState<string>(),
    [add, setAdd] = useState(false),
    [loading, setLoading] = useState(Boolean(churchId)),
    [refreshing, setRefreshing] = useState(false),
    [error, setError] = useState(false),
    [hasMore, setHasMore] = useState(false);
  const version = useRef(0),
    page = useRef(1),
    busy = useRef(false),
    more = useRef(false);
  useEffect(() => {
    const timer = setTimeout(() => setQuery(search.trim()), 400);
    return () => clearTimeout(timer);
  }, [search]);
  const load = useCallback(
    async (reset = false, refresh = false, quiet = false) => {
      if (!churchId || (!reset && (busy.current || !more.current))) return;
      if (reset) {
        version.current++;
        page.current = 1;
        more.current = false;
        if (!refresh && !quiet) setVisits([]);
        setHasMore(false);
      }
      const v = version.current;
      busy.current = true;
      setError(false);
      setRefreshing(refresh);
      setLoading(true);
      try {
        const r = await api.getVisitations({
          churchId,
          page: page.current,
          take: 30,
          title: query,
          status: status === 'all' ? undefined : status,
          inChargeId: manager?.id,
          fromStartDate: from ? getDateStringFromDate(from) : undefined,
          toStartDate: to ? getDateStringFromDate(to) : undefined,
          orderDirection: sort,
        });
        if (v !== version.current) return;
        const data: Visitation[] = r.data.data ?? [];
        if (!Array.isArray(data)) throw new Error('Invalid visitation data');
        setVisits(prev => {
          const known = new Set(prev.map(m => m.id));
          return reset
            ? data
            : [...prev, ...data.filter(m => !known.has(m.id))];
        });
        page.current++;
        more.current = data.length === 30;
        setHasMore(more.current);
      } catch {
        if (v === version.current) setError(true);
      } finally {
        if (v === version.current) {
          setRefreshing(false);
          setLoading(false);
          busy.current = false;
        }
      }
    },
    [churchId, api, query, status, manager?.id, from, to, sort],
  );
  const invalidate = useCallback(() => {
    version.current++;
    busy.current = false;
  }, []);
  useEffect(() => {
    load(true);
    return invalidate;
  }, [load, invalidate]);
  const closeFilters = () => {
    setPickManager(false);
    setDraft(undefined);
  };
  const invalidRange = Boolean(
    draft?.from && draft.to && draft.from > draft.to,
  );
  return (
    <AdaptivePanes
      split={split && !!detail}
      listWidth={listWidth}
      detail={
        <VisitationDetail
          visible={!!detail}
          inline={split}
          churchId={churchId}
          visitationId={detail}
          onClose={() => setDetail(undefined)}
          onPreview={visit =>
            setVisits(items =>
              items.map(item => (item.id === visit.id ? visit : item)),
            )
          }
          onDeleted={() => load(true, false, true)}
          onUpdated={() => load(true, false, true)}
        />
      }>
      <ScreenLayout
        scrollToTop={scrollToTop}
        grouped
        floatingHeader={
          <V2ListSearch
            label={t('domain.searchVisitation')}
            placeholder={t('domain.searchVisitation')}
            value={search}
            onChange={setSearch}
            onSearch={() => setQuery(search.trim())}
            onFilter={() => openFilters()}
            onAdd={() => setAdd(true)}
            addLabel={t('domain.addVisitation')}
          />
        }>
        <FlatList
          showsVerticalScrollIndicator={false}
          showsHorizontalScrollIndicator={false}
          ref={listRef}
          onScroll={scrollToTop.onScroll}
          scrollEventThrottle={16}
          contentContainerStyle={styles.listContent}
          ListHeaderComponent={
            <View>
              <View style={styles.orderRow}>
                <V2Order
                  label={t('domain.dateOrder')}
                  ascending={sort === 'ASC'}
                  onPress={() => setSort(v => (v === 'ASC' ? 'DESC' : 'ASC'))}
                />
              </View>
              <V2AppliedFilters
                onEdit={openFilters}
                items={[
                  !!manager && {
                    label: t('domain.assignee'),
                    value: getMemberDisplayName(manager),
                    leading: (
                      <Avatar uri={manager.profileImageUrl} size={spacing.lg} />
                    ),
                  },
                  status !== 'all' && {
                    label: t('domain.status'),
                    value: t(`domain.statuses.${status}`),
                    leading: <StatusDot color={getTaskStatusColor(status)} />,
                  },
                  !!(from || to) && {
                    label: t('domain.date'),
                    value: filterDateRange(
                      from && getDateStringFromDate(from),
                      to && getDateStringFromDate(to),
                    ),
                  },
                ]}
              />
            </View>
          }
          data={visits}
          keyExtractor={v => String(v.id)}
          ItemSeparatorComponent={CardSeparator}
          renderItem={({item}) => (
            <VisitationCard visitation={item} onPress={setDetail} />
          )}
          onEndReached={() => load()}
          onEndReachedThreshold={0.3}
          refreshing={refreshing}
          onRefresh={() => load(true, true)}
          ListEmptyComponent={
            loading ? (
              <SkeletonRows kind="visitation" />
            ) : (
              <View style={v2SectionStyles.panel}>
                <ScreenState
                  kind={error ? 'error' : 'empty'}
                  message={
                    error
                      ? undefined
                      : t(
                          query || status !== 'all' || manager || from || to
                            ? 'domain.noSearchResults'
                            : 'domain.visitsEmpty',
                        )
                  }
                  onRetry={() => load(true)}
                />
              </View>
            )
          }
          ListFooterComponent={
            visits.length ? (
              loading ? (
                refreshing ? null : (
                  <SkeletonRows kind="visitation" count={2} />
                )
              ) : error ? (
                <ScreenState kind="error" onRetry={() => load(!more.current)} />
              ) : hasMore ? (
                <Button
                  text={t('domain.loadMore')}
                  variant="secondary"
                  onPress={() => load()}
                />
              ) : null
            ) : null
          }
        />
        <BottomSheet
          key={focus ?? 'all-filters'}
          onShow={() => {
            setFilterSheetShown(true);
            if (focus === t('domain.assignee')) setPickManager(true);
          }}
          visible={!!draft}
          title={focus ?? t('domain.filters')}
          presentation="v2"
          scroll
          onClose={closeFilters}
          onReset={focus ? undefined : () => setDraft(defaultFilters)}
          confirm={{
            label: t('domain.apply'),
            disabled: invalidRange,
            onPress: () => {
              if (draft) setApplied(draft);
              closeFilters();
            },
          }}>
          {draft && (
            <>
              {(!focus || focus === t('domain.assignee')) && (
                <Field label={t('domain.assignee')}>
                  <View style={domainStyles.row}>
                    <View style={domainStyles.cell}>
                      {draft.manager ? (
                        <View
                          style={[v2SectionStyles.panel, styles.assigneeCard]}>
                          <MemberCard
                            member={draft.manager}
                            onPress={() => setPickManager(true)}
                          />
                        </View>
                      ) : (
                        <V2FilterSearch
                          label={t('domain.searchAssignee')}
                          onPress={() => setPickManager(true)}
                        />
                      )}
                    </View>
                    {draft.manager && (
                      <Button
                        variant="secondary"
                        width="auto"
                        text={t('domain.all')}
                        onPress={() => setDraft({...draft, manager: undefined})}
                      />
                    )}
                  </View>
                </Field>
              )}
              {(!focus || focus === t('domain.date')) && (
                <Field label={t('domain.from')}>
                  <DateField
                    appearance="grouped"
                    fieldLabel={t('domain.from')}
                    mode="date"
                    value={draft.from ?? null}
                    onChange={value =>
                      setDraft(previous =>
                        previous ? {...previous, from: value} : undefined,
                      )
                    }
                    onClear={() =>
                      setDraft(previous =>
                        previous ? {...previous, from: undefined} : undefined,
                      )
                    }
                  />
                </Field>
              )}
              {(!focus || focus === t('domain.date')) && (
                <Field label={t('domain.to')}>
                  <DateField
                    appearance="grouped"
                    fieldLabel={t('domain.to')}
                    mode="date"
                    value={draft.to ?? null}
                    onChange={value =>
                      setDraft(previous =>
                        previous ? {...previous, to: value} : undefined,
                      )
                    }
                    onClear={() =>
                      setDraft(previous =>
                        previous ? {...previous, to: undefined} : undefined,
                      )
                    }
                  />
                </Field>
              )}
              {(!focus || focus === t('domain.status')) && (
                <SelectField
                  appearance="grouped"
                  initiallyOpen={
                    filterSheetShown && focus === t('domain.status')
                  }
                  label={t('domain.status')}
                  value={draft.status}
                  options={[
                    'all',
                    'reserve',
                    'inProgress',
                    'done',
                    'pending',
                    'canceled',
                  ].map(value => ({
                    value,
                    indicatorColor: getTaskStatusColor(value),
                    label:
                      value === 'all'
                        ? t('domain.all')
                        : t(`domain.statuses.${value}`),
                  }))}
                  onChange={value => setDraft({...draft, status: value})}
                />
              )}
              {invalidRange && (
                <MainText color={colors.danger}>
                  {t('domain.invalidFilterRange')}
                </MainText>
              )}
            </>
          )}
          {draft && pickManager && (
            <MemberPicker
              visible
              fullScreen
              title={t('domain.searchAssignee')}
              churchId={churchId}
              mode="single"
              initialSelected={draft.manager ? [draft.manager] : []}
              onClose={() => setPickManager(false)}
              onConfirm={value =>
                setDraft(prev => (prev ? {...prev, manager: value[0]} : prev))
              }
            />
          )}
        </BottomSheet>

        <VisitationAdd
          visible={add}
          churchId={churchId}
          onClose={() => setAdd(false)}
          onCreated={() => load(true, false, true)}
        />
      </ScreenLayout>
    </AdaptivePanes>
  );
}

const styles = StyleSheet.create({
  listContent: {paddingTop: floatingHeaderInset, paddingBottom: spacing.lg},
  orderRow: {alignItems: 'flex-end'},
  assigneeCard: {
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  cardGap: {height: spacing.md},
});

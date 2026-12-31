import useScrollToTopButton from '../../../hooks/use-scroll-to-top-button';
import {SkeletonRows} from '../../atoms/common/state/skeleton';
import {useEffect, useMemo, useRef, useState} from 'react';
import {FlatList, Pressable, StyleSheet, View} from 'react-native';
import {useIsFocused, useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {useSelector} from 'react-redux';
import {useTranslation} from 'react-i18next';
import ScreenLayout, {
  floatingHeaderInset,
} from '../../atoms/common/layout/screen-layout';
import {V2Icon} from '../../atoms/common/button/v2-icon-button';
import {v2SectionStyles} from '../../atoms/common/layout/v2-section';
import {
  colors,
  control,
  radius,
  spacing,
  typography,
} from '../../../constants/style/tokens';
import {RootState} from '../../../redux/store';
import {WorshipApi, WorshipOrder} from '../../../api/worship/worship.api';
import {Worship} from '../../../models/worship/worship';
import {MainText} from '../../atoms/common/text/main-text';
import {
  ATTENDANCE_STACK,
  AttendanceStackParams,
} from '../../../constants/navigator/navigator';

import SortTabs from '../../atoms/common/tabs/sort-tabs';
import {
  V2ListSearch,
  V2Order,
} from '../../atoms/common/layout/v2-list-controls';
import ScreenState from '../../atoms/common/state/screen-state';
import WorshipEditor from './worship-editor';
import {AttendanceOverviewContent} from './attendance-overview';
import {
  AdaptivePanes,
  useAdaptiveLayout,
} from '../../atoms/common/layout/adaptive-layout';

const TAKE = 20;

const WorshipList = () => {
  const {t} = useTranslation();
  const {split, listWidth} = useAdaptiveLayout();
  const focused = useIsFocused();
  const [selected, setSelected] =
    useState<AttendanceStackParams[typeof ATTENDANCE_STACK.OVERVIEW.NAME]>();
  const listRef = useRef<FlatList<Worship>>(null);
  const scrollToTop = useScrollToTopButton(() =>
    listRef.current?.scrollToOffset({offset: 0, animated: true}),
  );

  const navigation =
    useNavigation<NativeStackNavigationProp<AttendanceStackParams>>();
  const worshipApi = useMemo(() => new WorshipApi(), []);
  const churchId = useSelector(
    (state: RootState) => state.user.user.churchUser?.[0]?.churchId,
  );

  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [worships, setWorships] = useState<Worship[]>([]);
  const page = useRef(1);
  const request = useRef(0);
  const busy = useRef(false);
  const [error, setError] = useState(false);
  const [order, setOrder] = useState<WorshipOrder>('title');
  const [direction, setDirection] = useState<'ASC' | 'DESC'>('ASC');
  const [creating, setCreating] = useState(false);
  const openedOverview = useRef(false);
  const [refresh, setRefresh] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loadMode, setLoadMode] = useState<'reset' | 'refresh' | 'page'>();

  const load = async (mode: 'reset' | 'refresh' | 'page' = 'page') => {
    const reset = mode !== 'page';
    if (!churchId || (busy.current && !reset)) return;
    if (!reset && !hasMore) return;
    const nextPage = reset ? 1 : page.current + 1;
    const ticket = ++request.current;
    busy.current = true;
    setError(false);

    setLoadMode(mode);
    try {
      let requestedPage = nextPage;
      const matches = new Map<string, Worship>();
      let more = false;
      do {
        const res = await worshipApi.getWorships({
          churchId,
          page: requestedPage,
          take: TAKE,
          order,
          orderDirection: direction,
        });
        if (ticket !== request.current) return;
        const data: Worship[] = res.data.data ?? [];
        const count = res.data.totalCount;
        more =
          typeof count === 'number'
            ? requestedPage * TAKE < count
            : data.length === TAKE;
        if (!query) {
          setWorships(previous => (reset ? data : [...previous, ...data]));
          break;
        }
        const previousSize = matches.size;
        for (const worship of data) matches.set(String(worship.id), worship);
        if (matches.size === previousSize || !more) break;
        requestedPage++;
      } while (true);
      if (query) {
        setWorships(
          [...matches.values()].filter(worship =>
            worship.title.toLocaleLowerCase().includes(query),
          ),
        );
      }
      page.current = requestedPage;
      setHasMore(!query && more);
    } catch {
      if (ticket === request.current) setError(true);
    } finally {
      if (ticket === request.current) {
        busy.current = false;
        setLoadMode(undefined);
      }
    }
  };

  useEffect(() => {
    const timer = setTimeout(
      () => setQuery(search.trim().toLocaleLowerCase()),
      300,
    );
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    load('reset');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [churchId, order, direction, refresh, query]);

  useEffect(
    () =>
      navigation.addListener('focus', () => {
        if (openedOverview.current) {
          openedOverview.current = false;
          setRefresh(n => n + 1);
        }
      }),
    [navigation],
  );

  const onPressWorship = (worship: Worship) => {
    openedOverview.current = true;
    const params = {
      worshipId: worship.id,
      worshipTitle: worship.title,
      worshipDay: worship.worshipDay,
      repeatPeriod: worship.repeatPeriod,
    };
    if (split) setSelected(params);
    else {
      setSelected(undefined);
      navigation.navigate(ATTENDANCE_STACK.OVERVIEW.NAME, params);
    }
  };

  return (
    <AdaptivePanes
      split={split && !!selected}
      listWidth={listWidth}
      detail={
        selected && (
          <AttendanceOverviewContent
            params={selected}
            presentation={{visible: focused || split, inline: split}}
            addFocusListener={navigation.addListener}
            onChange={next =>
              setSelected(current => current && {...current, ...next})
            }
            onClose={() => {
              setSelected(undefined);
              setRefresh(current => current + 1);
            }}
            onOpenRoster={params =>
              navigation.navigate(ATTENDANCE_STACK.ROSTER.NAME, params)
            }
          />
        )
      }>
      <ScreenLayout
        scrollToTop={scrollToTop}
        grouped
        floatingHeader={
          <V2ListSearch
            label={t('domain.worshipSearch')}
            placeholder={t('domain.worshipSearchHint')}
            value={search}
            onChange={setSearch}
            onSearch={() => setQuery(search.trim().toLocaleLowerCase())}
            addLabel={t('domain.addWorship')}
            addDisabled={!churchId}
            onAdd={() => setCreating(true)}
          />
        }>
        <FlatList
          showsVerticalScrollIndicator={false}
          showsHorizontalScrollIndicator={false}
          ref={listRef}
          onScroll={scrollToTop.onScroll}
          scrollEventThrottle={16}
          contentContainerStyle={styles.list}
          data={worships}
          keyboardShouldPersistTaps="handled"
          refreshing={loadMode === 'refresh'}
          onRefresh={() => load('refresh')}
          ListHeaderComponent={
            <View style={styles.sort}>
              <View style={styles.sortOptions}>
                <SortTabs
                  value={order}
                  options={[
                    {value: 'title', label: t('domain.worshipSortTitle')},
                    {value: 'worshipDay', label: t('domain.worshipSortDay')},
                  ]}
                  onChange={value => {
                    if (order === value) return;
                    setOrder(value);
                    setDirection('ASC');
                  }}
                />
              </View>
              <V2Order
                label={t(
                  order === 'title'
                    ? 'domain.worshipSortTitle'
                    : 'domain.worshipSortDay',
                )}
                ascending={direction === 'ASC'}
                onPress={() =>
                  setDirection(current => (current === 'ASC' ? 'DESC' : 'ASC'))
                }
              />
            </View>
          }
          keyExtractor={item => String(item.id)}
          renderItem={({item, index}) => (
            <View
              style={[
                styles.surface,
                index === 0 && styles.first,
                index === worships.length - 1 && styles.last,
              ]}>
              <Pressable
                accessibilityRole="button"
                accessibilityHint={t('domain.attendanceOverview')}
                testID={`worship-row-${item.id}`}
                onPress={() => onPressWorship(item)}
                style={styles.row}>
                <View style={styles.label}>
                  <MainText fontSize={typography.section} fontWeight={600}>
                    {item.title}
                  </MainText>
                  {item.description && (
                    <MainText color={colors.muted}>{item.description}</MainText>
                  )}
                  <MainText fontSize={typography.label} color={colors.muted}>
                    {t(`domain.weekdays.${item.worshipDay}`)} ·{' '}
                    {item.worshipTargetGroups
                      ?.map(target => target.group.name)
                      .join(', ') ||
                      (item.worshipTargetGroupIds?.length
                        ? t('domain.group')
                        : t('domain.allGroups'))}
                  </MainText>
                </View>
                <V2Icon name="next" color={colors.muted} size={17} />
              </Pressable>
              {index < worships.length - 1 && (
                <View style={v2SectionStyles.separator} />
              )}
            </View>
          )}
          onEndReachedThreshold={0.4}
          onEndReached={() => load()}
          ListEmptyComponent={
            error ? (
              <ScreenState kind="error" onRetry={() => load('reset')} />
            ) : loadMode ? (
              <SkeletonRows kind="worship" />
            ) : (
              <View style={[v2SectionStyles.panel, v2SectionStyles.inset]}>
                <MainText color={colors.muted}>
                  {t(query ? 'domain.noSearchResults' : 'domain.servicesEmpty')}
                </MainText>
              </View>
            )
          }
          ListFooterComponent={
            error && worships.length ? (
              <ScreenState kind="error" onRetry={() => load('reset')} />
            ) : loadMode === 'page' && worships.length ? (
              <SkeletonRows kind="worship" count={2} />
            ) : null
          }
        />
        {creating && churchId != null && (
          <WorshipEditor
            churchId={churchId}
            api={worshipApi}
            onClose={() => setCreating(false)}
            onSaved={() => {
              setCreating(false);
              setRefresh(n => n + 1);
            }}
          />
        )}
      </ScreenLayout>
    </AdaptivePanes>
  );
};

const styles = StyleSheet.create({
  list: {paddingTop: floatingHeaderInset, paddingBottom: spacing.lg},
  surface: {backgroundColor: colors.surface},
  first: {
    borderTopLeftRadius: radius.grouped,
    borderTopRightRadius: radius.grouped,
  },
  last: {
    borderBottomLeftRadius: radius.grouped,
    borderBottomRightRadius: radius.grouped,
  },
  sort: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: spacing.sm,
    paddingBottom: spacing.xs,
  },
  sortOptions: {flexShrink: 1},
  row: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: control.touch,
    padding: spacing.lg,
    gap: spacing.md,
  },
  label: {flex: 1, gap: spacing.xs},
});
export default WorshipList;

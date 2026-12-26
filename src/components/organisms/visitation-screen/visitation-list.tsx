import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {SectionList, View} from 'react-native';
import {useSelector} from 'react-redux';
import {useTranslation} from 'react-i18next';
import {RootState} from '../../../redux/store';
import {VisitationApi} from '../../../api/visitation/visitation.api';
import {Visitation} from '../../../models/visitation/visitation';
import {Member} from '../../../models/member/member';
import VisitationCard from '../../molecules/visitation/visitation-card';
import VisitationDetail from './visitation-detail';
import VisitationAdd from './visitation-add';
import VisitationEdit from './visitation-edit';
import MemberPicker from './member-picker';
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
import BorderInput from '../../atoms/common/input/border-input';
import SelectField from '../../atoms/common/input/select-field';
import BottomSheet from '../../atoms/common/popup/bottom-sheet';
import DateField from '../../atoms/common/date-field/date-field';
import ScreenState from '../../atoms/common/state/screen-state';
import {getDateStringFromDate, getDateFromString} from '../../../utils/date';
export default function VisitationList() {
  const {t} = useTranslation();
  const api = useMemo(() => new VisitationApi(), []);
  const churchId = useSelector(
    (s: RootState) => s.user.user.churchUser?.[0]?.churchId,
  );
  const [visits, setVisits] = useState<Visitation[]>([]),
    [search, setSearch] = useState(''),
    [query, setQuery] = useState(''),
    [status, setStatus] = useState('all'),
    [manager, setManager] = useState<Member>(),
    [from, setFrom] = useState<Date>(),
    [to, setTo] = useState<Date>(),
    [sort, setSort] = useState<'ASC' | 'DESC'>('DESC'),
    [filters, setFilters] = useState(false),
    [pickManager, setPickManager] = useState(false);
  const [detail, setDetail] = useState<string>(),
    [add, setAdd] = useState(false),
    [edit, setEdit] = useState<Visitation | null>(null),
    [loading, setLoading] = useState(false),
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
    async (reset = false) => {
      if (!churchId || (!reset && (busy.current || !more.current))) return;
      if (reset) {
        version.current++;
        page.current = 1;
        more.current = false;
        setVisits([]);
        setHasMore(false);
      }
      const v = version.current;
      busy.current = true;
      setError(false);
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
  const grouped = new Map<string, Visitation[]>();
  for (const v of visits) {
    const day = getDateStringFromDate(getDateFromString(v.startDate));
    const items = grouped.get(day);
    if (items) items.push(v);
    else grouped.set(day, [v]);
  }
  return (
    <ScreenLayout
      header={
        <PageHeader
          title={t('domain.visitation')}
          action={
            <Button
              width="auto"
              text={`+ ${t('domain.addVisitation')}`}
              onPress={() => setAdd(true)}
            />
          }
        />
      }>
      <MainText style={domainStyles.hint}>
        {t('domain.visitationIntro')}
      </MainText>
      <Field label={t('domain.searchVisitation')}>
        <BorderInput
          value={search}
          onChangeText={setSearch}
          returnKeyType="search"
          onSubmitEditing={() => setQuery(search.trim())}
          placeholder={t('domain.title')}
        />
      </Field>
      <View style={domainStyles.row}>
        <View style={domainStyles.cell}>
          <Field label={t('domain.assignee')}>
            <Button
              variant="secondary"
              text={manager?.name || t('domain.all')}
              onPress={() => setPickManager(true)}
            />
          </Field>
        </View>
        <View style={domainStyles.cell}>
          <Field label={t('domain.period')}>
            <Button
              variant="secondary"
              text={from || to ? t('domain.customPeriod') : t('domain.all')}
              onPress={() => setFilters(true)}
            />
          </Field>
        </View>
      </View>
      <View style={domainStyles.toolbar}>
        <Button
          variant="secondary"
          text={t('domain.filters')}
          width="auto"
          onPress={() => setFilters(true)}
        />
        <Button
          variant="secondary"
          text={`${t('domain.dateOrder')} ${sort === 'ASC' ? '↑' : '↓'}`}
          width="auto"
          onPress={() => setSort(v => (v === 'ASC' ? 'DESC' : 'ASC'))}
        />
      </View>
      <SectionList
        sections={Array.from(grouped, ([title, data]) => ({title, data}))}
        keyExtractor={v => String(v.id)}
        renderSectionHeader={({section}) => (
          <SectionTitle>{section.title}</SectionTitle>
        )}
        stickySectionHeadersEnabled={false}
        renderItem={({item}) => (
          <VisitationCard visitation={item} onPress={setDetail} />
        )}
        onEndReached={() => load()}
        onEndReachedThreshold={0.3}
        refreshing={loading && !visits.length}
        onRefresh={() => load(true)}
        ListEmptyComponent={
          <ScreenState
            kind={loading ? 'loading' : error ? 'error' : 'empty'}
            onRetry={() => load(true)}
          />
        }
        ListFooterComponent={
          visits.length ? (
            loading ? (
              <ScreenState kind="loading" />
            ) : error ? (
              <ScreenState kind="error" onRetry={() => load()} />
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
        visible={filters}
        title={t('domain.filters')}
        onClose={() => setFilters(false)}>
        <SelectField
          label={t('domain.status')}
          value={status}
          options={[
            'all',
            'reserve',
            'inProgress',
            'done',
            'pending',
            'canceled',
          ].map(value => ({
            value,
            label:
              value === 'all' ? t('domain.all') : t(`domain.statuses.${value}`),
          }))}
          onChange={setStatus}
        />
        <Field label={t('domain.from')}>
          {from ? (
            <DateField mode="date" value={from} onChange={setFrom} />
          ) : (
            <Button
              variant="secondary"
              text={t('common.select')}
              onPress={() => setFrom(new Date())}
            />
          )}
        </Field>
        <Field label={t('domain.to')}>
          {to ? (
            <DateField mode="date" value={to} onChange={setTo} />
          ) : (
            <Button
              variant="secondary"
              text={t('common.select')}
              onPress={() => setTo(new Date())}
            />
          )}
        </Field>
        <View style={domainStyles.row}>
          <View style={domainStyles.cell}>
            <Button
              variant="secondary"
              text={t('domain.all')}
              onPress={() => {
                setFrom(undefined);
                setTo(undefined);
                setStatus('all');
                setManager(undefined);
              }}
            />
          </View>
          <View style={domainStyles.cell}>
            <Button
              text={t('domain.apply')}
              onPress={() => setFilters(false)}
            />
          </View>
        </View>
      </BottomSheet>
      <MemberPicker
        visible={pickManager}
        churchId={churchId}
        mode="single"
        initialSelected={manager ? [manager] : []}
        onClose={() => setPickManager(false)}
        onConfirm={m => {
          setManager(m[0]);
          setPickManager(false);
        }}
      />
      <VisitationDetail
        visible={!!detail}
        churchId={churchId}
        visitationId={detail}
        onClose={() => setDetail(undefined)}
        onDeleted={() => load(true)}
        onEdit={v => {
          setDetail(undefined);
          setEdit(v);
        }}
      />
      <VisitationAdd
        visible={add}
        churchId={churchId}
        onClose={() => setAdd(false)}
        onCreated={() => load(true)}
      />
      <VisitationEdit
        visible={!!edit}
        churchId={churchId}
        visitation={edit}
        onClose={() => setEdit(null)}
        onUpdated={() => load(true)}
      />
    </ScreenLayout>
  );
}

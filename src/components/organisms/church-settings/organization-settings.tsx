import {CONCEALED_MEMBER_VALUE} from '../../../constants/member-privacy';
import {useAppToast} from '../../atoms/common/popup/app-toast';
import {formatVisibleMobilePhone} from '../../../utils/format';
import SortTabs from '../../atoms/common/tabs/sort-tabs';
import {V2Order} from '../../atoms/common/layout/v2-list-controls';
import SafeAreaModal from '../../atoms/common/layout/safe-area-modal';
import {getOrganizationPreviewOffsets} from '../../../utils/organization-drag-preview';
import {getMemberDisplayName} from '../../../utils/member-display-name';
import useScrollToTopButton from '../../../hooks/use-scroll-to-top-button';
import {useEffect, useRef, useState} from 'react';
import {
  Animated,
  Keyboard,
  LayoutRectangle,
  NativeModules,
  Platform,
  PanResponder,
  ScrollView,
  StyleSheet,
  Vibration,
  View,
  ViewProps,
} from 'react-native';
import {useTranslation} from 'react-i18next';
import {
  applyOrganizationMove,
  getOrganizations,
  getAllSettingsMembers,
  getOrganizationMove,
  maxGroupDepth,
  getOrganizationDropPosition,
  isOrganizationNestZone,
  organizationNestDelayMs,
  management,
  ManagementMember,
  Organization,
  OrganizationKind,
  organizationPaths,
} from '../../../api/management/management.api';
import {
  spacing,
  colors,
  control,
  radius,
  typography,
} from '../../../constants/style/tokens';
import {Member} from '../../../models/member/member';
import {getDateStringFromDate} from '../../../utils/date';
import V2IconButton, {V2Icon} from '../../atoms/common/button/v2-icon-button';
import DateField from '../../atoms/common/date-field/date-field';
import HierarchySearchModal from '../../atoms/common/popup/hierarchy-search-modal';
import {V2FilterSearch} from '../../atoms/common/layout/v2-list-controls';
import SelectField from '../../atoms/common/input/select-field';
import {Field} from '../../atoms/common/layout/domain-elements';
import HierarchyList, {
  hierarchyStandaloneInset,
} from '../../atoms/common/layout/hierarchy-list';
import {PeopleLabels} from '../../atoms/common/layout/domain-elements';
import {MainText} from '../../atoms/common/text/main-text';
import MemberPicker from '../visitation-screen/member-picker';
import {
  getLeaderSaveError,
  getSettingsSaveError,
  SettingsEdit,
  SettingsField,
  SettingsFrame,
  SettingsInlineAction,
  SettingsPanel,
  SettingsRow,
  SettingsSectionTitle,
  SettingsState,
  useSettingsResource,
} from './settings-ui';

type Props = {churchId: number; kind: OrganizationKind; back: () => void};
type Position = 'before' | 'inside' | 'after';
type Target = {id: string; position: Position};

const organizationHaptics =
  Platform.OS === 'ios'
    ? (NativeModules.EkklyOrganizationHaptics as
        | {prepare: () => void; impact: () => void}
        | undefined)
    : undefined;

function signalNestReady() {
  if (organizationHaptics) organizationHaptics.impact();
  else Vibration.vibrate(35);
}

function DragHandle({
  start,
  move,
  end,
  onPress,
  label,
}: {
  start: (y: number) => void;
  move: (y: number) => void;
  end: (drop: boolean) => void;
  onPress: () => void;
  label: string;
}) {
  const callbacks = useRef({start, move, end, onPress});
  callbacks.current = {start, move, end, onPress};
  const initialY = useRef(0);
  const moved = useRef(false);
  const [responder] = useState(() =>
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderGrant: e => {
        initialY.current = e.nativeEvent.pageY;
        moved.current = false;
        callbacks.current.start(initialY.current);
      },
      onPanResponderMove: e => {
        const y = e.nativeEvent.pageY;
        if (Math.abs(y - initialY.current) > 4) moved.current = true;
        callbacks.current.move(y);
      },
      onPanResponderRelease: () => {
        callbacks.current.end(moved.current);
        if (!moved.current) callbacks.current.onPress();
      },
      onPanResponderTerminate: () => callbacks.current.end(false),
      onPanResponderTerminationRequest: () => false,
    }),
  );
  const props: ViewProps = {
    accessible: true,
    accessibilityRole: 'button',
    accessibilityLabel: label,
    onAccessibilityTap: onPress,
    accessibilityActions: [{name: 'activate', label}],
    onAccessibilityAction: ({nativeEvent}) => {
      if (nativeEvent.actionName === 'activate') onPress();
    },
  };
  return (
    <View {...responder.panHandlers} {...props} style={styles.handle}>
      <V2Icon name="drag" color={colors.muted} size={18} />
    </View>
  );
}

export default function OrganizationSettings({churchId, kind, back}: Props) {
  const {t} = useTranslation();
  const showToast = useAppToast();
  const orgs = useSettingsResource(
    () => getOrganizations(churchId, kind),
    `${churchId}:${kind}`,
    {preserveOnError: true},
  );
  const rows = orgs.data ?? [];
  const [detail, setDetail] = useState<{
    id: string;
    initial?: Organization;
    hierarchyLabel?: string;
  }>();
  const [create, setCreate] = useState<{name: string; parent: string}>();
  const [pickingParent, setPickingParent] = useState(false);
  const [editingTree, setEditingTree] = useState(false);
  const [source, setSource] = useState<string>();
  const [targetId, setTargetId] = useState('');
  const [position, setPosition] = useState<Position>('before');
  const [highlight, setHighlight] = useState<Target>();
  const [revealAncestors, setRevealAncestors] = useState<readonly string[]>();
  const [dragging, setDragging] = useState(false);
  const [dragPreview, setDragPreview] = useState<{
    id: string;
    name: string;
    depth: number;
    rect: LayoutRectangle;
  }>();
  const dragTranslation = useRef(new Animated.Value(0)).current;
  const [moving, setMoving] = useState(false);
  const viewport = useRef<View>(null);
  const scroll = useRef<ScrollView>(null);
  const scrollToTop = useScrollToTopButton(() =>
    scroll.current?.scrollTo({y: 0, animated: true}),
  );
  const locations = useRef(new Map<string, LayoutRectangle>());
  const bounds = useRef({top: 0, height: 0});
  const offset = useRef(0);
  const contentHeight = useRef(0);
  const drag = useRef<
    | {
        id: string;
        y: number;
        initialY: number;
        hover?: {id: string; since: number};
        target?: Target;
      }
    | undefined
  >(undefined);
  const timer = useRef<ReturnType<typeof setInterval> | undefined>(undefined);
  const busy = useRef(false);
  useEffect(() => () => clearInterval(timer.current ?? 0), []);
  useEffect(() => {
    if (orgs.loading || !editingTree) locations.current.clear();
  }, [orgs.loading, editingTree]);

  const flat = kind === 'officer';
  const depthLimit = flat ? undefined : maxGroupDepth;
  const getMove = (id: string, destination: string, place: Position) =>
    getOrganizationMove(rows, id, destination, place, depthLimit);
  const parentOptions = depthLimit
    ? rows.filter(row => row.ancestorIds.length + 1 < depthLimit)
    : rows;
  const validCreateParent =
    !create?.parent || parentOptions.some(row => row.value === create.parent);
  const positions: Position[] =
    kind === 'officer' ? ['before', 'after'] : ['before', 'inside', 'after'];

  const updateTarget = () => {
    const item = drag.current;
    if (!item || !bounds.current.height) return;
    const y = item.y - bounds.current.top;
    const contentY = y + offset.current;
    let target: Target | undefined;
    let hover: typeof item.hover;
    if (y >= 0 && y < bounds.current.height) {
      for (const [id, rect] of locations.current) {
        if (contentY < rect.y || contentY >= rect.y + rect.height) continue;
        const distance = (contentY - rect.y) / rect.height;
        const now = Date.now();
        if (
          kind !== 'officer' &&
          isOrganizationNestZone(distance) &&
          getMove(item.id, id, 'inside')
        ) {
          hover = item.hover?.id === id ? item.hover : {id, since: now};
        }
        const intent = getOrganizationDropPosition(
          distance,
          hover ? now - hover.since : undefined,
        );
        const draggedRect = locations.current.get(item.id);
        const dropPosition =
          hover && intent !== 'inside' && draggedRect
            ? draggedRect.y < rect.y
              ? 'before'
              : 'after'
            : intent;
        if (getMove(item.id, id, dropPosition)) {
          target = {id, position: dropPosition};
        }
        break;
      }
    }
    item.hover = hover;
    if (
      item.target?.id !== target?.id ||
      item.target?.position !== target?.position
    ) {
      item.target = target;
      setHighlight(target);
      if (target?.position === 'inside') signalNestReady();
    }
  };
  const startDrag = (id: string, y: number) => {
    if (busy.current) return;
    drag.current = {id, y, initialY: y};
    organizationHaptics?.prepare();
    dragTranslation.setValue(0);
    const rect = locations.current.get(id);
    const row = rows.find(item => item.value === id);
    if (rect && row) {
      setDragPreview({
        id,
        name: row.name ?? row.label,
        depth: row.ancestorIds.length,
        rect: {...rect, y: rect.y - offset.current},
      });
    }
    setDragging(true);
    viewport.current?.measure((_x, _y, _w, height, _pageX, top) => {
      bounds.current = {top, height};
      updateTarget();
    });
    clearInterval(timer.current ?? 0);
    timer.current = setInterval(() => {
      const item = drag.current;
      const {top, height} = bounds.current;
      if (!item || !height) return;
      const yLocal = item.y - top;
      const delta =
        yLocal < control.touch
          ? -spacing.sm
          : yLocal > height - control.touch
          ? spacing.sm
          : 0;
      const next = Math.max(
        0,
        Math.min(offset.current + delta, contentHeight.current - height),
      );
      if (delta && next !== offset.current) {
        offset.current = next;
        scroll.current?.scrollTo({y: next, animated: false});
        updateTarget();
      } else if (
        item.hover &&
        item.target?.position !== 'inside' &&
        Date.now() - item.hover.since >= organizationNestDelayMs
      ) {
        updateTarget();
      }
    }, 30);
  };
  const hovered = highlight && rows.find(row => row.value === highlight.id);
  const dropDescription =
    highlight && hovered
      ? t(`settings.organizationDrop.${highlight.position}`, {
          name: hovered.name ?? hovered.label,
        })
      : undefined;
  const destinationDepth = hovered
    ? hovered.ancestorIds.length + Number(highlight?.position === 'inside')
    : undefined;
  const movingIds =
    dragPreview &&
    new Set(
      rows
        .filter(
          row =>
            row.value === dragPreview.id ||
            row.ancestorIds.includes(dragPreview.id),
        )
        .map(row => row.value),
    );
  const lastVisibleDescendant =
    highlight && highlight.position !== 'before'
      ? rows.findLast(
          row =>
            !movingIds?.has(row.value) &&
            row.ancestorIds.includes(highlight.id) &&
            locations.current.has(row.value),
        )
      : undefined;
  const anchorId = lastVisibleDescendant?.value ?? highlight?.id;
  const hoveredRect = highlight
    ? locations.current.get(highlight.id)
    : undefined;
  const sourceRect = dragPreview
    ? locations.current.get(dragPreview.id)
    : undefined;
  const keepParentStill =
    highlight?.position === 'inside' &&
    hoveredRect &&
    sourceRect &&
    sourceRect.y < hoveredRect.y;
  const anchor = keepParentStill
    ? hoveredRect
    : anchorId
    ? locations.current.get(anchorId)
    : undefined;
  const insertionY =
    anchor &&
    (highlight?.position === 'before' || keepParentStill
      ? anchor.y
      : anchor.y + anchor.height);
  const previewOffsets =
    movingIds && insertionY !== undefined
      ? getOrganizationPreviewOffsets(locations.current, movingIds, insertionY)
      : undefined;
  const dropIndicator = highlight && {
    ...highlight,
    id:
      highlight.position === 'after' ? anchorId ?? highlight.id : highlight.id,
    depth: destinationDepth,
  };
  const moveOrganization = async (id: string, target: Target) => {
    const move = getMove(id, target.id, target.position);
    if (!move || busy.current) return;
    const previousParent =
      rows.find(row => row.value === id)?.ancestorIds.at(-1) ?? null;
    busy.current = true;
    setMoving(true);
    const next = applyOrganizationMove(rows, id, move);
    orgs.update(next);
    setRevealAncestors(next.find(row => row.value === id)?.ancestorIds);
    try {
      await management.moveOrganization(
        churchId,
        kind,
        id,
        move,
        previousParent,
        next,
      );
      showToast(t('toast.saved'));
    } catch (error) {
      orgs.update(rows);
      throw error;
    } finally {
      busy.current = false;
      setMoving(false);
    }
  };
  const stopDrag = (commit: boolean) => {
    if (commit) updateTarget();
    const item = drag.current;
    drag.current = undefined;
    setDragging(false);
    setDragPreview(undefined);
    setHighlight(undefined);
    clearInterval(timer.current ?? 0);
    if (commit && item?.target) {
      moveOrganization(item.id, item.target).catch(error =>
        showToast(getSettingsSaveError(error, t), 'error'),
      );
    }
  };
  return (
    <SettingsFrame
      parentTitle={t('settings.title')}
      back={back}
      scroll={false}
      scrollToTop={editingTree ? undefined : scrollToTop}
      actions={
        editingTree ? (
          <V2IconButton
            icon="check"
            label={t('common.confirm')}
            disabled={moving}
            onPress={() => setEditingTree(false)}
          />
        ) : (
          <>
            <V2IconButton
              icon="edit"
              label={t('settings.editStructure')}
              onPress={() => setEditingTree(true)}
            />
            <V2IconButton
              icon="add"
              label={t('settings.addOrganization')}
              onPress={() => setCreate({name: '', parent: ''})}
            />
          </>
        )
      }>
      {editingTree && (
        <MainText color={colors.muted}>
          {t(
            kind === 'officer'
              ? 'settings.sortDragHint'
              : 'settings.organizationDragHint',
          )}
          {depthLimit
            ? ` ${t('settings.organizationDepthLimit', {count: depthLimit})}`
            : ''}
        </MainText>
      )}
      {!editingTree && (
        <SettingsPanel>
          {kind === 'group' && (
            <SettingsRow
              title={t('domain.allGroups')}
              onPress={() => setDetail({id: 'all'})}
            />
          )}
          <SettingsRow
            title={t('settings.unassigned')}
            onPress={() => setDetail({id: 'unassigned'})}
          />
        </SettingsPanel>
      )}
      <View ref={viewport} collapsable={false} style={styles.viewport}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          showsHorizontalScrollIndicator={false}
          ref={scroll}
          scrollEnabled={!dragging}
          scrollEventThrottle={16}
          onScroll={e => {
            offset.current = e.nativeEvent.contentOffset.y;
            if (!editingTree) scrollToTop.onScroll(e);
          }}
          onContentSizeChange={(_w, h) => {
            contentHeight.current = h;
          }}>
          {orgs.error && orgs.data && (
            <SettingsPanel>
              <SettingsRow
                title={t('common.retry')}
                detail={
                  orgs.errorStatus === 429
                    ? t('common.tryAgainLater')
                    : t('settings.loadFailedStatus', {
                        status: orgs.errorStatus ?? '—',
                      })
                }
                onPress={orgs.reload}
              />
            </SettingsPanel>
          )}
          <SettingsState
            {...orgs}
            error={orgs.error && !orgs.data}
            empty={!rows.length}>
            <SettingsPanel>
              <HierarchyList
                roomy
                key={String(editingTree)}
                items={
                  flat ? rows.map(row => ({...row, standalone: true})) : rows
                }
                expandedByDefault
                interaction="navigation"
                onSelect={id => {
                  if (editingTree) {
                    setSource(id);
                    setTargetId('');
                    setPosition('before');
                  } else
                    setDetail({
                      id,
                      initial: rows.find(row => row.value === id)?.record,
                      hierarchyLabel: rows.find(row => row.value === id)?.label,
                    });
                }}
                onRowLayout={(id, rect) => {
                  if (rect) locations.current.set(id, rect);
                  else locations.current.delete(id);
                }}
                dropTarget={dropIndicator}
                revealAncestors={revealAncestors}
                draggedId={dragPreview?.id}
                previewedIds={previewOffsets ? movingIds : undefined}
                previewOffsets={previewOffsets}
                trailing={
                  editingTree
                    ? // This callback renders a stable DragHandle component.
                      // eslint-disable-next-line react/no-unstable-nested-components
                      row => (
                        <DragHandle
                          label={t('settings.moveOrganization', {
                            name: row.name ?? row.label,
                          })}
                          start={y => startDrag(row.value, y)}
                          move={y => {
                            if (drag.current) {
                              drag.current.y = y;
                              dragTranslation.setValue(
                                y - drag.current.initialY,
                              );
                              updateTarget();
                            }
                          }}
                          end={stopDrag}
                          onPress={() => {
                            setSource(row.value);
                            setTargetId('');
                            setPosition('before');
                          }}
                        />
                      )
                    : undefined
                }
              />
            </SettingsPanel>
          </SettingsState>
        </ScrollView>
        {dragPreview && (
          <Animated.View
            pointerEvents="none"
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            style={[
              styles.dragPreview,
              {
                top: dragPreview.rect.y,
                left: dragPreview.rect.x,
                width: dragPreview.rect.width,
                height: dragPreview.rect.height,
                paddingStart: flat
                  ? hierarchyStandaloneInset
                  : control.touch +
                    Math.min(destinationDepth ?? dragPreview.depth, 6) *
                      spacing.md,
                transform: [{translateY: dragTranslation}],
              },
            ]}>
            <View style={styles.previewName}>
              <MainText
                fontSize={typography.body}
                fontWeight={600}
                numberOfLines={1}>
                {dragPreview.name}
              </MainText>
              {!!dropDescription && (
                <MainText
                  color={colors.accentText}
                  fontSize={typography.caption}
                  numberOfLines={1}>
                  {dropDescription}
                </MainText>
              )}
            </View>
            <View style={styles.handle}>
              <V2Icon name="drag" color={colors.accentText} size={18} />
            </View>
          </Animated.View>
        )}
      </View>
      {create && (
        <SettingsEdit
          title={t('settings.addOrganization')}
          close={() => {
            setPickingParent(false);
            setCreate(undefined);
          }}
          successMessage={t('toast.saved')}
          disabled={!create.name.trim() || !validCreateParent}
          save={async () => {
            await management.createOrganization(
              churchId,
              kind,
              create.name.trim(),
              create.parent || null,
            );
            orgs.reload();
          }}>
          <SettingsField
            label={t('domain.name')}
            value={create.name}
            onChange={name => setCreate({...create, name})}
          />
          {kind !== 'officer' && (
            <Field label={t('settings.parentGroup')}>
              <V2FilterSearch
                label={t('settings.searchParentGroup')}
                value={
                  create.parent
                    ? parentOptions.find(item => item.value === create.parent)
                        ?.label
                    : t('settings.rootGroup')
                }
                onPress={() => {
                  Keyboard.dismiss();
                  setPickingParent(true);
                }}
              />
            </Field>
          )}
          {pickingParent && (
            <HierarchySearchModal
              title={t('settings.searchParentGroup')}
              items={[
                {value: '', label: t('settings.rootGroup'), standalone: true},
                ...parentOptions,
              ]}
              selected={create.parent}
              onClose={() => setPickingParent(false)}
              onSelect={parent => setCreate({...create, parent})}
            />
          )}
        </SettingsEdit>
      )}
      {source && (
        <SettingsEdit
          title={t('settings.editStructure')}
          close={() => setSource(undefined)}
          disabled={moving || !getMove(source, targetId, position)}
          save={() => moveOrganization(source, {id: targetId, position})}>
          <SelectField
            label={t('settings.destination')}
            inline
            hierarchy={kind !== 'officer'}
            value={targetId}
            options={rows.filter(
              row => row.value !== source && !row.ancestorIds.includes(source),
            )}
            onChange={value => {
              setTargetId(value);
              if (!getMove(source, value, position)) {
                const available = positions.find(place =>
                  getMove(source, value, place),
                );
                if (available) setPosition(available);
              }
            }}
          />
          <SelectField
            label={t('settings.position')}
            inline
            value={position}
            options={positions
              .filter(value => !targetId || getMove(source, targetId, value))
              .map(value => ({value, label: t(`settings.${value}`)}))}
            onChange={setPosition}
          />
        </SettingsEdit>
      )}
      {detail && (
        <SafeAreaModal
          visible
          animationType="slide"
          presentationStyle="fullScreen"
          onRequestClose={() => setDetail(undefined)}>
          <OrganizationDetail
            depth={
              rows.find(row => row.value === detail.id)?.ancestorIds.length ?? 0
            }
            hierarchyLabel={
              rows.find(row => row.value === detail.id)?.label ??
              detail.hierarchyLabel
            }
            churchId={churchId}
            kind={kind}
            id={detail.id}
            initial={
              rows.find(row => row.value === detail.id)?.record ??
              detail.initial
            }
            back={() => setDetail(undefined)}
            onChange={orgs.reload}
          />
        </SafeAreaModal>
      )}
    </SettingsFrame>
  );
}

function OrganizationDetail({
  churchId,
  kind,
  id,
  initial,
  hierarchyLabel,
  depth,
  back,
  onChange,
}: Props & {
  id: string;
  initial?: Organization;
  hierarchyLabel?: string;
  depth: number;
  onChange: () => void;
}) {
  const {t} = useTranslation();
  const showToast = useAppToast();
  const path = organizationPaths[kind];
  const objectPath = `${path}/${id}`;
  const aggregate = id === 'all' || id === 'unassigned';
  const [name, setName] = useState<string>();
  const [action, setAction] = useState<'delete' | 'add' | 'sort' | 'child'>();
  const [leaderPicker, setLeaderPicker] = useState(false);
  const [memberPicker, setMemberPicker] = useState(false);
  const [picked, setPicked] = useState<Member[]>([]);
  const [date, setDate] = useState<Date | null>(new Date());
  const [ministry, setMinistry] = useState('');
  const [service, setService] = useState<{name: string; id?: string}>();
  const [deleteService, setDeleteService] = useState(false);
  const [servicePicker, setServicePicker] = useState(false);
  const [servicePeople, setServicePeople] = useState<Member[]>([]);
  const [memberDetail, setMemberDetail] = useState<ManagementMember>();
  const [memberService, setMemberService] = useState<{
    id: string;
    remove: boolean;
  }>();
  const [sort, setSort] = useState({order: 'name', direction: 'ASC'});
  const [sortDraft, setSortDraft] = useState(sort);
  const memberPath =
    id === 'unassigned'
      ? `${path}/unassigned-member`
      : id === 'all'
      ? '/members/v2'
      : `${objectPath}/members`;
  const members = useSettingsResource(
    () =>
      id === 'all'
        ? getAllSettingsMembers(churchId, sort.order, sort.direction)
        : management.list<ManagementMember>(churchId, memberPath, {
            order: sort.order,
            orderDirection: sort.direction,
          }),
    JSON.stringify([churchId, memberPath, sort]),
  );
  const services = useSettingsResource(
    () =>
      kind === 'ministry' && !aggregate
        ? management.list<Organization>(churchId, `${objectPath}/ministries`)
        : Promise.resolve([]),
    `${churchId}:${kind}:${id}`,
  );
  const object = useSettingsResource(
    () =>
      !aggregate && kind !== 'officer'
        ? management.get<Organization>(churchId, objectPath)
        : Promise.resolve(initial),
    `${churchId}:${kind}:${id}`,
  );
  const record = object.data?.id ? object.data : initial;
  const title =
    record?.name ??
    t(id === 'all' ? 'domain.allGroups' : 'settings.unassigned');
  const currentLeader =
    record?.leaderMember ??
    members.data?.find(
      item => String(item.id) === String(record?.leaderMemberId),
    );
  const closeAction = () => setAction(undefined);
  const changed = () => {
    onChange();
    object.reload();
    members.reload();
  };
  const serviceOptions = [
    {value: '', label: t('settings.unassigned')},
    ...(services.data ?? []).map(item => ({
      value: String(item.id),
      label: item.name,
    })),
  ];
  const ministryDetail = kind === 'ministry' && !aggregate;
  const openMemberPicker = () => {
    setPicked([]);
    setDate(new Date());
    setMinistry('');
    setMemberPicker(true);
  };
  const assignedServicePeople = service?.id
    ? (members.data ?? []).filter(person =>
        person.ministries?.some(item => String(item.id) === service.id),
      )
    : [];
  const assignedServiceIds = new Set(
    assignedServicePeople.map(person => String(person.id)),
  );
  const formatMemberPhone = (phone?: string) =>
    phone === CONCEALED_MEMBER_VALUE
      ? t('domain.privateInfo')
      : formatVisibleMobilePhone(phone);
  const memberCount = members.data?.length ?? record?.membersCount;
  const sortFields =
    kind === 'officer'
      ? ['name', 'group', 'age']
      : kind === 'ministry'
      ? ['name', 'ministryName']
      : ['name', 'officer', 'age'];
  const sortOptions = sortFields.map(value => ({
    value,
    label: t(`settings.sortFields.${value}`),
  }));
  const sortAction = (
    <SettingsInlineAction
      label={t(`settings.sortFields.${sort.order}`)}
      icon="down"
      onPress={() => {
        setSortDraft(sort);
        setAction('sort');
      }}
    />
  );
  return (
    <SettingsFrame
      parentTitle={t(`settings.${kind}`)}
      context={
        kind !== 'officer' && hierarchyLabel?.includes(' / ')
          ? hierarchyLabel.replace(/ \/ /g, ' › ')
          : undefined
      }
      back={back}
      actions={
        !aggregate && (
          <>
            <V2IconButton
              icon="edit"
              label={t('domain.edit')}
              onPress={() => setName(title)}
            />
            {!ministryDetail && (
              <V2IconButton
                icon="add"
                label={t('settings.addMember')}
                onPress={openMemberPicker}
              />
            )}
          </>
        )
      }>
      {!aggregate && kind === 'group' && depth + 1 < maxGroupDepth && (
        <SettingsPanel>
          <SettingsRow
            title={t('settings.addChild')}
            onPress={() => {
              setName('');
              setAction('child');
            }}
          />
        </SettingsPanel>
      )}
      {ministryDetail && (
        <>
          <View style={styles.sectionHeading}>
            <SettingsSectionTitle>
              {t('settings.services')}
            </SettingsSectionTitle>
            <SettingsInlineAction
              icon="add"
              label={t('settings.addService')}
              onPress={() => setService({name: ''})}
            />
          </View>
          <SettingsPanel>
            <SettingsRow
              title={t('settings.leader')}
              detail={getMemberDisplayName(currentLeader)}
              person={currentLeader}
              onPress={
                members.data?.length ? () => setLeaderPicker(true) : undefined
              }
            />
            <SettingsState {...services}>
              {services.data?.map(item => (
                <SettingsRow
                  key={item.id}
                  title={item.name}
                  onPress={() =>
                    setService({name: item.name, id: String(item.id)})
                  }
                />
              ))}
            </SettingsState>
          </SettingsPanel>
        </>
      )}
      <View style={styles.sectionHeading}>
        <View style={styles.memberHeading}>
          <SettingsSectionTitle>{t('settings.members')}</SettingsSectionTitle>
          {memberCount !== undefined && (
            <MainText fontSize={typography.secondary} color={colors.muted}>
              {t('settings.memberTotal', {count: memberCount})}
            </MainText>
          )}
        </View>
        {ministryDetail && (
          <SettingsInlineAction
            icon="add"
            label={t('settings.addMinistryMember')}
            onPress={openMemberPicker}
          />
        )}
      </View>
      {!aggregate && kind === 'group' && (
        <SettingsPanel>
          <SettingsRow
            title={t('settings.leader')}
            detail={getMemberDisplayName(currentLeader)}
            person={currentLeader}
            onPress={
              members.data?.length ? () => setLeaderPicker(true) : undefined
            }
          />
        </SettingsPanel>
      )}
      {ministryDetail && (
        <View style={styles.ministrySort}>
          <View style={styles.sortTabs}>
            <SortTabs
              options={sortOptions}
              value={sort.order}
              onChange={order =>
                setSort(current =>
                  current.order === order ? current : {order, direction: 'ASC'},
                )
              }
            />
          </View>
          <V2Order
            label={t(`settings.sortFields.${sort.order}`)}
            ascending={sort.direction === 'ASC'}
            onPress={() =>
              setSort(current => ({
                ...current,
                direction: current.direction === 'ASC' ? 'DESC' : 'ASC',
              }))
            }
          />
        </View>
      )}
      {!ministryDetail && !!members.data?.length && (
        <View style={styles.memberSort}>{sortAction}</View>
      )}
      <SettingsState {...members} people empty={!members.data?.length}>
        <SettingsPanel>
          {members.data?.map(item => {
            const details = [
              item.group?.name === CONCEALED_MEMBER_VALUE
                ? undefined
                : item.group?.name,
              formatMemberPhone(item.mobilePhone),
            ];
            return (
              <SettingsRow
                key={item.id}
                title={getMemberDisplayName(item)}
                detail={details}
                person={item}
                avatarSize={control.touch}
                onPress={() => setMemberDetail(item)}
              />
            );
          })}
        </SettingsPanel>
      </SettingsState>
      {name !== undefined && (
        <SettingsEdit
          successMessage={t('toast.saved')}
          title={t(action === 'child' ? 'settings.addChild' : 'domain.edit')}
          close={() => {
            setName(undefined);
            closeAction();
          }}
          disabled={
            !name.trim() || (action === 'child' && depth + 1 >= maxGroupDepth)
          }
          save={async () => {
            if (action === 'child' && kind === 'group')
              await management.createOrganization(
                churchId,
                kind,
                name.trim(),
                id,
              );
            else {
              const previous = record;
              if (previous) object.update({...previous, name: name.trim()});
              try {
                await management.write(
                  churchId,
                  'patch',
                  `${objectPath}/name`,
                  {name: name.trim()},
                );
              } catch (error) {
                if (previous) object.update(previous);
                throw error;
              }
            }
            changed();
          }}>
          <SettingsField
            label={t('domain.name')}
            value={name}
            onChange={setName}
          />
          {action !== 'child' &&
            !record?.membersCount &&
            !members.loading &&
            !members.error &&
            !members.data?.length && (
              <SettingsRow
                title={t('domain.delete')}
                destructive
                onPress={() => {
                  setName(undefined);
                  setAction('delete');
                }}
              />
            )}
        </SettingsEdit>
      )}
      {action === 'delete' && (
        <SettingsEdit
          presentation="destructiveDialog"
          title={t('domain.delete')}
          close={closeAction}
          successMessage={t('toast.deleted')}
          label={t('common.confirm')}
          save={async () => {
            await management.write(churchId, 'delete', objectPath);
            onChange();
            back();
          }}>
          <MainText fontSize={typography.body}>
            {t('settings.confirmChange')}
          </MainText>
        </SettingsEdit>
      )}
      {leaderPicker && kind !== 'officer' && (
        <MemberPicker
          visible
          fullScreen
          mode="single"
          candidates={members.data ?? []}
          initialSelected={currentLeader ? [currentLeader] : []}
          title={t('settings.selectLeader')}
          onClose={() => setLeaderPicker(false)}
          confirmErrorMessage={error => getLeaderSaveError(error, t)}
          onConfirm={async ([person]) => {
            if (
              !person ||
              String(person.id) ===
                String(record?.leaderMemberId ?? currentLeader?.id)
            )
              return;
            await management.setOrganizationLeader(
              churchId,
              kind,
              id,
              person.id,
              getDateStringFromDate(new Date()),
            );
            showToast(t('toast.saved'));
            if (record) {
              object.update({
                ...record,
                leaderMemberId: person.id,
                leaderMember: person,
              });
            }
          }}
        />
      )}
      {memberPicker && (
        <MemberPicker
          visible
          churchId={churchId}
          mode="multi"
          onClose={() => setMemberPicker(false)}
          onConfirm={items => {
            if (items.length) {
              setPicked(items);
              setAction('add');
            }
          }}
        />
      )}
      {action === 'add' && (
        <SettingsEdit
          title={t(
            ministryDetail
              ? 'settings.addMinistryMember'
              : 'settings.addMember',
          )}
          close={closeAction}
          successMessage={t('toast.saved')}
          disabled={!date || !picked.length}
          save={async () => {
            const startDate = getDateStringFromDate(date!);
            const payload =
              kind === 'ministry'
                ? {
                    startDate,
                    members: picked.map(person => ({
                      memberId: person.id,
                      ministryId: ministry || undefined,
                    })),
                  }
                : {startDate, memberIds: picked.map(person => person.id)};
            await management.write(churchId, 'patch', memberPath, payload);
            changed();
          }}>
          <PeopleLabels people={picked} />
          <Field label={t('settings.startDate')}>
            <DateField
              fieldLabel={t('settings.startDate')}
              mode="date"
              value={date}
              onChange={setDate}
            />
          </Field>
          {kind === 'ministry' && (
            <SelectField
              inline
              label={t('settings.services')}
              value={ministry}
              options={serviceOptions}
              onChange={setMinistry}
            />
          )}
        </SettingsEdit>
      )}
      {action === 'sort' && (
        <SettingsEdit
          title={t('domain.sort')}
          close={closeAction}
          save={async () => setSort(sortDraft)}>
          <SelectField
            label={t('domain.sort')}
            inline
            value={sortDraft.order}
            options={sortOptions}
            onChange={order => setSortDraft({...sortDraft, order})}
          />
          <SelectField
            label={t('domain.sortDirection')}
            inline
            value={sortDraft.direction}
            options={[
              {value: 'ASC', label: t('domain.ascending')},
              {value: 'DESC', label: t('domain.descending')},
            ]}
            onChange={direction => setSortDraft({...sortDraft, direction})}
          />
        </SettingsEdit>
      )}
      {service && (
        <SettingsEdit
          title={
            deleteService
              ? t('domain.delete')
              : service.id
              ? ''
              : t('settings.addService')
          }
          close={() => {
            setService(undefined);
            setDeleteService(false);
            setServicePicker(false);
            setServicePeople([]);
          }}
          label={deleteService ? t('domain.delete') : undefined}
          successMessage={t(deleteService ? 'toast.deleted' : 'toast.saved')}
          disabled={!deleteService && !service.name.trim()}
          onDelete={
            service.id && !deleteService
              ? () => setDeleteService(true)
              : undefined
          }
          save={async () => {
            const servicePath = `${objectPath}/ministries`;
            const serviceName = service.name.trim();
            if (deleteService) {
              await management.write(
                churchId,
                'delete',
                `${servicePath}/${service.id}`,
              );
            } else if (!service.id) {
              await management.write(churchId, 'post', servicePath, {
                name: serviceName,
              });
            } else {
              if (
                services.data?.find(item => String(item.id) === service.id)
                  ?.name !== serviceName
              ) {
                await management.write(
                  churchId,
                  'patch',
                  `${servicePath}/${service.id}`,
                  {name: serviceName},
                );
                services.reload();
              }
              try {
                for (const person of servicePeople) {
                  await management.write(
                    churchId,
                    'patch',
                    `${servicePath}/${service.id}/members`,
                    {memberId: person.id},
                  );
                  setServicePeople(previous =>
                    previous.filter(item => item.id !== person.id),
                  );
                }
              } finally {
                if (servicePeople.length) members.reload();
              }
              return;
            }
            services.reload();
            members.reload();
          }}>
          {deleteService ? (
            <MainText fontSize={typography.body}>
              {t('settings.confirmChange')}
            </MainText>
          ) : (
            <>
              <SettingsField
                label={t('domain.name')}
                value={service.name}
                onChange={value => setService({...service, name: value})}
              />
              {service.id && (
                <>
                  <View style={styles.sectionHeading}>
                    <SettingsSectionTitle>
                      {t('settings.members')}
                    </SettingsSectionTitle>
                    <SettingsInlineAction
                      icon="add"
                      label={t('settings.assignServiceMembers')}
                      onPress={() => setServicePicker(true)}
                    />
                  </View>
                  <PeopleLabels
                    people={[
                      ...assignedServicePeople,
                      ...servicePeople.filter(
                        person => !assignedServiceIds.has(String(person.id)),
                      ),
                    ]}
                  />
                  {servicePicker && (
                    <MemberPicker
                      visible
                      fullScreen
                      mode="multi"
                      candidates={(members.data ?? []).filter(
                        person => !assignedServiceIds.has(String(person.id)),
                      )}
                      initialSelected={servicePeople}
                      title={t('settings.assignServiceMembers')}
                      onClose={() => setServicePicker(false)}
                      onConfirm={setServicePeople}
                    />
                  )}
                </>
              )}
            </>
          )}
        </SettingsEdit>
      )}
      {memberDetail && (
        <SettingsEdit
          title={getMemberDisplayName(memberDetail)}
          close={() => {
            setMemberDetail(undefined);
            setMemberService(undefined);
          }}
          save={async () => {
            if (memberService)
              await management.write(
                churchId,
                memberService.remove ? 'delete' : 'patch',
                `${objectPath}/ministries/${memberService.id}/members`,
                {memberId: memberDetail.id},
              );
            members.reload();
          }}>
          <PeopleLabels people={[memberDetail]} />
          <SettingsRow
            title={t('domain.phone')}
            detail={formatMemberPhone(memberDetail.mobilePhone)}
          />
          <SettingsRow
            title={t('domain.group')}
            detail={memberDetail.group?.name || ''}
          />
          <SettingsRow
            title={t('domain.officer')}
            detail={memberDetail.officer?.name || ''}
          />
          {!!memberDetail.ministries?.length && (
            <SettingsRow
              title={t('settings.services')}
              detail={memberDetail.ministries.map(item => item.name).join(', ')}
            />
          )}
          {kind === 'ministry' && !aggregate && (
            <SelectField
              label={t('settings.services')}
              inline
              value={memberService?.id || ''}
              options={serviceOptions.filter(option => option.value)}
              onChange={value =>
                setMemberService({
                  id: value,
                  remove:
                    memberDetail.ministries?.some(
                      item => String(item.id) === value,
                    ) ?? false,
                })
              }
            />
          )}
          {memberService && (
            <MainText>
              {t(
                memberService.remove
                  ? 'settings.removeServiceAssignment'
                  : 'settings.addServiceAssignment',
              )}
            </MainText>
          )}
        </SettingsEdit>
      )}
    </SettingsFrame>
  );
}
const styles = StyleSheet.create({
  viewport: {flex: 1},
  dragPreview: {
    position: 'absolute',
    zIndex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radius.control,
    borderColor: colors.accentText,
    borderWidth: StyleSheet.hairlineWidth,
    backgroundColor: colors.surface,
  },
  previewName: {flex: 1, minWidth: 0},
  memberHeading: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    gap: spacing.sm,
  },
  memberSort: {alignItems: 'flex-end'},
  ministrySort: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.xs,
  },
  sortTabs: {flex: 1, minWidth: 0},
  sectionHeading: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  handle: {
    width: control.touch,
    minHeight: control.touch,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

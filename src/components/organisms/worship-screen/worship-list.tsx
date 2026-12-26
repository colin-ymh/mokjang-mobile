import {useCallback, useEffect, useMemo, useState} from 'react';
import {ActivityIndicator, FlatList, StyleSheet, View} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {useSelector} from 'react-redux';
import {useTranslation} from 'react-i18next';
import ScreenLayout, {
  PageHeader,
} from '../../atoms/common/layout/screen-layout';
import {RecordRow} from '../../atoms/common/layout/domain-elements';
import {colors} from '../../../constants/style/tokens';

import {RootState} from '../../../redux/store';
import {WorshipApi} from '../../../api/worship/worship.api';
import {Worship} from '../../../models/worship/worship';
import {MainText} from '../../atoms/common/text/main-text';
import {GRAY, MAIN, WHITE} from '../../../constants/style/color';
import {
  ATTENDANCE_STACK,
  AttendanceStackParams,
} from '../../../constants/navigator/navigator';
import {showErrorAlert} from '../../../utils/error-handler';

const TAKE = 20;

const WorshipList = () => {
  const {t} = useTranslation();
  const navigation =
    useNavigation<NativeStackNavigationProp<AttendanceStackParams>>();
  const worshipApi = useMemo(() => new WorshipApi(), []);
  const churchId = useSelector(
    (state: RootState) => state.user.user.churchUser?.[0]?.churchId,
  );

  const [worships, setWorships] = useState<Worship[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(false);

  const load = useCallback(
    async (opts: {reset?: boolean} = {}) => {
      if (!churchId || loading) return;
      const {reset = false} = opts;
      if (!reset && !hasMore) return;
      const nextPage = reset ? 1 : page + 1;

      setLoading(true);
      try {
        const res = await worshipApi.getWorships({
          churchId,
          page: nextPage,
          take: TAKE,
        });
        const data: Worship[] = res.data.data ?? [];
        setWorships(prev => (reset ? data : [...prev, ...data]));
        setPage(nextPage);
        setHasMore(data.length === TAKE);
      } catch (e) {
        showErrorAlert(e);
      } finally {
        setLoading(false);
      }
    },
    [churchId, hasMore, loading, page, worshipApi],
  );

  useEffect(() => {
    load({reset: true});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [churchId]);

  const onPressWorship = (worship: Worship) => {
    navigation.navigate(ATTENDANCE_STACK.OVERVIEW.NAME, {
      worshipId: worship.id,
      worshipTitle: worship.title,
      worshipDay: worship.worshipDay,
      repeatPeriod: worship.repeatPeriod,
    });
  };

  return (
    <ScreenLayout header={<PageHeader title={t('domain.attendance')} />}>
      <MainText color={colors.muted}>{t('domain.worshipIntro')}</MainText>

      <FlatList
        data={worships}
        keyExtractor={item => item.id}
        renderItem={({item}) => (
          <RecordRow onPress={() => onPressWorship(item)}>
            <MainText fontSize={16} fontWeight={600} color={GRAY.EXTRA_DARK}>
              {item.title}
            </MainText>
            {item.description && (
              <MainText color={colors.muted}>{item.description}</MainText>
            )}
            <MainText fontSize={13} color={GRAY.SEMI_DARK}>
              {t(`domain.weekdays.${item.worshipDay}`)} · {t('domain.group')}
            </MainText>
          </RecordRow>
        )}
        onEndReachedThreshold={0.4}
        onEndReached={() => load()}
        ListEmptyComponent={
          !loading ? (
            <View style={styles.empty}>
              <MainText color={GRAY.DEFAULT}>목록이 비어있습니다.</MainText>
            </View>
          ) : null
        }
        ListFooterComponent={
          loading ? (
            <ActivityIndicator style={styles.footer} color={MAIN.DEFAULT} />
          ) : null
        }
      />
    </ScreenLayout>
  );
};

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: WHITE},
  header: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  card: {
    gap: 4,
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: GRAY.LIGHT,
  },
  cardPressed: {backgroundColor: GRAY.BACKGROUND},
  empty: {alignItems: 'center', paddingTop: 60},
  footer: {paddingVertical: 20},
});

export default WorshipList;

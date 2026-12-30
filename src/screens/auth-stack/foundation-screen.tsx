import {useState} from 'react';
import {View, StyleSheet} from 'react-native';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import {AUTH_STACK, AuthStackParams} from '../../constants/navigator/navigator';
import ScreenLayout, {
  PageHeader,
} from '../../components/atoms/common/layout/screen-layout';
import Button from '../../components/atoms/common/button/button';
import V2IconButton from '../../components/atoms/common/button/v2-icon-button';
import {v2SectionStyles} from '../../components/atoms/common/layout/v2-section';
import BorderInput from '../../components/atoms/common/input/border-input';
import SelectField from '../../components/atoms/common/input/select-field';
import DateField from '../../components/atoms/common/date-field/date-field';
import CheckButton from '../../components/atoms/common/button/check-button';
import SectionTabs from '../../components/atoms/common/tabs/section-tabs';
import ScreenState from '../../components/atoms/common/state/screen-state';
import BottomSheet from '../../components/atoms/common/popup/bottom-sheet';
import {MainText} from '../../components/atoms/common/text/main-text';
import {colors, spacing} from '../../constants/style/tokens';

const options = [
  {value: 'a', label: '선택 A'},
  {value: 'b', label: '길이가 긴 선택 항목 B'},
] as const;
const states = [
  {value: 'loading', label: '로딩'},
  {value: 'empty', label: '빈 화면'},
  {value: 'error', label: '오류'},
] as const;
export default function FoundationScreen({
  navigation,
}: NativeStackScreenProps<AuthStackParams, typeof AUTH_STACK.FOUNDATION.NAME>) {
  const [text, setText] = useState('');
  const [selected, setSelected] = useState<'a' | 'b'>('a');
  const [date, setDate] = useState(new Date());
  const [checked, setChecked] = useState(false);
  const [state, setState] = useState<'loading' | 'empty' | 'error'>('empty');
  const [sheet, setSheet] = useState(false);
  return (
    <ScreenLayout
      scroll
      grouped
      edges={['top', 'left', 'right', 'bottom']}
      header={
        <PageHeader title="공통 UI 검증" onBack={() => navigation.goBack()} />
      }
      footer={<Button text="하단 액션" onPress={() => setSheet(true)} />}>
      <View style={[v2SectionStyles.panel, v2SectionStyles.inset]}>
        <MainText fontSize={18} fontWeight={700}>
          V2 버튼
        </MainText>
        <View style={styles.row}>
          <V2IconButton
            icon="back"
            label="뒤로"
            onPress={() => navigation.goBack()}
          />
          <V2IconButton
            icon="filter"
            label="필터"
            onPress={() => setSheet(true)}
          />
          <V2IconButton
            icon="check"
            label="확인"
            onPress={() => setSheet(true)}
            emphasis
          />
          <V2IconButton
            icon="check"
            label="출석"
            onPress={() => setChecked(true)}
            status="present"
            selected={checked}
          />
          <V2IconButton
            icon="close"
            label="결석"
            onPress={() => setChecked(false)}
            status="absent"
            selected={!checked}
          />
        </View>
      </View>
      <MainText fontSize={18} fontWeight={600}>
        입력 요소
      </MainText>
      <BorderInput
        accessibilityLabel="검색"
        placeholder="검색어 입력"
        value={text}
        onChangeText={setText}
      />
      <SelectField
        appearance="grouped"
        label="그룹"
        options={options}
        value={selected}
        onChange={setSelected}
      />
      <View style={styles.row}>
        <View style={styles.cell}>
          <DateField mode="date" value={date} onChange={setDate} />
        </View>
        <View style={styles.cell}>
          <DateField mode="time" value={date} onChange={setDate} />
        </View>
      </View>
      <View style={styles.row}>
        <CheckButton
          accessibilityLabel="선택 항목"
          value={checked}
          onChange={setChecked}
        />
        <MainText>선택 항목</MainText>
      </View>
      <MainText fontSize={18} fontWeight={600}>
        버튼
      </MainText>
      <Button text="기본" onPress={() => setSheet(true)} />
      <Button text="보조" variant="secondary" onPress={() => setSheet(true)} />
      <Button
        text="삭제"
        variant="destructive"
        onPress={() => setSheet(true)}
      />
      <Button text="비활성" disabled />
      <Button text="저장 중" loading />
      <MainText fontSize={18} fontWeight={600}>
        탭 및 상태
      </MainText>
      <SectionTabs options={states} value={state} onChange={setState} />
      <ScreenState kind={state} onRetry={() => setState('empty')} />
      <BottomSheet
        visible={sheet}
        presentation="v2"
        confirm={{label: '확인', onPress: () => setSheet(false)}}
        title="공통 바텀시트"
        onClose={() => setSheet(false)}>
        <MainText color={colors.muted}>선택 및 액션 영역</MainText>
      </BottomSheet>
    </ScreenLayout>
  );
}
const styles = StyleSheet.create({
  row: {flexDirection: 'row', gap: spacing.md, alignItems: 'center'},
  cell: {flex: 1, minWidth: 0},
});

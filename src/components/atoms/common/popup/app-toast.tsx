import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Platform,
  StyleSheet,
  View,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {
  colors,
  control,
  feedback,
  radius,
  spacing,
  typography,
} from '../../../../constants/style/tokens';
import {V2Icon} from '../button/v2-icon-button';
import {MainText} from '../text/main-text';

type ToastTone = 'success' | 'error';
type Notice = {text: string; tone: ToastTone};

const ToastActions = createContext({
  show: (_text: string, _tone?: ToastTone) => {},
  register:
    (_id: string): (() => void) =>
    () => {},
});
const ToastDisplay = createContext<{
  notice?: Notice;
  activeHost?: string;
  closing?: boolean;
}>({});
const toastDuration = {success: 2800, error: 4500} as const;
const enterDuration = 240;
const closeDuration = 220;

export function AppToastProvider({children}: {children: ReactNode}) {
  const [notice, setNotice] = useState<Notice>();
  const [closing, setClosing] = useState(false);
  const [hosts, setHosts] = useState<string[]>([]);
  const show = useCallback((text: string, tone: ToastTone = 'success') => {
    setClosing(false);
    setNotice({text, tone});
    if (Platform.OS === 'ios') AccessibilityInfo.announceForAccessibility(text);
  }, []);
  const register = useCallback((id: string) => {
    setHosts(current => [...current, id]);
    return () => setHosts(current => current.filter(host => host !== id));
  }, []);
  useEffect(() => {
    if (!notice) return;
    const duration = toastDuration[notice.tone];
    const exit = setTimeout(() => setClosing(true), duration - closeDuration);
    const dismiss = setTimeout(() => setNotice(undefined), duration);
    return () => {
      clearTimeout(exit);
      clearTimeout(dismiss);
    };
  }, [notice]);
  const actions = useMemo(() => ({show, register}), [show, register]);
  return (
    <ToastActions.Provider value={actions}>
      <ToastDisplay.Provider
        value={{notice, closing, activeHost: hosts[hosts.length - 1]}}>
        {children}
      </ToastDisplay.Provider>
    </ToastActions.Provider>
  );
}

export function useAppToast() {
  return useContext(ToastActions).show;
}

export function AppToastHost({modal = false}: {modal?: boolean}) {
  const id = useId();
  const {register} = useContext(ToastActions);
  const {notice, closing = false, activeHost} = useContext(ToastDisplay);
  const {top} = useSafeAreaInsets();
  useEffect(() => {
    if (modal) return register(id);
  }, [id, modal, register]);
  if (!notice || activeHost !== (modal ? id : undefined)) return null;
  return (
    <View
      pointerEvents="none"
      style={[styles.wrap, {top: top + control.touch + spacing.md}]}>
      <ToastBanner notice={notice} closing={closing} />
    </View>
  );
}

function ToastBanner({notice, closing}: {notice: Notice; closing: boolean}) {
  const progress = useRef(new Animated.Value(0)).current;
  const [reducedMotion, setReducedMotion] = useState(false);
  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then(value => {
        if (active) setReducedMotion(value);
      })
      .catch(() => {});
    const subscription = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      setReducedMotion,
    );
    return () => {
      active = false;
      subscription.remove();
    };
  }, []);
  useEffect(() => {
    progress.setValue(reducedMotion ? 1 : 0);
  }, [notice, progress, reducedMotion]);
  useEffect(() => {
    if (reducedMotion) return;
    const animation = Animated.timing(progress, {
      toValue: closing ? 0 : 1,
      duration: closing ? closeDuration : enterDuration,
      easing: closing ? Easing.inOut(Easing.cubic) : Easing.out(Easing.cubic),
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [closing, notice, progress, reducedMotion]);

  const error = notice.tone === 'error';
  const palette = feedback[notice.tone];
  return (
    <Animated.View
      accessibilityLiveRegion={error ? 'assertive' : 'polite'}
      style={[
        styles.banner,
        {backgroundColor: palette.background, borderColor: palette.border},
        {
          opacity: progress,
          transform: [
            {
              translateY: progress.interpolate({
                inputRange: [0, 1],
                outputRange: [-spacing.xxl, 0],
              }),
            },
          ],
        },
      ]}>
      <V2Icon name={error ? 'close' : 'check'} size={18} color={palette.icon} />
      <MainText
        color={colors.text}
        fontSize={typography.secondary}
        style={styles.text}>
        {notice.text}
      </MainText>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: spacing.page,
    right: spacing.page,
    alignItems: 'center',
    zIndex: 100,
  },
  banner: {
    width: '100%',
    maxWidth: 440,
    minHeight: control.height,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radius.panel,
    borderWidth: StyleSheet.hairlineWidth,
  },
  text: {flex: 1},
});

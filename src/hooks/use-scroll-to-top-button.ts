import {useEffect, useRef, useState} from 'react';
import type {NativeScrollEvent, NativeSyntheticEvent} from 'react-native';

const idleDelay = 1500;

export default function useScrollToTopButton(onTop: () => void) {
  const [visible, setVisible] = useState(false);
  const timeout = useRef<ReturnType<typeof setTimeout>>(0);

  useEffect(() => () => clearTimeout(timeout.current), []);

  const onScroll = ({nativeEvent}: NativeSyntheticEvent<NativeScrollEvent>) => {
    clearTimeout(timeout.current);
    const awayFromTop =
      nativeEvent.contentOffset.y > nativeEvent.layoutMeasurement.height / 2;
    setVisible(awayFromTop);
    if (awayFromTop) {
      timeout.current = setTimeout(() => setVisible(false), idleDelay);
    }
  };
  const onPress = () => {
    clearTimeout(timeout.current);
    setVisible(false);
    onTop();
  };

  return {onScroll, visible, onPress};
}

import {forwardRef, useMemo, useState} from 'react';
import {StyleSheet, TextInput, TextInputProps, TextStyle} from 'react-native';

import {
  control,
  radius,
  spacing,
  typography,
} from '../../../../constants/style/tokens';
import {BLACK, GRAY, MAIN, WHITE} from '../../../../constants/style/color';
import {BLANK} from '../../../../constants/common';

/**
 * RN TextInput에 맞춘 Props
 */
type BorderInputProps = TextInputProps & {
  readOnly?: boolean;
  borderColor?: string;
  height?: number;
  width?: number;
  backgroundColor?: string;
  editable?: boolean;
  value?: string;
};

/**
 * React Native에서 forwardRef로 TextInput 참조
 * - styled-components 제거
 * - pointerEvents는 style이 아니라 props로 처리
 */
const BorderInput = forwardRef<TextInput, BorderInputProps>(
  (
    {
      readOnly = false,
      borderColor = GRAY.LIGHT,
      value = BLANK,
      height,
      width,
      editable = true,
      onFocus,
      onBlur,
      backgroundColor = WHITE,
      style,
      ...props
    },
    ref,
  ) => {
    const [focused, setFocused] = useState(false);
    const canEdit = editable && !readOnly;
    const inputStyle = useMemo<TextStyle>(() => {
      return {
        width: width ?? '100%',
        height,
        borderColor: focused ? MAIN.DEFAULT : borderColor,
        backgroundColor: canEdit ? backgroundColor : GRAY.BACKGROUND,
      };
    }, [width, height, borderColor, canEdit, backgroundColor, focused]);

    return (
      <TextInput
        ref={ref}
        value={value}
        editable={canEdit}
        accessibilityState={{disabled: !canEdit}}
        placeholderTextColor={GRAY.DARK}
        onFocus={event => {
          setFocused(true);
          onFocus?.(event);
        }}
        onBlur={event => {
          setFocused(false);
          onBlur?.(event);
        }}
        style={[styles.input, inputStyle, style]}
        {...props}
      />
    );
  },
);

BorderInput.displayName = 'BorderInput';

export default BorderInput;

const styles = StyleSheet.create({
  input: {
    minHeight: control.height,
    fontSize: typography.body,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderRadius: radius.control,
    color: BLACK,
  },
});

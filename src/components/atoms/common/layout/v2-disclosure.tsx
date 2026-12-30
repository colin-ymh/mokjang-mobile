import {ReactNode, useContext, useRef, useState} from 'react';
import {Pressable, StyleSheet, View} from 'react-native';
import {colors, control, spacing} from '../../../../constants/style/tokens';
import {V2Icon} from '../button/v2-icon-button';
import {MainText} from '../text/main-text';
import {ScrollRevealContext} from './screen-layout';
import {v2SectionStyles} from './v2-section';

export default function V2Disclosure({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const reveal = useContext(ScrollRevealContext);
  const panel = useRef<View>(null);
  const pendingReveal = useRef(false);

  return (
    <View ref={panel} collapsable={false} style={v2SectionStyles.panel}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{expanded: open}}
        onPress={() => {
          pendingReveal.current = !open;
          setOpen(!open);
        }}
        style={styles.trigger}>
        <MainText fontWeight={600} style={styles.title}>
          {title}
        </MainText>
        <V2Icon name={open ? 'up' : 'down'} size={16} color={colors.muted} />
      </Pressable>
      {open && (
        <View
          onLayout={() => {
            if (pendingReveal.current && panel.current) {
              pendingReveal.current = false;
              reveal?.(panel.current);
            }
          }}
          style={v2SectionStyles.inset}>
          {children}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  trigger: {
    minHeight: control.touch,
    padding: spacing.lg,
    flexDirection: 'row',
    gap: spacing.md,
    alignItems: 'center',
  },
  title: {flex: 1},
});

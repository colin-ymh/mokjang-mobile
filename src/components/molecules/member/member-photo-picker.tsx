import {useMemo, useState} from 'react';
import {StyleSheet, View} from 'react-native';
import WebView, {WebViewMessageEvent} from '@dr.pogodin/react-native-webview';
import {useTranslation} from 'react-i18next';
import {
  maxPhotoDataLength,
  photoDataPrefix,
} from '../../../api/member/upload-member-photo';
import {
  colors,
  control,
  radius,
  spacing,
} from '../../../constants/style/tokens';
import {MainText} from '../../atoms/common/text/main-text';

function photoInputHtml(label: string, language: 'ko' | 'en') {
  const safeLabel = label
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/"/g, '&quot;');
  return `<!doctype html><html lang="${language}"><head>
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src blob:; style-src 'unsafe-inline'; script-src 'unsafe-inline'">
    <style>
      * { box-sizing: border-box; } body { margin: 0; }
      label { position:relative; display:flex; align-items:center; justify-content:center;
        height:${control.touch}px; border:1px solid ${colors.border}; border-radius:${radius.control}px;
        color:${colors.accentText}; background:${colors.surface}; font:600 14px system-ui; }
      input { position:absolute; inset:0; opacity:0; width:100%; height:100%; }
    </style></head><body>
    <label>${safeLabel}<input id="photo" type="file" accept="image/*" aria-label="${safeLabel}"></label>
    <script>
      const input = document.getElementById('photo');
      const send = data => window.ReactNativeWebView.postMessage(data);
      input.onchange = async () => {
        const file = input.files[0];
        input.value = '';
        if (!file) return;
        if (!file.type.startsWith('image/') || file.size > 20 * 1024 * 1024) {
          send('invalid');
          return;
        }
        const url = URL.createObjectURL(file);
        try {
          const photo = new Image();
          await new Promise((resolve, reject) => {
            photo.onload = resolve;
            photo.onerror = reject;
            photo.src = url;
          });
          const scale = Math.min(1, 768 / Math.max(photo.naturalWidth, photo.naturalHeight));
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(photo.naturalWidth * scale));
          canvas.height = Math.max(1, Math.round(photo.naturalHeight * scale));
          const context = canvas.getContext('2d');
          context.fillStyle = '#fff';
          context.fillRect(0, 0, canvas.width, canvas.height);
          context.drawImage(photo, 0, 0, canvas.width, canvas.height);
          send(canvas.toDataURL('image/jpeg', 0.84));
        } catch {
          send('invalid');
        } finally {
          URL.revokeObjectURL(url);
        }
      };
    </script></body></html>`;
}

export default function MemberPhotoPicker({
  hasPhoto,
  disabled,
  onSelect,
}: {
  hasPhoto: boolean;
  disabled: boolean;
  onSelect: (photo: string) => void;
}) {
  const {t, i18n} = useTranslation();
  const language =
    (i18n.resolvedLanguage ?? i18n.language)?.split('-')[0] === 'en'
      ? 'en'
      : 'ko';
  const label = t(hasPhoto ? 'domain.changePhoto' : 'domain.selectPhoto');
  const source = useMemo(
    () => ({html: photoInputHtml(label, language)}),
    [label, language],
  );
  const [invalid, setInvalid] = useState(false);
  const onMessage = ({nativeEvent}: WebViewMessageEvent) => {
    if (disabled) return;
    const image = nativeEvent.data;
    if (
      !image.startsWith(photoDataPrefix) ||
      image.length > maxPhotoDataLength
    ) {
      setInvalid(true);
      return;
    }
    setInvalid(false);
    onSelect(image);
  };
  return (
    <View style={styles.container}>
      <View pointerEvents={disabled ? 'none' : 'auto'} style={styles.input}>
        <WebView
          source={source}
          originWhitelist={['about:blank']}
          onShouldStartLoadWithRequest={(request: {url: string}) =>
            request.url === 'about:blank'
          }
          onMessage={onMessage}
          scrollEnabled={false}
          setSupportMultipleWindows={false}
          bounces={false}
          style={styles.web}
        />
      </View>
      {invalid && (
        <MainText accessibilityLiveRegion="polite" color={colors.danger}>
          {t('domain.photoReadFailed')}
        </MainText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {gap: spacing.sm},
  input: {height: control.touch},
  web: {backgroundColor: 'transparent'},
});

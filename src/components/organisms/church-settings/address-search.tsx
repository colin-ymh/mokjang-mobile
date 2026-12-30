import {useEffect, useState} from 'react';
import {StyleSheet, View} from 'react-native';
import WebView, {WebViewMessageEvent} from '@dr.pogodin/react-native-webview';
import {useTranslation} from 'react-i18next';
import {Skeleton, SkeletonBlock} from '../../atoms/common/state/skeleton';
import ScreenState from '../../atoms/common/state/screen-state';
import {colors, control, spacing} from '../../../constants/style/tokens';

const postcodeOrigin = 'https://postcode.map.kakao.com';
const postcode = {
  baseUrl: postcodeOrigin,
  html: `<!doctype html><html lang="ko"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<style>html,body,#search{margin:0;width:100%;height:100%;}</style>
<script>function report(type,data){window.ReactNativeWebView.postMessage(JSON.stringify({type,data}));}</script>
<script src="https://t1.kakaocdn.net/mapjsapi/bundle/postcode/prod/postcode.v2.js" onerror="report('error')"></script>
</head><body><div id="search"></div><script>
try {
  new kakao.Postcode({
    width: '100%',
    height: '100%',
    hideMapBtn: true,
    oncomplete: function(data) {
      report('address', {
        roadAddress:data.roadAddress,
        autoRoadAddress:data.autoRoadAddress,
        bname:data.bname,
        buildingName:data.buildingName,
        apartment:data.apartment
      });
    }
  }).embed(document.getElementById('search'), {autoClose: false});
  var frame = document.querySelector('#search iframe');
  if (frame) frame.addEventListener('load', function(){report('ready');}, {once:true});
  else report('error');
} catch (error) {report('error');}
</script></body></html>`,
};

function clean(value: unknown) {
  return typeof value === 'string' &&
    !/[<>\r\n]/.test(value) &&
    value.length <= 200
    ? value.trim()
    : '';
}

export function formatPostcodeAddress(data: unknown): string {
  if (!data || typeof data !== 'object') return '';
  const item = data as Record<string, unknown>;
  const road = clean(item.roadAddress) || clean(item.autoRoadAddress);
  if (!road) return '';
  const district = clean(item.bname);
  const extra = [
    /[동로가]$/.test(district) ? district : '',
    item.apartment === 'Y' ? clean(item.buildingName) : '',
  ]
    .filter(Boolean)
    .join(', ');
  const address = extra ? `${road} (${extra})` : road;
  return address.length <= 200 ? address : '';
}

export default function AddressSearch({
  onSelect,
}: {
  onSelect: (address: string) => void;
}) {
  const {t} = useTranslation();
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<'loading' | 'ready' | 'error' | 'noRoad'>(
    'loading',
  );
  useEffect(() => {
    if (state !== 'loading') return;
    const timer = setTimeout(() => setState('error'), 16000);
    return () => clearTimeout(timer);
  }, [attempt, state]);
  const open = ({nativeEvent}: WebViewMessageEvent) => {
    if (nativeEvent.data.length > 4096) return;
    let message: {type?: string; data?: unknown};
    try {
      message = JSON.parse(nativeEvent.data) ?? {};
    } catch {
      return;
    }
    if (message.type === 'ready') setState('ready');
    if (message.type === 'error') setState('error');
    if (message.type === 'address') {
      const address = formatPostcodeAddress(message.data);
      if (address) onSelect(address);
      else setState('noRoad');
    }
  };
  if (state === 'error')
    return (
      <ScreenState
        kind="error"
        message={t('settings.addressSearchFailed')}
        onRetry={() => {
          setAttempt(value => value + 1);
          setState('loading');
        }}
      />
    );
  return (
    <View style={styles.container}>
      {state === 'noRoad' && (
        <ScreenState
          kind="empty"
          message={t('settings.roadAddressUnavailable')}
        />
      )}
      <View style={styles.container}>
        <WebView
          key={attempt}
          source={postcode}
          originWhitelist={['*']}
          onShouldStartLoadWithRequest={({
            url,
            isTopFrame,
          }: {
            url: string;
            isTopFrame: boolean;
          }) => {
            if (
              url === 'about:blank' ||
              url === postcodeOrigin ||
              url === `${postcodeOrigin}/`
            )
              return true;
            return (
              !isTopFrame &&
              /^https:\/\/(postcode\.map\.kakao\.com|postcode\.map\.daum\.net)(?:[/:?#]|$)/.test(
                url,
              )
            );
          }}
          onMessage={open}
          onError={() => setState('error')}
          onHttpError={({nativeEvent}: {nativeEvent: {url: string}}) => {
            if (nativeEvent.url.startsWith(postcodeOrigin)) setState('error');
          }}
          setSupportMultipleWindows={false}
          nestedScrollEnabled
          style={styles.web}
        />
        {state === 'loading' && (
          <View style={styles.loading}>
            <Skeleton>
              <SkeletonBlock height={control.settingsField} />
              <SkeletonBlock width="74%" />
              <SkeletonBlock width="58%" />
            </Skeleton>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {flex: 1, minHeight: 0},
  web: {flex: 1, backgroundColor: colors.surface},
  loading: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: colors.surface,
    padding: spacing.lg,
  },
});

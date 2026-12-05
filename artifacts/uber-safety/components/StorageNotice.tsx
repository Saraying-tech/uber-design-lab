import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { router, usePathname } from 'expo-router';
import { useApp } from '@/context/AppContext';
import { useColors } from '@/hooks/useColors';
import { Btn, F, Press, useInsets } from '@/components/ui';

/** Shared feedback also covers changes remembered while leaving a form. */
export function StorageNotice({ compact = false }: { compact?: boolean }) {
  const { storageStatus: s, retryPersistence } = useApp();
  const c = useColors();
  const path = usePathname();
  const { bottom } = useInsets();
  const busy = s.state === 'saving' || s.state === 'loading';
  if (compact && (!s.failure || path === '/account')) return null;
  const title = s.failure
    ? 'Changes are not saved'
    : s.state === 'saved' ? 'Saved on this device only'
      : s.state === 'loading' ? 'Loading saved data…' : 'Saving on this device…';

  return (
    <View testID={compact ? 'storage-warning' : 'storage-status'} style={[
      st.box, { backgroundColor: s.failure ? c.warningSoft : c.card },
      compact && { paddingBottom: bottom + 8 },
    ]}>
      <Text accessibilityRole={s.failure ? 'alert' : undefined} accessibilityLiveRegion="polite" style={[st.title, { color: c.foreground }]}>
        {title}{compact ? '. Current changes apply only to this session.' : ''}
      </Text>
      {compact ? (
        <Press testID="storage-review" label="Review save status" onPress={() => router.push('/(tabs)/account')}>
          <Text style={[st.body, { color: c.foreground, textDecorationLine: 'underline' }]}>Review save status</Text>
        </Press>
      ) : s.failure ? (
        <>
          <Text style={[st.body, { color: c.foreground }]}>
            Your current settings, authorizations, contact changes, and history apply only to this session. Closing or reloading the app may lose these changes and restore older saved choices.
          </Text>
          <Text style={[st.body, { color: c.foreground }]}>
            {s.failure === 'load'
              ? 'Saved data could not be loaded. Automatic saving is paused to protect it. Retrying restores saved data and discards changes made in this session.'
              : 'Device storage may be blocked or full. Allow local storage or free some space, then retry saving. Nothing is sent to a server.'}
          </Text>
          <Btn testID="storage-retry" label={busy ? 'Retrying…' : s.failure === 'load' ? 'Retry loading saved data' : 'Retry saving'} variant="secondary" disabled={busy} onPress={retryPersistence} />
        </>
      ) : null}
    </View>
  );
}

const st = StyleSheet.create({
  box: { padding: 14, gap: 10, borderRadius: 12 },
  title: { fontFamily: F.s, fontSize: 14, lineHeight: 20 },
  body: { fontFamily: F.r, fontSize: 13, lineHeight: 20 },
});

import React, { useState } from 'react';
import { FlatList, Platform, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';
import { Icon as Feather } from '@/components/Icon';
import { useColors } from '@/hooks/useColors';
import { useApp } from '@/context/AppContext';
import { F, Header, Press, useInsets } from '@/components/ui';
import { useScreenReader } from '@/hooks/useScreenReader';

const QUICK = ["I'm at the curb", 'Please follow the map, thanks', "I'm wearing a dark jacket"];

export default function Chat() {
  const c = useColors();
  const { bottom } = useInsets();
  const { trip, sendChat } = useApp();
  const [text, setText] = useState<string>('');
  const screenReader = useScreenReader();
  const { fontScale } = useWindowDimensions();
  // A visually inverted list leaves web/assistive reading order newest-first.
  // Keep the native touch-chat behavior, but expose chronological messages
  // to assistive technology and browser keyboard users.
  const inverted = Platform.OS !== 'web' && !screenReader;
  const msgs = trip ? (inverted ? [...trip.chat].reverse() : trip.chat) : [];
  const send = (t: string) => { if (!t.trim() || !trip) return; sendChat(t.trim()); setText(''); };

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <Header title={trip?.driver.name ?? 'Driver'} sub="Simulated chat · local replies" />
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }} keyboardVerticalOffset={0}>
        <FlatList
          inverted={inverted}
          accessibilityLabel="Conversation, oldest messages first when using a screen reader"
          style={{ flex: 1, minHeight: 0 }}
          data={msgs}
          keyExtractor={(m) => m.id}
          keyboardDismissMode="interactive"
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ padding: 16, gap: 8 }}
          renderItem={({ item }) => item.from === 'system' ? (
            <Text style={[st.sys, { color: c.mutedForeground }]}>{item.text}</Text>
          ) : (
            <View accessible accessibilityLabel={`${item.from === 'me' ? 'You' : trip?.driver.name ?? 'Driver'}: ${item.text}`} style={[st.b, item.from === 'me' ? { alignSelf: 'flex-end', backgroundColor: c.primary } : { alignSelf: 'flex-start', backgroundColor: c.card }]}>
              <Text style={[st.bt, { color: item.from === 'me' ? c.primaryForeground : c.foreground }]}>{item.text}</Text>
            </View>
          )}
        />
        <ScrollView horizontal style={{ flexGrow: 0, flexShrink: 0 }} contentContainerStyle={st.quick} keyboardShouldPersistTaps="handled" accessibilityLabel="Quick replies">
          {QUICK.map((q, i) => (
            <Press key={q} label={`Send quick reply: ${q}`} testID={`chat-quick-${i}`} disabled={!trip} onPress={() => send(q)} style={[st.qc, { borderColor: c.border }]}>
              <Text style={{ fontFamily: F.m, fontSize: 13, color: c.foreground }}>{q}</Text>
            </Press>
          ))}
        </ScrollView>
        <View style={[st.bar, { paddingBottom: bottom + 8, borderTopColor: c.border }]}>
          <TextInput testID="chat-input" accessibilityLabel="Message" value={text} onChangeText={setText} placeholder={trip ? 'Send a message' : 'No active trip'} editable={!!trip} placeholderTextColor={c.mutedForeground}
            style={[st.in, { minHeight: Math.max(46, 23 * fontScale + 24), backgroundColor: c.card, color: c.foreground }]} onSubmitEditing={() => send(text)} returnKeyType="send" />
          <Press testID="chat-send" label="Send" onPress={() => send(text)} disabled={!trip || !text.trim()} style={[st.send, { backgroundColor: c.primary }]}>
            <Feather accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" name="arrow-up" size={20} color={c.primaryForeground} />
          </Press>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const st = StyleSheet.create({
  sys: { fontFamily: F.r, fontSize: 12, textAlign: 'center', paddingHorizontal: 24, lineHeight: 18 },
  b: { maxWidth: '78%', paddingHorizontal: 14, paddingVertical: 10, borderRadius: 18 },
  bt: { fontFamily: F.r, fontSize: 15, lineHeight: 21 },
  quick: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingVertical: 8 },
  qc: { minHeight: 44, maxWidth: 260, justifyContent: 'center', borderWidth: 1, borderRadius: 24, paddingHorizontal: 12, paddingVertical: 10 },
  bar: { flexDirection: 'row', gap: 10, alignItems: 'center', paddingHorizontal: 16, paddingTop: 10, borderTopWidth: StyleSheet.hairlineWidth },
  in: { flex: 1, minWidth: 0, borderRadius: 23, paddingHorizontal: 16, paddingVertical: 10, fontFamily: F.r, fontSize: 15 },
  send: { minWidth: 44, minHeight: 44, width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
});

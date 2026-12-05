import React, { useState } from 'react';
import { FlatList, StyleSheet, Text, TextInput, View } from 'react-native';
import { Icon as Feather } from '@/components/Icon';
import { router } from 'expo-router';
import { useColors } from '@/hooks/useColors';
import { useApp, Person } from '@/context/AppContext';
import { Avatar, F, Header, Press, tap, useInsets } from '@/components/ui';

export default function Rider() {
  const c = useColors();
  const { bottom } = useInsets();
  const { me, riders, riderId, setRiderId, removeRider, trip } = useApp();
  const [q, setQ] = useState<string>('');
  const locked = !!trip && ['searching', 'pickup', 'onTrip'].includes(trip.phase);
  const data: Person[] = [me, ...riders].filter((p) => !q || p.name.includes(q) || p.phone.includes(q));
  const choose = (id: string) => { tap('medium'); setRiderId(id); router.back(); };

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <Header title="Choose rider" right={
        <Press testID="rider-add" label="Add rider" onPress={() => router.push({ pathname: '/person', params: { kind: 'rider' } })}><Feather name="user-plus" size={22} color={c.foreground} /></Press>
      } />
      <View style={[st.search, { backgroundColor: c.card }]}>
        <Feather name="search" size={18} color={c.foreground} />
        <TextInput testID="rider-search" value={q} onChangeText={setQ} placeholder="Search name or number" placeholderTextColor={c.mutedForeground} style={[st.input, { color: c.foreground }]} />
      </View>
      {locked ? <Text style={[st.note, { color: c.warning }]}>A trip is in progress. Your choice applies to the next ride.</Text> : null}
      <FlatList
        data={data}
        keyExtractor={(p) => p.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: bottom + 20 }}
        ListEmptyComponent={<Text style={[st.note, { color: c.mutedForeground }]}>No matching contacts</Text>}
        renderItem={({ item }) => {
          const sel = item.id === riderId;
          return (
            <Press testID={`rider-${item.id}`} onPress={() => choose(item.id)} style={[st.row, { borderBottomColor: c.border }]}>
              <Avatar name={item.name} />
              <View style={{ flex: 1 }}>
                <Text style={[st.t, { color: c.foreground }]}>{item.id === 'me' ? 'Me' : item.name}</Text>
                <Text style={[st.s, { color: c.mutedForeground }]}>{item.relation ? `${item.relation} · ` : ''}{item.phone}{item.id !== 'me' ? ' · demo' : ''}</Text>
              </View>
              {item.id !== 'me' ? (
                <Press testID={`rider-remove-${item.id}`} label={`Remove ${item.name}`} onPress={() => removeRider(item.id)} style={st.x}><Feather name="trash-2" size={16} color={c.mutedForeground} /></Press>
              ) : null}
              <Feather name={sel ? 'check-circle' : 'circle'} size={22} color={sel ? c.accent : c.border} />
            </Press>
          );
        }}
        ListFooterComponent={
          <Text style={[st.note, { color: c.mutedForeground }]}>When you book for someone else, they decide whether to share the trip. No text is sent in this demo.</Text>
        }
      />
    </View>
  );
}

const st = StyleSheet.create({
  search: { flexDirection: 'row', alignItems: 'center', gap: 10, marginHorizontal: 20, paddingHorizontal: 16, height: 50, borderRadius: 99 },
  input: { flex: 1, fontFamily: F.r, fontSize: 15, height: 50 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14, borderBottomWidth: StyleSheet.hairlineWidth },
  t: { fontFamily: F.s, fontSize: 16 },
  s: { fontFamily: F.r, fontSize: 13, marginTop: 2 },
  x: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  note: { fontFamily: F.r, fontSize: 12, paddingHorizontal: 20, paddingVertical: 14, lineHeight: 18 },
});

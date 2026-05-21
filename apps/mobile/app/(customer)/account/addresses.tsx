import { useState } from 'react';
import { View, Text, Pressable, FlatList, TextInput, StyleSheet, Alert, ActivityIndicator } from 'react-native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { apiFetch } from '../../../src/lib/api';
import { SafeAreaView } from 'react-native-safe-area-context';

interface AddressRecord {
  id: string; label: string; street: string; suburb: string;
  city: string; province: string; postalCode: string; isDefault: boolean;
}

const PROVINCES = [
  { code: 'GP', name: 'Gauteng' }, { code: 'WC', name: 'Western Cape' },
  { code: 'KZN', name: 'KwaZulu-Natal' }, { code: 'EC', name: 'Eastern Cape' },
  { code: 'LP', name: 'Limpopo' }, { code: 'MP', name: 'Mpumalanga' },
  { code: 'NW', name: 'North West' }, { code: 'FS', name: 'Free State' },
  { code: 'NC', name: 'Northern Cape' },
];

export default function AddressesScreen() {
  const qc = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ label: 'Home', street: '', suburb: '', city: '', province: 'GP', postalCode: '' });

  const { data: addresses = [], isLoading } = useQuery({
    queryKey: ['addresses'],
    queryFn: () => apiFetch<AddressRecord[]>('/api/v1/customers/me/addresses'),
  });

  const addMutation = useMutation({
    mutationFn: (data: typeof form) => apiFetch('/api/v1/customers/me/addresses', { method: 'POST', body: JSON.stringify(data) }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['addresses'] }); setShowForm(false); },
    onError: (e: unknown) => Alert.alert('Error', e instanceof Error ? e.message : 'Failed to save'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiFetch(`/api/v1/customers/me/addresses/${id}`, { method: 'DELETE' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['addresses'] }),
  });

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()}><Text style={styles.back}>←</Text></Pressable>
        <Text style={styles.title}>Addresses</Text>
        <Pressable onPress={() => setShowForm(o => !o)}>
          <Text style={styles.addBtn}>{showForm ? 'Cancel' : '+ Add'}</Text>
        </Pressable>
      </View>

      {showForm && (
        <View style={styles.form}>
          <Text style={styles.formTitle}>New Address</Text>
          {(['label', 'street', 'suburb', 'city', 'postalCode'] as const).map(field => (
            <TextInput key={field} style={styles.input}
              placeholder={field.charAt(0).toUpperCase() + field.slice(1)}
              value={form[field]}
              onChangeText={v => setForm(f => ({ ...f, [field]: v }))}
              placeholderTextColor="#9CA3AF"
            />
          ))}
          <View style={styles.provinceRow}>
            {PROVINCES.map(p => (
              <Pressable key={p.code} onPress={() => setForm(f => ({ ...f, province: p.code }))}
                style={[styles.provChip, form.province === p.code && styles.provChipActive]}>
                <Text style={[styles.provChipText, form.province === p.code && styles.provChipTextActive]}>{p.code}</Text>
              </Pressable>
            ))}
          </View>
          <Pressable style={[styles.saveBtn, addMutation.isPending && styles.saveBtnDisabled]}
            onPress={() => addMutation.mutate(form)} disabled={addMutation.isPending}>
            {addMutation.isPending
              ? <ActivityIndicator color="#fff" />
              : <Text style={styles.saveBtnText}>Save Address</Text>
            }
          </Pressable>
        </View>
      )}

      {isLoading ? (
        <ActivityIndicator color="#E94560" style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={addresses}
          keyExtractor={i => i.id}
          contentContainerStyle={{ padding: 16, gap: 10 }}
          ListEmptyComponent={
            <View style={{ alignItems: 'center', paddingTop: 60 }}>
              <Text style={{ fontSize: 40, marginBottom: 10 }}>📍</Text>
              <Text style={{ color: '#6B7280' }}>No addresses saved yet</Text>
            </View>
          }
          renderItem={({ item }) => (
            <View style={styles.addrCard}>
              <View style={styles.addrInfo}>
                <View style={styles.addrLabelRow}>
                  <Text style={styles.addrLabel}>{item.label}</Text>
                  {item.isDefault && <View style={styles.defaultBadge}><Text style={styles.defaultBadgeText}>Default</Text></View>}
                </View>
                <Text style={styles.addrText}>{item.street}</Text>
                {item.suburb && <Text style={styles.addrText}>{item.suburb}</Text>}
                <Text style={styles.addrText}>{item.city}, {item.province} {item.postalCode}</Text>
              </View>
              <Pressable onPress={() => Alert.alert('Delete?', undefined, [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Delete', style: 'destructive', onPress: () => deleteMutation.mutate(item.id) },
              ])}>
                <Text style={styles.deleteBtn}>🗑</Text>
              </Pressable>
            </View>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F9FAFB' },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#1A1A2E', paddingHorizontal: 16, paddingVertical: 14 },
  back: { color: '#fff', fontSize: 22 },
  title: { color: '#fff', fontWeight: '700', fontSize: 16 },
  addBtn: { color: '#E94560', fontWeight: '700' },
  form: { backgroundColor: '#fff', margin: 16, borderRadius: 14, padding: 16, gap: 10 },
  formTitle: { fontWeight: '700', color: '#111827', marginBottom: 4 },
  input: { borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, color: '#111827' },
  provinceRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  provChip: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, borderWidth: 1, borderColor: '#E5E7EB' },
  provChipActive: { backgroundColor: '#E94560', borderColor: '#E94560' },
  provChipText: { fontSize: 11, color: '#374151', fontWeight: '600' },
  provChipTextActive: { color: '#fff' },
  saveBtn: { backgroundColor: '#E94560', borderRadius: 10, paddingVertical: 12, alignItems: 'center' },
  saveBtnDisabled: { opacity: 0.6 },
  saveBtnText: { color: '#fff', fontWeight: '700' },
  addrCard: { backgroundColor: '#fff', borderRadius: 12, padding: 14, flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  addrInfo: { flex: 1 },
  addrLabelRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 },
  addrLabel: { fontWeight: '700', color: '#111827', fontSize: 14 },
  defaultBadge: { backgroundColor: '#FEE2E2', borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2 },
  defaultBadgeText: { color: '#E94560', fontSize: 10, fontWeight: '700' },
  addrText: { fontSize: 13, color: '#6B7280', lineHeight: 20 },
  deleteBtn: { fontSize: 20, padding: 4 },
});

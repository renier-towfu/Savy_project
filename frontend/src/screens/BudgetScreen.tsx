import React, { useState, useEffect } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet,
  TextInput, Alert, Modal,
} from 'react-native';
import { useBudgetStore } from '../store';
import { COLORS, FONTS, RADIUS, SHADOW } from '../utils/theme';
import type { Category } from '../../shared/types';

const CATEGORIES: Category[] = [
  'food','transport','housing','entertainment','health',
  'education','shopping','utilities','other',
];

const CAT_ICONS: Record<string, string> = {
  food:'🍔', transport:'🚌', housing:'🏠', entertainment:'🎬',
  health:'💊', education:'📚', shopping:'🛍', utilities:'💡', other:'💰',
};

const fmt = (n: number) => `₱${n.toLocaleString('en-PH', { minimumFractionDigits: 0 })}`;

export default function BudgetScreen() {
  const { utilizations, fetchUtilizations, addBudget, deleteBudget } = useBudgetStore();
  const [modal, setModal] = useState(false);
  const [category, setCategory] = useState<Category>('food');
  const [limit, setLimit] = useState('');

  useEffect(() => { fetchUtilizations(); }, []);

  const handleAdd = async () => {
    const amt = parseFloat(limit);
    if (!amt || amt <= 0) { Alert.alert('Error', 'Enter a valid limit'); return; }
    await addBudget(category, amt);
    await fetchUtilizations();
    setModal(false); setLimit('');
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 32 }}>
      <View style={styles.header}>
        <Text style={styles.title}>Budget Tracker</Text>
        <TouchableOpacity style={styles.addBtn} onPress={() => setModal(true)}>
          <Text style={styles.addBtnText}>+ New</Text>
        </TouchableOpacity>
      </View>

      {utilizations.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyIcon}>📊</Text>
          <Text style={styles.emptyTitle}>No Budgets Set</Text>
          <Text style={styles.emptyText}>Tap "+ New" to set spending limits by category.</Text>
        </View>
      ) : (
        utilizations.map(u => {
          const color = u.overspending ? COLORS.danger : u.utilization >= 80 ? COLORS.warning : COLORS.success;
          return (
            <View key={u.category} style={styles.card}>
              <View style={styles.cardHeader}>
                <Text style={styles.catIcon}>{CAT_ICONS[u.category] ?? '💸'}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.catName}>{u.category}</Text>
                  <Text style={styles.catSub}>
                    {fmt(u.spent)} of {fmt(u.limit)} ({u.utilization.toFixed(0)}%)
                  </Text>
                </View>
                <View style={[styles.badge, { backgroundColor: color + '20' }]}>
                  <Text style={[styles.badgeText, { color }]}>
                    {u.overspending ? 'Over!' : u.utilization >= 80 ? 'Near' : 'OK'}
                  </Text>
                </View>
              </View>
              <View style={styles.barBg}>
                <View style={[styles.barFill, {
                  width: `${Math.min(u.utilization, 100)}%`,
                  backgroundColor: color,
                }]} />
              </View>
              <View style={styles.cardFooter}>
                <Text style={styles.remaining}>
                  {u.overspending ? `Over by ${fmt(Math.abs(u.remaining))}` : `${fmt(u.remaining)} remaining`}
                </Text>
              </View>
            </View>
          );
        })
      )}

      {/* Add Budget Modal */}
      <Modal visible={modal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Set Budget</Text>

            <Text style={styles.label}>Category</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 16 }}>
              {CATEGORIES.map(c => (
                <TouchableOpacity
                  key={c}
                  style={[styles.catChip, category === c && styles.catChipActive]}
                  onPress={() => setCategory(c)}
                >
                  <Text style={[styles.catChipText, category === c && { color: '#fff' }]}>
                    {CAT_ICONS[c]} {c}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <Text style={styles.label}>Monthly Limit (₱)</Text>
            <TextInput
              style={styles.input}
              value={limit}
              onChangeText={setLimit}
              keyboardType="decimal-pad"
              placeholder="5000"
              placeholderTextColor={COLORS.textMuted}
            />

            <View style={styles.modalBtns}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setModal(false)}>
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveBtn} onPress={handleAdd}>
                <Text style={styles.saveBtnText}>Save Budget</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container:       { flex: 1, backgroundColor: COLORS.bg },
  header:          { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', margin: 16 },
  title:           { fontFamily: FONTS.heading, fontSize: 22, color: COLORS.text, fontWeight: '800' },
  addBtn:          { backgroundColor: COLORS.accent, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20 },
  addBtnText:      { fontFamily: FONTS.heading, fontSize: 14, color: '#fff', fontWeight: '600' },
  card:            { marginHorizontal: 16, marginBottom: 12, backgroundColor: COLORS.card, borderRadius: RADIUS.md, padding: 16, ...SHADOW.sm },
  cardHeader:      { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  catIcon:         { fontSize: 28, marginRight: 10 },
  catName:         { fontFamily: FONTS.heading, fontSize: 15, color: COLORS.text, fontWeight: '700', textTransform: 'capitalize' },
  catSub:          { fontFamily: FONTS.body, fontSize: 12, color: COLORS.textMuted, marginTop: 2 },
  badge:           { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  badgeText:       { fontFamily: FONTS.heading, fontSize: 12, fontWeight: '700' },
  barBg:           { height: 6, backgroundColor: COLORS.border, borderRadius: 3, overflow: 'hidden', marginBottom: 8 },
  barFill:         { height: '100%', borderRadius: 3 },
  cardFooter:      { flexDirection: 'row', justifyContent: 'flex-end' },
  remaining:       { fontFamily: FONTS.body, fontSize: 12, color: COLORS.textMuted },
  emptyState:      { margin: 32, alignItems: 'center' },
  emptyIcon:       { fontSize: 48, marginBottom: 12 },
  emptyTitle:      { fontFamily: FONTS.heading, fontSize: 18, color: COLORS.text, fontWeight: '700', marginBottom: 8 },
  emptyText:       { fontFamily: FONTS.body, fontSize: 14, color: COLORS.textMuted, textAlign: 'center' },
  modalOverlay:    { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalCard:       { backgroundColor: COLORS.card, borderTopLeftRadius: RADIUS.xl, borderTopRightRadius: RADIUS.xl, padding: 24, paddingBottom: 40 },
  modalTitle:      { fontFamily: FONTS.heading, fontSize: 20, color: COLORS.text, fontWeight: '800', marginBottom: 20 },
  label:           { fontFamily: FONTS.heading, fontSize: 13, color: COLORS.text, fontWeight: '600', marginBottom: 8 },
  catChip:         { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20, backgroundColor: COLORS.bg, borderWidth: 1, borderColor: COLORS.border, marginRight: 8 },
  catChipActive:   { backgroundColor: COLORS.accent, borderColor: COLORS.accent },
  catChipText:     { fontFamily: FONTS.body, fontSize: 12, color: COLORS.textMuted, textTransform: 'capitalize' },
  input:           { backgroundColor: COLORS.bg, borderRadius: RADIUS.sm, padding: 14, fontFamily: FONTS.mono, fontSize: 16, color: COLORS.text, marginBottom: 16 },
  modalBtns:       { flexDirection: 'row', gap: 12 },
  cancelBtn:       { flex: 1, padding: 14, borderRadius: RADIUS.sm, alignItems: 'center', backgroundColor: COLORS.bg },
  cancelBtnText:   { fontFamily: FONTS.heading, fontSize: 15, color: COLORS.textMuted, fontWeight: '600' },
  saveBtn:         { flex: 2, padding: 14, borderRadius: RADIUS.sm, alignItems: 'center', backgroundColor: COLORS.accent },
  saveBtnText:     { fontFamily: FONTS.heading, fontSize: 15, color: '#fff', fontWeight: '700' },
});

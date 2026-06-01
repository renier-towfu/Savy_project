import React, { useState, useEffect } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet,
  TextInput, Alert, Modal,
} from 'react-native';
import { useGoalStore } from '../store';
import { COLORS, FONTS, RADIUS, SHADOW } from '../utils/theme';

const fmt = (n: number) => `₱${n.toLocaleString('en-PH', { minimumFractionDigits: 0 })}`;

export default function GoalsScreen() {
  const { progress, fetchGoals, addGoal, contributeToGoal, deleteGoal } = useGoalStore();
  const [addModal, setAddModal] = useState(false);
  const [contribModal, setContribModal] = useState<string | null>(null);
  const [name, setName]       = useState('');
  const [target, setTarget]   = useState('');
  const [deadline, setDeadline] = useState('');
  const [contribAmt, setContribAmt] = useState('');

  useEffect(() => { fetchGoals(); }, []);

  const handleAdd = async () => {
    if (!name.trim() || !parseFloat(target)) { Alert.alert('Error', 'Name and target required'); return; }
    await addGoal(name, parseFloat(target), deadline || undefined);
    setAddModal(false); setName(''); setTarget(''); setDeadline('');
  };

  const handleContrib = async (goalId: string) => {
    const amt = parseFloat(contribAmt);
    if (!amt || amt <= 0) { Alert.alert('Error', 'Enter valid amount'); return; }
    await contributeToGoal(goalId, amt);
    setContribModal(null); setContribAmt('');
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 32 }}>
      <View style={styles.header}>
        <Text style={styles.title}>Savings Goals</Text>
        <TouchableOpacity style={styles.addBtn} onPress={() => setAddModal(true)}>
          <Text style={styles.addBtnText}>+ New Goal</Text>
        </TouchableOpacity>
      </View>

      {progress.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyIcon}>🎯</Text>
          <Text style={styles.emptyTitle}>No Goals Yet</Text>
          <Text style={styles.emptyText}>Set savings goals and track your progress here.</Text>
        </View>
      ) : (
        progress.map(goal => {
          const pct   = Math.min(goal.progress_pct, 100);
          const color = goal.status === 'completed' ? COLORS.success : pct >= 80 ? COLORS.teal : COLORS.accent;
          return (
            <View key={goal.id} style={styles.card}>
              <View style={styles.cardHeader}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.goalName}>{goal.name}</Text>
                  {goal.deadline && (
                    <Text style={styles.goalDeadline}>🗓 Due: {goal.deadline}</Text>
                  )}
                </View>
                <View style={[styles.statusBadge, { backgroundColor: color + '20' }]}>
                  <Text style={[styles.statusText, { color }]}>
                    {goal.status === 'completed' ? '✅ Done' : `${pct.toFixed(0)}%`}
                  </Text>
                </View>
              </View>

              {/* Progress bar */}
              <View style={styles.barBg}>
                <View style={[styles.barFill, { width: `${pct}%`, backgroundColor: color }]} />
              </View>

              <View style={styles.amounts}>
                <Text style={styles.current}>{fmt(goal.current)}</Text>
                <Text style={styles.separator}> / </Text>
                <Text style={styles.targetAmt}>{fmt(goal.target)}</Text>
                <Text style={styles.remaining}> · {fmt(goal.remaining)} left</Text>
              </View>

              {goal.status !== 'completed' && (
                <TouchableOpacity
                  style={[styles.contribBtn, { backgroundColor: color }]}
                  onPress={() => setContribModal(goal.id)}
                >
                  <Text style={styles.contribBtnText}>+ Add Savings</Text>
                </TouchableOpacity>
              )}
            </View>
          );
        })
      )}

      {/* Add Goal Modal */}
      <Modal visible={addModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>New Savings Goal</Text>

            <Text style={styles.label}>Goal Name</Text>
            <TextInput style={styles.input} value={name} onChangeText={setName} placeholder="Emergency Fund, Laptop..." placeholderTextColor={COLORS.textMuted} />

            <Text style={styles.label}>Target Amount (₱)</Text>
            <TextInput style={styles.input} value={target} onChangeText={setTarget} keyboardType="decimal-pad" placeholder="100000" placeholderTextColor={COLORS.textMuted} />

            <Text style={styles.label}>Deadline (optional, YYYY-MM-DD)</Text>
            <TextInput style={styles.input} value={deadline} onChangeText={setDeadline} placeholder="2025-12-31" placeholderTextColor={COLORS.textMuted} />

            <View style={styles.modalBtns}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setAddModal(false)}>
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveBtn} onPress={handleAdd}>
                <Text style={styles.saveBtnText}>Create Goal</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Contribute Modal */}
      <Modal visible={!!contribModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Add Savings</Text>
            <Text style={styles.label}>Amount (₱)</Text>
            <TextInput style={styles.input} value={contribAmt} onChangeText={setContribAmt} keyboardType="decimal-pad" placeholder="500" placeholderTextColor={COLORS.textMuted} />
            <View style={styles.modalBtns}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setContribModal(null)}>
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveBtn} onPress={() => contribModal && handleContrib(contribModal)}>
                <Text style={styles.saveBtnText}>Contribute</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container:      { flex: 1, backgroundColor: COLORS.bg },
  header:         { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', margin: 16 },
  title:          { fontFamily: FONTS.heading, fontSize: 22, color: COLORS.text, fontWeight: '800' },
  addBtn:         { backgroundColor: COLORS.purple, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20 },
  addBtnText:     { fontFamily: FONTS.heading, fontSize: 14, color: '#fff', fontWeight: '600' },
  card:           { marginHorizontal: 16, marginBottom: 12, backgroundColor: COLORS.card, borderRadius: RADIUS.md, padding: 16, ...SHADOW.sm },
  cardHeader:     { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 12 },
  goalName:       { fontFamily: FONTS.heading, fontSize: 16, color: COLORS.text, fontWeight: '700' },
  goalDeadline:   { fontFamily: FONTS.body, fontSize: 11, color: COLORS.textMuted, marginTop: 4 },
  statusBadge:    { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, marginLeft: 8 },
  statusText:     { fontFamily: FONTS.heading, fontSize: 13, fontWeight: '700' },
  barBg:          { height: 8, backgroundColor: COLORS.border, borderRadius: 4, overflow: 'hidden', marginBottom: 8 },
  barFill:        { height: '100%', borderRadius: 4 },
  amounts:        { flexDirection: 'row', alignItems: 'baseline', marginBottom: 12 },
  current:        { fontFamily: FONTS.mono, fontSize: 16, color: COLORS.text, fontWeight: '700' },
  separator:      { fontFamily: FONTS.body, fontSize: 14, color: COLORS.textMuted },
  targetAmt:      { fontFamily: FONTS.mono, fontSize: 14, color: COLORS.textMuted },
  remaining:      { fontFamily: FONTS.body, fontSize: 12, color: COLORS.textMuted },
  contribBtn:     { padding: 10, borderRadius: RADIUS.sm, alignItems: 'center' },
  contribBtnText: { fontFamily: FONTS.heading, fontSize: 14, color: '#fff', fontWeight: '600' },
  emptyState:     { margin: 32, alignItems: 'center' },
  emptyIcon:      { fontSize: 48, marginBottom: 12 },
  emptyTitle:     { fontFamily: FONTS.heading, fontSize: 18, color: COLORS.text, fontWeight: '700', marginBottom: 8 },
  emptyText:      { fontFamily: FONTS.body, fontSize: 14, color: COLORS.textMuted, textAlign: 'center' },
  modalOverlay:   { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalCard:      { backgroundColor: COLORS.card, borderTopLeftRadius: RADIUS.xl, borderTopRightRadius: RADIUS.xl, padding: 24, paddingBottom: 40 },
  modalTitle:     { fontFamily: FONTS.heading, fontSize: 20, color: COLORS.text, fontWeight: '800', marginBottom: 20 },
  label:          { fontFamily: FONTS.heading, fontSize: 13, color: COLORS.text, fontWeight: '600', marginBottom: 8 },
  input:          { backgroundColor: COLORS.bg, borderRadius: RADIUS.sm, padding: 14, fontFamily: FONTS.mono, fontSize: 16, color: COLORS.text, marginBottom: 12 },
  modalBtns:      { flexDirection: 'row', gap: 12, marginTop: 4 },
  cancelBtn:      { flex: 1, padding: 14, borderRadius: RADIUS.sm, alignItems: 'center', backgroundColor: COLORS.bg },
  cancelBtnText:  { fontFamily: FONTS.heading, fontSize: 15, color: COLORS.textMuted, fontWeight: '600' },
  saveBtn:        { flex: 2, padding: 14, borderRadius: RADIUS.sm, alignItems: 'center', backgroundColor: COLORS.purple },
  saveBtnText:    { fontFamily: FONTS.heading, fontSize: 15, color: '#fff', fontWeight: '700' },
});

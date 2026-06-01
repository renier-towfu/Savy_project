import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, ScrollView,
  StyleSheet, Alert, KeyboardAvoidingView, Platform,
} from 'react-native';
import { useTransactionStore } from '../store';
import { VoiceService } from '../services/serviceAdapter';
import { COLORS, FONTS, RADIUS, SHADOW } from '../utils/theme';
import type { Category, TransactionType } from '../../shared/types';

const CATEGORIES: Category[] = [
  'food','transport','housing','entertainment','health',
  'education','shopping','utilities','salary','freelance','investment','other',
];

const CAT_ICONS: Record<string, string> = {
  food:'🍔', transport:'🚌', housing:'🏠', entertainment:'🎬',
  health:'💊', education:'📚', shopping:'🛍', utilities:'💡',
  salary:'💼', freelance:'💻', investment:'📈', other:'💰',
};

export default function AddTransactionScreen({ navigation }: any) {
  const { addTransaction } = useTransactionStore();

  const [amount, setAmount]       = useState('');
  const [description, setDesc]    = useState('');
  const [type, setType]           = useState<TransactionType>('expense');
  const [category, setCategory]   = useState<Category>('food');
  const [voiceText, setVoiceText] = useState('');
  const [voiceMode, setVoiceMode] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleManualSubmit = async () => {
    const amt = parseFloat(amount);
    if (!amt || amt <= 0) { Alert.alert('Invalid amount', 'Enter a valid positive amount.'); return; }
    setSubmitting(true);
    await addTransaction({ amount: amt, type, category, description, date: new Date().toISOString().split('T')[0] });
    setSubmitting(false);
    Alert.alert('✅ Added!', `${type === 'income' ? 'Income' : 'Expense'} of ₱${amt.toLocaleString()} recorded.`, [
      { text: 'Add Another', onPress: () => { setAmount(''); setDesc(''); } },
      { text: 'Go Home', onPress: () => navigation.navigate('Dashboard') },
    ]);
  };

  const handleVoiceSubmit = async () => {
    if (!voiceText.trim()) { Alert.alert('Empty input', 'Type a voice command.'); return; }
    setSubmitting(true);
    const result = await VoiceService.processInput(voiceText);
    setSubmitting(false);
    if (result.success) {
      Alert.alert('✅ ' + (result.mode === 'transaction' ? 'Transaction Added' : 'Assistant'), result.message, [
        { text: 'OK', onPress: () => { setVoiceText(''); if (result.mode === 'transaction') navigation.navigate('Dashboard'); } },
      ]);
    } else {
      Alert.alert('❌ Parse Error', result.message);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 48 }}>

        {/* Mode toggle */}
        <View style={styles.modeRow}>
          <TouchableOpacity style={[styles.modeBtn, !voiceMode && styles.modeBtnActive]} onPress={() => setVoiceMode(false)}>
            <Text style={[styles.modeBtnText, !voiceMode && styles.modeBtnTextActive]}>✏️ Manual</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.modeBtn, voiceMode && styles.modeBtnActive]} onPress={() => setVoiceMode(true)}>
            <Text style={[styles.modeBtnText, voiceMode && styles.modeBtnTextActive]}>🎙 Voice</Text>
          </TouchableOpacity>
        </View>

        {voiceMode ? (
          /* ─── VOICE MODE ─────────────────────────────────────── */
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Voice Input</Text>
            <Text style={styles.hint}>Type what you'd say aloud. I'll parse it automatically.</Text>
            <View style={styles.examples}>
              {[
                '"I spent 200 on food"',
                '"Received 50000 salary"',
                '"Bought groceries for 500"',
                '"What\'s my balance?"',
              ].map(ex => (
                <TouchableOpacity key={ex} onPress={() => setVoiceText(ex.replace(/"/g,''))}>
                  <Text style={styles.exampleChip}>{ex}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <TextInput
              style={styles.voiceInput}
              value={voiceText}
              onChangeText={setVoiceText}
              placeholder="e.g. I spent 350 on food"
              placeholderTextColor={COLORS.textMuted}
              multiline
              numberOfLines={3}
            />
            <TouchableOpacity
              style={[styles.submitBtn, submitting && { opacity: 0.6 }]}
              onPress={handleVoiceSubmit}
              disabled={submitting}
            >
              <Text style={styles.submitBtnText}>{submitting ? 'Processing...' : '🎙 Process'}</Text>
            </TouchableOpacity>
          </View>
        ) : (
          /* ─── MANUAL MODE ────────────────────────────────────── */
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Add Transaction</Text>

            {/* Type toggle */}
            <View style={styles.typeRow}>
              {(['expense', 'income'] as TransactionType[]).map(t => (
                <TouchableOpacity
                  key={t}
                  style={[styles.typeBtn, type === t && { backgroundColor: t === 'income' ? COLORS.success : COLORS.danger }]}
                  onPress={() => { setType(t); setCategory(t === 'income' ? 'salary' : 'food'); }}
                >
                  <Text style={[styles.typeBtnText, type === t && { color: '#fff' }]}>
                    {t === 'income' ? '↑ Income' : '↓ Expense'}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Amount */}
            <Text style={styles.label}>Amount (₱)</Text>
            <TextInput
              style={styles.input}
              value={amount}
              onChangeText={setAmount}
              keyboardType="decimal-pad"
              placeholder="0.00"
              placeholderTextColor={COLORS.textMuted}
            />

            {/* Category */}
            <Text style={styles.label}>Category</Text>
            <View style={styles.catGrid}>
              {CATEGORIES.map(cat => (
                <TouchableOpacity
                  key={cat}
                  style={[styles.catChip, category === cat && styles.catChipActive]}
                  onPress={() => setCategory(cat)}
                >
                  <Text style={[styles.catChipText, category === cat && styles.catChipTextActive]}>
                    {CAT_ICONS[cat]} {cat}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Description */}
            <Text style={styles.label}>Description (optional)</Text>
            <TextInput
              style={styles.input}
              value={description}
              onChangeText={setDesc}
              placeholder="Notes..."
              placeholderTextColor={COLORS.textMuted}
            />

            <TouchableOpacity
              style={[styles.submitBtn, { backgroundColor: type === 'income' ? COLORS.success : COLORS.accent }, submitting && { opacity: 0.6 }]}
              onPress={handleManualSubmit}
              disabled={submitting}
            >
              <Text style={styles.submitBtnText}>{submitting ? 'Saving...' : `Save ${type === 'income' ? 'Income' : 'Expense'}`}</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container:          { flex: 1, backgroundColor: COLORS.bg },
  modeRow:            { flexDirection: 'row', margin: 16, backgroundColor: COLORS.card, borderRadius: RADIUS.md, padding: 4, ...SHADOW.xs },
  modeBtn:            { flex: 1, paddingVertical: 10, borderRadius: RADIUS.sm - 2, alignItems: 'center' },
  modeBtnActive:      { backgroundColor: COLORS.accent },
  modeBtnText:        { fontFamily: FONTS.heading, fontSize: 14, color: COLORS.textMuted, fontWeight: '600' },
  modeBtnTextActive:  { color: '#fff' },
  card:               { margin: 16, backgroundColor: COLORS.card, borderRadius: RADIUS.lg, padding: 20, ...SHADOW.sm },
  cardTitle:          { fontFamily: FONTS.heading, fontSize: 18, color: COLORS.text, fontWeight: '800', marginBottom: 16 },
  hint:               { fontFamily: FONTS.body, fontSize: 13, color: COLORS.textMuted, marginBottom: 12 },
  examples:           { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
  exampleChip:        { fontFamily: FONTS.body, fontSize: 12, color: COLORS.accent, backgroundColor: '#eff6ff', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 20 },
  voiceInput:         { backgroundColor: COLORS.bg, borderRadius: RADIUS.sm, padding: 14, fontFamily: FONTS.body, fontSize: 15, color: COLORS.text, minHeight: 80, textAlignVertical: 'top', marginBottom: 16 },
  typeRow:            { flexDirection: 'row', gap: 8, marginBottom: 16 },
  typeBtn:            { flex: 1, paddingVertical: 12, borderRadius: RADIUS.sm, alignItems: 'center', backgroundColor: COLORS.bg, borderWidth: 1, borderColor: COLORS.border },
  typeBtnText:        { fontFamily: FONTS.heading, fontSize: 14, color: COLORS.textMuted, fontWeight: '600' },
  label:              { fontFamily: FONTS.heading, fontSize: 13, color: COLORS.text, fontWeight: '600', marginBottom: 8, marginTop: 4 },
  input:              { backgroundColor: COLORS.bg, borderRadius: RADIUS.sm, padding: 14, fontFamily: FONTS.mono, fontSize: 16, color: COLORS.text, marginBottom: 12 },
  catGrid:            { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
  catChip:            { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20, backgroundColor: COLORS.bg, borderWidth: 1, borderColor: COLORS.border },
  catChipActive:      { backgroundColor: COLORS.accent, borderColor: COLORS.accent },
  catChipText:        { fontFamily: FONTS.body, fontSize: 12, color: COLORS.textMuted, textTransform: 'capitalize' },
  catChipTextActive:  { color: '#fff' },
  submitBtn:          { backgroundColor: COLORS.accent, borderRadius: RADIUS.md, padding: 16, alignItems: 'center', marginTop: 8 },
  submitBtnText:      { fontFamily: FONTS.heading, fontSize: 16, color: '#fff', fontWeight: '700' },
});

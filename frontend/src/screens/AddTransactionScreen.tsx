import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, ScrollView,
  StyleSheet, Alert, Animated, Easing, KeyboardAvoidingView, Platform,
} from 'react-native';
import { useTransactionStore } from '../store';
import { VoiceService } from '../services/serviceAdapter';
import { COLORS, FONTS, RADIUS, SHADOW } from '../utils/theme';

type ExpenseCategory = 'food'|'transport'|'housing'|'entertainment'|'health'|'education'|'shopping'|'utilities'|'other';
type IncomeCategory  = 'salary'|'freelance'|'investment'|'allowance'|'bonus'|'business'|'other';
type Category = ExpenseCategory | IncomeCategory;
type TransactionType = 'expense' | 'income';

const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'food','transport','housing','entertainment','health','education','shopping','utilities','other',
];
const INCOME_CATEGORIES: IncomeCategory[] = [
  'salary','freelance','investment','allowance','bonus','business','other',
];

const CAT_ICONS: Record<string, string> = {
  food:'🍔', transport:'🚌', housing:'🏠', entertainment:'🎬',
  health:'💊', education:'📚', shopping:'🛍', utilities:'💡',
  salary:'💼', freelance:'💻', investment:'📈', allowance:'💵',
  bonus:'🎁', business:'🏪', other:'💰',
};

// Voice hook
let Voice: any = null;
try { Voice = require('@react-native-voice/voice').default; } catch {}

function useVoiceRecognition() {
  const [listening, setListening]   = useState(false);
  const [transcript, setTranscript] = useState('');
  const [error, setError]           = useState('');
  const available = !!Voice;

  useEffect(() => {
    if (!Voice) return;
    Voice.onSpeechResults = (e: any) => { setTranscript(e.value?.[0] ?? ''); setListening(false); };
    Voice.onSpeechError   = (e: any) => { setError(e.error?.message ?? 'Voice error'); setListening(false); };
    Voice.onSpeechEnd     = () => setListening(false);
    return () => { Voice.destroy().catch(() => {}); };
  }, []);

  const start = async () => {
    if (!Voice) return;
    setTranscript(''); setError('');
    try { await Voice.start('en-PH'); setListening(true); } catch (e: any) { setError(e.message); }
  };
  const stop = async () => {
    if (!Voice) return;
    try { await Voice.stop(); } catch {}
    setListening(false);
  };

  return { listening, transcript, error, start, stop, available, setTranscript };
}

export default function AddTransactionScreen({ navigation }: any) {
  const { addTransaction } = useTransactionStore();
  const voice = useVoiceRecognition();

  const [amount, setAmount]       = useState('');
  const [description, setDesc]    = useState('');
  const [type, setType]           = useState<TransactionType>('expense');
  const [category, setCategory]   = useState<Category>('food');
  const [voiceMode, setVoiceMode] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [lastResult, setLastResult] = useState('');

  const pulse = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (voice.listening) {
      Animated.loop(Animated.sequence([
        Animated.timing(pulse, { toValue: 1.3, duration: 600, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 1,   duration: 600, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      ])).start();
    } else {
      pulse.stopAnimation();
      Animated.timing(pulse, { toValue: 1, duration: 150, useNativeDriver: true }).start();
    }
  }, [voice.listening]);

  useEffect(() => {
    if (voice.transcript && !voice.listening) processVoice(voice.transcript);
  }, [voice.transcript, voice.listening]);

  const processVoice = async (text: string) => {
    if (!text.trim()) return;
    setSubmitting(true);
    const result = await VoiceService.processInput(text);
    setSubmitting(false);
    setLastResult(result.message);
    voice.setTranscript('');
    if (result.success && result.mode === 'transaction') {
      Alert.alert('✅ Transaction Added', result.message, [
        { text: 'Add Another', onPress: () => setLastResult('') },
        { text: 'Go Home', onPress: () => navigation.navigate('Dashboard') },
      ]);
    }
  };

  const handleMicPress = async () => {
    if (!voice.available) {
      Alert.alert(
        'Setup Required',
        'Real voice input needs a dev build:\n\n1. npx expo install @react-native-voice/voice\n2. npx expo run:android\n\nExpo Go does not support native mic access.',
      );
      return;
    }
    if (voice.listening) await voice.stop();
    else await voice.start();
  };

  // When type changes, reset category to first valid one
  const handleTypeChange = (t: TransactionType) => {
    setType(t);
    setCategory(t === 'income' ? 'salary' : 'food');
  };

  const handleManualSubmit = async () => {
    const amt = parseFloat(amount);
    if (!amt || amt <= 0) { Alert.alert('Invalid amount', 'Enter a valid positive amount.'); return; }
    setSubmitting(true);
    await addTransaction({ amount: amt, type, category, description, date: new Date().toISOString().split('T')[0] });
    setSubmitting(false);
    Alert.alert('✅ Added!', `₱${amt.toLocaleString()} recorded.`, [
      { text: 'Add Another', onPress: () => { setAmount(''); setDesc(''); } },
      { text: 'Go Home', onPress: () => navigation.navigate('Dashboard') },
    ]);
  };

  const activeCategories = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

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
          /* ─── VOICE MODE ─── */
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Voice Input</Text>
            <Text style={styles.hint}>
              {voice.available
                ? 'Tap the mic and speak naturally'
                : '⚠️ Requires dev build — tap mic for setup instructions'}
            </Text>

            <View style={styles.micContainer}>
              <Animated.View style={[styles.micRipple, { transform: [{ scale: pulse }], opacity: voice.listening ? 0.25 : 0 }]} />
              <TouchableOpacity
                style={[styles.micBtn, voice.listening && styles.micBtnActive]}
                onPress={handleMicPress}
                disabled={submitting}
              >
                <Text style={styles.micIcon}>{submitting ? '⏳' : voice.listening ? '⏹' : '🎙'}</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.statusText}>
              {submitting ? 'Processing...'
                : voice.listening ? 'Listening... tap to stop'
                : voice.error ? `Error: ${voice.error}`
                : 'Tap mic and speak'}
            </Text>

            {lastResult ? (
              <View style={styles.resultBox}>
                <Text style={styles.resultText}>🤖 {lastResult}</Text>
              </View>
            ) : null}

            <Text style={styles.examplesTitle}>Try saying:</Text>
            <View style={styles.examples}>
              {['"I spent 200 on food"', '"Received 50000 salary"', '"Paid 500 groceries"', '"What\'s my balance?"'].map(ex => (
                <View key={ex} style={styles.exampleChip}>
                  <Text style={styles.exampleText}>{ex}</Text>
                </View>
              ))}
            </View>
          </View>
        ) : (
          /* ─── MANUAL MODE ─── */
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Add Transaction</Text>

            {/* Income / Expense toggle */}
            <View style={styles.typeRow}>
              <TouchableOpacity
                style={[styles.typeBtn, type === 'expense' && styles.typeBtnExpense]}
                onPress={() => handleTypeChange('expense')}
              >
                <Text style={[styles.typeBtnText, type === 'expense' && { color: '#fff' }]}>↓ Expense</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.typeBtn, type === 'income' && styles.typeBtnIncome]}
                onPress={() => handleTypeChange('income')}
              >
                <Text style={[styles.typeBtnText, type === 'income' && { color: '#fff' }]}>↑ Income</Text>
              </TouchableOpacity>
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

            {/* Category — shows correct list based on type */}
            <Text style={styles.label}>
              {type === 'income' ? 'Income Source' : 'Expense Category'}
            </Text>
            <View style={styles.catGrid}>
              {activeCategories.map(cat => (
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
              <Text style={styles.submitBtnText}>
                {submitting ? 'Saving...' : `Save ${type === 'income' ? 'Income' : 'Expense'}`}
              </Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container:         { flex: 1, backgroundColor: COLORS.bg },
  modeRow:           { flexDirection: 'row', margin: 16, backgroundColor: COLORS.card, borderRadius: RADIUS.md, padding: 4, ...SHADOW.xs },
  modeBtn:           { flex: 1, paddingVertical: 10, borderRadius: RADIUS.sm - 2, alignItems: 'center' },
  modeBtnActive:     { backgroundColor: COLORS.accent },
  modeBtnText:       { fontFamily: FONTS.heading, fontSize: 14, color: COLORS.textMuted, fontWeight: '600' },
  modeBtnTextActive: { color: '#fff' },
  card:              { margin: 16, backgroundColor: COLORS.card, borderRadius: RADIUS.lg, padding: 20, ...SHADOW.sm },
  cardTitle:         { fontFamily: FONTS.heading, fontSize: 18, color: COLORS.text, fontWeight: '800', marginBottom: 8 },
  hint:              { fontFamily: FONTS.body, fontSize: 13, color: COLORS.textMuted, marginBottom: 24, lineHeight: 18 },
  // Voice
  micContainer:      { alignItems: 'center', justifyContent: 'center', height: 140, marginVertical: 8 },
  micRipple:         { position: 'absolute', width: 120, height: 120, borderRadius: 60, backgroundColor: COLORS.accent },
  micBtn:            { width: 100, height: 100, borderRadius: 50, backgroundColor: COLORS.accent, alignItems: 'center', justifyContent: 'center', ...SHADOW.md },
  micBtnActive:      { backgroundColor: COLORS.danger },
  micIcon:           { fontSize: 44 },
  statusText:        { textAlign: 'center', fontFamily: FONTS.body, fontSize: 13, color: COLORS.textMuted, marginBottom: 16 },
  resultBox:         { backgroundColor: '#eff6ff', borderRadius: RADIUS.sm, padding: 12, marginBottom: 16 },
  resultText:        { fontFamily: FONTS.body, fontSize: 13, color: COLORS.accent, lineHeight: 18 },
  examplesTitle:     { fontFamily: FONTS.heading, fontSize: 12, color: COLORS.textMuted, fontWeight: '600', marginBottom: 8 },
  examples:          { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  exampleChip:       { backgroundColor: COLORS.bg, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 12 },
  exampleText:       { fontFamily: FONTS.body, fontSize: 12, color: COLORS.textMuted },
  // Manual
  typeRow:           { flexDirection: 'row', gap: 8, marginBottom: 16 },
  typeBtn:           { flex: 1, paddingVertical: 12, borderRadius: RADIUS.sm, alignItems: 'center', backgroundColor: COLORS.bg, borderWidth: 1, borderColor: COLORS.border },
  typeBtnExpense:    { backgroundColor: COLORS.danger, borderColor: COLORS.danger },
  typeBtnIncome:     { backgroundColor: COLORS.success, borderColor: COLORS.success },
  typeBtnText:       { fontFamily: FONTS.heading, fontSize: 14, color: COLORS.textMuted, fontWeight: '600' },
  label:             { fontFamily: FONTS.heading, fontSize: 13, color: COLORS.text, fontWeight: '600', marginBottom: 8, marginTop: 4 },
  input:             { backgroundColor: COLORS.bg, borderRadius: RADIUS.sm, padding: 14, fontFamily: FONTS.mono, fontSize: 16, color: COLORS.text, marginBottom: 12 },
  catGrid:           { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
  catChip:           { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20, backgroundColor: COLORS.bg, borderWidth: 1, borderColor: COLORS.border },
  catChipActive:     { backgroundColor: COLORS.accent, borderColor: COLORS.accent },
  catChipText:       { fontFamily: FONTS.body, fontSize: 12, color: COLORS.textMuted, textTransform: 'capitalize' },
  catChipTextActive: { color: '#fff' },
  submitBtn:         { borderRadius: RADIUS.md, padding: 16, alignItems: 'center', marginTop: 8 },
  submitBtnText:     { fontFamily: FONTS.heading, fontSize: 16, color: '#fff', fontWeight: '700' },
});
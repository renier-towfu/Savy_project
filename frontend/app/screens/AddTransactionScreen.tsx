import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { RouteProp, useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import Screen from '../components/Screen';
import Section from '../components/Section';
import { addTransaction, getTransaction, updateTransaction } from '../../database/transactions.service';
import { useOfflineVoice } from '../../features/voice/useOfflineVoice';
import {
  CATEGORY_LABELS,
  Category,
  TransactionInput,
  TransactionType,
  categoriesForType,
} from '../../utils/categories';
import { parseTransactionText, validateTransaction } from '../../utils/parser';
import { getInputModePreference, InputModePreference, setInputModePreference } from '../../utils/preferences';
import { colors } from '../../utils/theme';

type EditRoute = RouteProp<{ EditTransaction: { transactionId?: string } }, 'EditTransaction'>;

const today = () => new Date().toISOString().slice(0, 10);

export default function AddTransactionScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<EditRoute>();
  const editingId = route.params?.transactionId;
  const voice = useOfflineVoice();

  const [mode, setMode] = useState<InputModePreference>('manual');
  const [type, setType] = useState<TransactionType>('expense');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState<Category>('food');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(today());
  const [phrase, setPhrase] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getInputModePreference().then(setMode);
  }, []);

  useFocusEffect(
    useCallback(() => {
      if (!editingId) return;
      getTransaction(editingId).then((transaction) => {
        if (!transaction) return;
        setType(transaction.type);
        setAmount(String(transaction.amount));
        setCategory(transaction.category);
        setDescription(transaction.description);
        setDate(transaction.date);
        setMode('manual');
      });
    }, [editingId]),
  );

  useEffect(() => {
    if (voice.transcript) {
      setPhrase(voice.transcript);
    }
  }, [voice.transcript]);

  const activeCategories = useMemo(() => categoriesForType(type), [type]);

  const switchMode = async (nextMode: InputModePreference) => {
    setMode(nextMode);
    await setInputModePreference(nextMode);
  };

  const switchType = (nextType: TransactionType) => {
    setType(nextType);
    setCategory(categoriesForType(nextType)[0]);
  };

  const clearForm = () => {
    setAmount('');
    setDescription('');
    setDate(today());
    setPhrase('');
    setType('expense');
    setCategory('food');
  };

  const save = async (input: TransactionInput) => {
    const validation = validateTransaction(input);
    if (!validation.ok) {
      Alert.alert('Check transaction', validation.error);
      return;
    }

    setSaving(true);
    if (editingId) {
      await updateTransaction(editingId, validation.transaction);
    } else {
      await addTransaction(validation.transaction);
    }
    setSaving(false);

    Alert.alert(editingId ? 'Transaction updated' : 'Transaction saved', 'Your SQLite records are up to date.', [
      {
        text: editingId ? 'Back to history' : 'Add another',
        onPress: () => (editingId ? navigation.goBack() : clearForm()),
      },
      { text: 'Dashboard', onPress: () => navigation.navigate('Dashboard') },
    ]);
  };

  const saveManual = async () => {
    const parsedAmount = Number.parseFloat(amount);
    await save({
      type,
      amount: parsedAmount,
      category,
      description: description.trim() || CATEGORY_LABELS[category],
      date,
    });
  };

  const parsePhrase = async () => {
    const parsed = parseTransactionText(phrase);
    if (!parsed.ok) {
      Alert.alert('Could not parse phrase', parsed.error);
      return;
    }
    await save(parsed.transaction);
  };

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen>
        {!editingId ? (
          <View style={styles.modeRow}>
            <TouchableOpacity style={[styles.modeButton, mode === 'manual' && styles.modeActive]} onPress={() => switchMode('manual')}>
              <Text style={[styles.modeText, mode === 'manual' && styles.modeTextActive]}>Manual</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.modeButton, mode === 'voice' && styles.modeActive]} onPress={() => switchMode('voice')}>
              <Text style={[styles.modeText, mode === 'voice' && styles.modeTextActive]}>Voice/Text</Text>
            </TouchableOpacity>
          </View>
        ) : null}

        {mode === 'voice' && !editingId ? (
          <Section title="Offline Parser">
            <Text style={styles.helper}>
              Speak with your device keyboard microphone or type a phrase. The app parses and stores it locally.
            </Text>
            <TextInput
              style={[styles.input, styles.multiline]}
              value={phrase}
              onChangeText={setPhrase}
              placeholder="Spent 200 on food"
              placeholderTextColor={colors.muted}
              multiline
            />
            <View style={styles.buttonRow}>
              <TouchableOpacity style={styles.secondaryButton} onPress={voice.start}>
                <Text style={styles.secondaryButtonText}>{voice.listening ? 'Listening' : 'Use Web Mic'}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.primaryButton} onPress={parsePhrase} disabled={saving}>
                <Text style={styles.primaryButtonText}>{saving ? 'Saving' : 'Parse and Save'}</Text>
              </TouchableOpacity>
            </View>
            <Text style={styles.smallText}>
              {voice.supported ? 'Browser speech recognition is available on this device.' : voice.error || 'Expo Go uses typed or keyboard-dictated text for speech transcripts.'}
            </Text>
          </Section>
        ) : (
          <Section title={editingId ? 'Edit Transaction' : 'Manual Entry'}>
            <View style={styles.typeRow}>
              <TouchableOpacity style={[styles.typeButton, type === 'expense' && styles.expenseActive]} onPress={() => switchType('expense')}>
                <Text style={[styles.typeText, type === 'expense' && styles.typeTextActive]}>Expense</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.typeButton, type === 'income' && styles.incomeActive]} onPress={() => switchType('income')}>
                <Text style={[styles.typeText, type === 'income' && styles.typeTextActive]}>Income</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.label}>Amount</Text>
            <TextInput
              style={styles.input}
              value={amount}
              onChangeText={setAmount}
              keyboardType="decimal-pad"
              placeholder="0.00"
              placeholderTextColor={colors.muted}
            />

            <Text style={styles.label}>Category</Text>
            <View style={styles.categoryGrid}>
              {activeCategories.map((item) => (
                <TouchableOpacity
                  key={item}
                  style={[styles.categoryChip, category === item && styles.categoryActive]}
                  onPress={() => setCategory(item)}
                >
                  <Text style={[styles.categoryText, category === item && styles.categoryTextActive]}>
                    {CATEGORY_LABELS[item]}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.label}>Date</Text>
            <TextInput
              style={styles.input}
              value={date}
              onChangeText={setDate}
              placeholder="YYYY-MM-DD"
              placeholderTextColor={colors.muted}
            />

            <Text style={styles.label}>Description</Text>
            <TextInput
              style={styles.input}
              value={description}
              onChangeText={setDescription}
              placeholder="Notes"
              placeholderTextColor={colors.muted}
            />

            <TouchableOpacity style={styles.primaryButton} onPress={saveManual} disabled={saving}>
              <Text style={styles.primaryButtonText}>{saving ? 'Saving' : editingId ? 'Update Transaction' : 'Save Transaction'}</Text>
            </TouchableOpacity>
          </Section>
        )}
      </Screen>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  modeRow: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: 8,
    padding: 4,
    marginBottom: 12,
  },
  modeButton: {
    flex: 1,
    alignItems: 'center',
    borderRadius: 6,
    paddingVertical: 10,
  },
  modeActive: {
    backgroundColor: colors.primary,
  },
  modeText: {
    color: colors.muted,
    fontWeight: '800',
  },
  modeTextActive: {
    color: colors.surface,
  },
  helper: {
    color: colors.muted,
    lineHeight: 20,
    marginBottom: 10,
  },
  typeRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  typeButton: {
    flex: 1,
    alignItems: 'center',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.line,
    paddingVertical: 11,
  },
  expenseActive: {
    backgroundColor: colors.expense,
    borderColor: colors.expense,
  },
  incomeActive: {
    backgroundColor: colors.income,
    borderColor: colors.income,
  },
  typeText: {
    color: colors.muted,
    fontWeight: '800',
  },
  typeTextActive: {
    color: colors.surface,
  },
  label: {
    color: colors.ink,
    fontWeight: '800',
    marginBottom: 7,
  },
  input: {
    backgroundColor: colors.background,
    borderColor: colors.line,
    borderWidth: 1,
    borderRadius: 8,
    color: colors.ink,
    fontSize: 16,
    marginBottom: 12,
    padding: 12,
  },
  multiline: {
    minHeight: 96,
    textAlignVertical: 'top',
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  categoryChip: {
    borderColor: colors.line,
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  categoryActive: {
    backgroundColor: colors.softBlue,
    borderColor: colors.primary,
  },
  categoryText: {
    color: colors.muted,
    fontWeight: '700',
  },
  categoryTextActive: {
    color: colors.primaryDark,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 8,
  },
  primaryButton: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: colors.primary,
    borderRadius: 8,
    paddingVertical: 13,
  },
  primaryButtonText: {
    color: colors.surface,
    fontWeight: '900',
  },
  secondaryButton: {
    width: 118,
    alignItems: 'center',
    backgroundColor: colors.softBlue,
    borderRadius: 8,
    paddingVertical: 13,
  },
  secondaryButtonText: {
    color: colors.ink,
    fontWeight: '800',
  },
  smallText: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 10,
  },
});

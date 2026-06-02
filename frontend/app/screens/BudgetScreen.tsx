import React, { useCallback, useState } from 'react';
import { Alert, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import Screen from '../components/Screen';
import Section from '../components/Section';
import { BudgetStatus, deleteBudget, getBudgetStatuses, upsertBudget } from '../../database/budgets.service';
import { budgetAlert } from '../../features/budget/budgetRules';
import { CATEGORY_LABELS, Category, EXPENSE_CATEGORIES } from '../../utils/categories';
import { currency, currentMonth, percent } from '../../utils/format';
import { colors } from '../../utils/theme';

export default function BudgetScreen() {
  const [month, setMonth] = useState(currentMonth());
  const [category, setCategory] = useState<Category>('food');
  const [limit, setLimit] = useState('');
  const [statuses, setStatuses] = useState<BudgetStatus[]>([]);

  const load = useCallback(async () => {
    setStatuses(await getBudgetStatuses(month));
  }, [month]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const saveBudget = async () => {
    const limitAmount = Number.parseFloat(limit);
    if (!Number.isFinite(limitAmount) || limitAmount < 0) {
      Alert.alert('Invalid budget', 'Enter a zero or positive limit.');
      return;
    }
    await upsertBudget({ category, limitAmount, month });
    setLimit('');
    await load();
  };

  const removeBudget = async (id: string) => {
    await deleteBudget(id);
    await load();
  };

  return (
    <Screen>
      <Section title="Set Category Limit">
        <Text style={styles.label}>Month</Text>
        <TextInput style={styles.input} value={month} onChangeText={setMonth} placeholder="YYYY-MM" placeholderTextColor={colors.muted} />
        <Text style={styles.label}>Category</Text>
        <View style={styles.categoryGrid}>
          {EXPENSE_CATEGORIES.map((item) => (
            <TouchableOpacity
              key={item}
              style={[styles.categoryChip, category === item && styles.categoryActive]}
              onPress={() => setCategory(item)}
            >
              <Text style={[styles.categoryText, category === item && styles.categoryTextActive]}>{CATEGORY_LABELS[item]}</Text>
            </TouchableOpacity>
          ))}
        </View>
        <Text style={styles.label}>Limit</Text>
        <TextInput
          style={styles.input}
          value={limit}
          onChangeText={setLimit}
          keyboardType="decimal-pad"
          placeholder="0.00"
          placeholderTextColor={colors.muted}
        />
        <TouchableOpacity style={styles.primaryButton} onPress={saveBudget}>
          <Text style={styles.primaryButtonText}>Save Budget</Text>
        </TouchableOpacity>
      </Section>

      <Section title="Budget Alerts">
        {statuses.length === 0 ? (
          <Text style={styles.empty}>No budgets set for {month}.</Text>
        ) : (
          statuses.map((status) => (
            <View key={status.id} style={styles.budgetRow}>
              <View style={styles.budgetHeader}>
                <Text style={styles.budgetTitle}>{CATEGORY_LABELS[status.category]}</Text>
                <Text style={[styles.badge, status.exceeded && styles.badgeDanger]}>{budgetAlert(status)}</Text>
              </View>
              <View style={styles.bar}>
                <View
                  style={[
                    styles.fill,
                    {
                      width: `${Math.min(status.percentUsed, 100)}%`,
                      backgroundColor: status.exceeded ? colors.expense : colors.primary,
                    },
                  ]}
                />
              </View>
              <Text style={styles.detail}>
                {currency(status.spent)} of {currency(status.limitAmount)} used / {percent(status.percentUsed)}
              </Text>
              <TouchableOpacity onPress={() => removeBudget(status.id)}>
                <Text style={styles.deleteText}>Remove</Text>
              </TouchableOpacity>
            </View>
          ))
        )}
      </Section>
    </Screen>
  );
}

const styles = StyleSheet.create({
  label: {
    color: colors.ink,
    fontWeight: '800',
    marginBottom: 7,
  },
  input: {
    backgroundColor: colors.background,
    borderColor: colors.line,
    borderRadius: 8,
    borderWidth: 1,
    color: colors.ink,
    fontSize: 16,
    marginBottom: 12,
    padding: 12,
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
  primaryButton: {
    alignItems: 'center',
    backgroundColor: colors.primary,
    borderRadius: 8,
    paddingVertical: 13,
  },
  primaryButtonText: {
    color: colors.surface,
    fontWeight: '900',
  },
  budgetRow: {
    borderBottomColor: colors.line,
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingVertical: 10,
  },
  budgetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  budgetTitle: {
    color: colors.ink,
    fontWeight: '800',
  },
  badge: {
    color: colors.warning,
    fontWeight: '800',
  },
  badgeDanger: {
    color: colors.expense,
  },
  bar: {
    backgroundColor: colors.line,
    borderRadius: 4,
    height: 8,
    overflow: 'hidden',
  },
  fill: {
    height: 8,
  },
  detail: {
    color: colors.muted,
    fontSize: 12,
    marginTop: 6,
  },
  deleteText: {
    alignSelf: 'flex-end',
    color: colors.expense,
    fontWeight: '800',
    paddingTop: 4,
  },
  empty: {
    color: colors.muted,
  },
});

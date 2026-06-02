import React, { useCallback, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import Screen from '../components/Screen';
import Section from '../components/Section';
import {
  CategoryTotal,
  getCategoryTotals,
  getMonthlySummary,
  MonthlySummary,
} from '../../database/transactions.service';
import { categoryShare } from '../../features/analytics/analytics';
import { CATEGORY_LABELS } from '../../utils/categories';
import { currency, percent } from '../../utils/format';
import { colors } from '../../utils/theme';

export default function CategorySummaryScreen() {
  const [summary, setSummary] = useState<MonthlySummary | null>(null);
  const [totals, setTotals] = useState<CategoryTotal[]>([]);

  const load = useCallback(async () => {
    const [nextSummary, nextTotals] = await Promise.all([getMonthlySummary(), getCategoryTotals()]);
    setSummary(nextSummary);
    setTotals(nextTotals);
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  return (
    <Screen>
      <Section title="Expense Breakdown">
        <Text style={styles.helper}>
          {summary?.month ?? 'This month'} expenses: {currency(summary?.expenses ?? 0)}
        </Text>
        {totals.length === 0 ? (
          <Text style={styles.empty}>No expenses recorded this month.</Text>
        ) : (
          totals.map((total) => {
            const share = categoryShare(total, totals);
            return (
              <View key={total.category} style={styles.row}>
                <View style={styles.header}>
                  <Text style={styles.title}>{CATEGORY_LABELS[total.category]}</Text>
                  <Text style={styles.amount}>{currency(total.amount)}</Text>
                </View>
                <View style={styles.bar}>
                  <View style={[styles.fill, { width: `${Math.min(share, 100)}%` }]} />
                </View>
                <Text style={styles.share}>{percent(share)} of expenses</Text>
              </View>
            );
          })
        )}
      </Section>
    </Screen>
  );
}

const styles = StyleSheet.create({
  helper: {
    color: colors.muted,
    marginBottom: 12,
  },
  row: {
    borderBottomColor: colors.line,
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingVertical: 11,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  title: {
    color: colors.ink,
    fontWeight: '800',
  },
  amount: {
    color: colors.expense,
    fontWeight: '800',
  },
  bar: {
    backgroundColor: colors.line,
    borderRadius: 4,
    height: 8,
    overflow: 'hidden',
  },
  fill: {
    backgroundColor: colors.primary,
    height: 8,
  },
  share: {
    color: colors.muted,
    fontSize: 12,
    marginTop: 6,
  },
  empty: {
    color: colors.muted,
  },
});

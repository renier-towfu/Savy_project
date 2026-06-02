import React, { useCallback, useState } from 'react';
import { RefreshControl, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import Screen from '../components/Screen';
import Section from '../components/Section';
import TransactionRow from '../components/TransactionRow';
import { getBudgetStatuses } from '../../database/budgets.service';
import {
  getCategoryTotals,
  getMonthlySummary,
  listTransactions,
  MonthlySummary,
} from '../../database/transactions.service';
import { savingsRate, topCategory } from '../../features/analytics/analytics';
import { CATEGORY_LABELS, Transaction } from '../../utils/categories';
import { currency, percent } from '../../utils/format';
import { colors } from '../../utils/theme';

export default function DashboardScreen() {
  const navigation = useNavigation<any>();
  const [summary, setSummary] = useState<MonthlySummary | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [top, setTop] = useState<{ category: Transaction['category']; amount: number } | null>(null);
  const [budgetAlerts, setBudgetAlerts] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const [nextSummary, nextTransactions, totals, budgets] = await Promise.all([
      getMonthlySummary(),
      listTransactions(),
      getCategoryTotals(),
      getBudgetStatuses(),
    ]);
    setSummary(nextSummary);
    setTransactions(nextTransactions.slice(0, 5));
    setTop(topCategory(totals));
    setBudgetAlerts(budgets.filter((budget) => budget.exceeded || budget.percentUsed >= 80).length);
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const refresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const balance = summary?.balance ?? 0;
  const rate = summary ? savingsRate(summary) : 0;

  return (
    <Screen refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}>
      <View style={styles.balanceCard}>
        <Text style={styles.label}>Monthly Balance</Text>
        <Text style={[styles.balance, { color: balance >= 0 ? colors.income : colors.expense }]}>
          {balance < 0 ? '-' : ''}
          {currency(balance)}
        </Text>
        <Text style={styles.month}>{summary?.month ?? 'This month'}</Text>
        <View style={styles.stats}>
          <View>
            <Text style={styles.statLabel}>Income</Text>
            <Text style={[styles.statValue, { color: colors.income }]}>{currency(summary?.income ?? 0)}</Text>
          </View>
          <View>
            <Text style={styles.statLabel}>Expenses</Text>
            <Text style={[styles.statValue, { color: colors.expense }]}>{currency(summary?.expenses ?? 0)}</Text>
          </View>
        </View>
      </View>

      <View style={styles.quickRow}>
        <TouchableOpacity style={styles.primaryButton} onPress={() => navigation.navigate('Add')}>
          <Text style={styles.primaryButtonText}>Add Transaction</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.secondaryButton} onPress={() => navigation.navigate('Budget')}>
          <Text style={styles.secondaryButtonText}>Budgets</Text>
        </TouchableOpacity>
      </View>

      <Section title="Monthly Summary">
        <View style={styles.metricRow}>
          <Text style={styles.metricLabel}>Savings rate</Text>
          <Text style={styles.metricValue}>{percent(rate)}</Text>
        </View>
        <View style={styles.metricRow}>
          <Text style={styles.metricLabel}>Top category</Text>
          <Text style={styles.metricValue}>{top ? CATEGORY_LABELS[top.category] : 'None yet'}</Text>
        </View>
        <View style={styles.metricRow}>
          <Text style={styles.metricLabel}>Budget alerts</Text>
          <Text style={[styles.metricValue, { color: budgetAlerts > 0 ? colors.warning : colors.income }]}>
            {budgetAlerts}
          </Text>
        </View>
      </Section>

      <Section title="Recent Transactions">
        {transactions.length === 0 ? (
          <Text style={styles.empty}>No transactions yet. Add income or an expense to start tracking.</Text>
        ) : (
          transactions.map((transaction) => (
            <TransactionRow
              key={transaction.id}
              transaction={transaction}
              onPress={() => navigation.navigate('EditTransaction', { transactionId: transaction.id })}
            />
          ))
        )}
      </Section>
    </Screen>
  );
}

const styles = StyleSheet.create({
  balanceCard: {
    backgroundColor: colors.surface,
    borderRadius: 8,
    padding: 18,
    marginBottom: 12,
  },
  label: {
    color: colors.muted,
    fontSize: 13,
    fontWeight: '700',
  },
  balance: {
    fontSize: 34,
    fontWeight: '900',
    marginTop: 4,
  },
  month: {
    color: colors.muted,
    marginTop: 2,
  },
  stats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 18,
  },
  statLabel: {
    color: colors.muted,
    fontSize: 12,
  },
  statValue: {
    fontWeight: '800',
    marginTop: 4,
  },
  quickRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
  },
  primaryButton: {
    flex: 1,
    backgroundColor: colors.primary,
    borderRadius: 8,
    paddingVertical: 13,
    alignItems: 'center',
  },
  primaryButtonText: {
    color: colors.surface,
    fontWeight: '800',
  },
  secondaryButton: {
    width: 120,
    backgroundColor: colors.softBlue,
    borderRadius: 8,
    paddingVertical: 13,
    alignItems: 'center',
  },
  secondaryButtonText: {
    color: colors.ink,
    fontWeight: '800',
  },
  metricRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  metricLabel: {
    color: colors.muted,
  },
  metricValue: {
    color: colors.ink,
    fontWeight: '800',
  },
  empty: {
    color: colors.muted,
    lineHeight: 20,
  },
});

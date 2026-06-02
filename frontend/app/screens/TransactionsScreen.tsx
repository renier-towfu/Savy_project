import React, { useCallback, useState } from 'react';
import { Alert, RefreshControl, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import Screen from '../components/Screen';
import Section from '../components/Section';
import TransactionRow from '../components/TransactionRow';
import { deleteTransaction, listTransactions } from '../../database/transactions.service';
import { Transaction, TransactionType } from '../../utils/categories';
import { colors } from '../../utils/theme';

type Filter = 'all' | TransactionType;

export default function TransactionsScreen() {
  const navigation = useNavigation<any>();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [filter, setFilter] = useState<Filter>('all');
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    setTransactions(await listTransactions());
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

  const filtered = transactions.filter((transaction) => filter === 'all' || transaction.type === filter);

  const remove = (transaction: Transaction) => {
    Alert.alert('Delete transaction?', transaction.description || 'This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await deleteTransaction(transaction.id);
          await load();
        },
      },
    ]);
  };

  return (
    <Screen refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}>
      <View style={styles.filterRow}>
        {(['all', 'expense', 'income'] as Filter[]).map((item) => (
          <TouchableOpacity key={item} style={[styles.filter, filter === item && styles.filterActive]} onPress={() => setFilter(item)}>
            <Text style={[styles.filterText, filter === item && styles.filterTextActive]}>{item}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <Section>
        {filtered.length === 0 ? (
          <Text style={styles.empty}>No matching transactions.</Text>
        ) : (
          filtered.map((transaction) => (
            <View key={transaction.id}>
              <TransactionRow
                transaction={transaction}
                onPress={() => navigation.navigate('EditTransaction', { transactionId: transaction.id })}
              />
              <TouchableOpacity style={styles.deleteButton} onPress={() => remove(transaction)}>
                <Text style={styles.deleteText}>Delete</Text>
              </TouchableOpacity>
            </View>
          ))
        )}
      </Section>
    </Screen>
  );
}

const styles = StyleSheet.create({
  filterRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  filter: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 8,
    paddingVertical: 10,
  },
  filterActive: {
    backgroundColor: colors.primary,
  },
  filterText: {
    color: colors.muted,
    fontWeight: '800',
    textTransform: 'capitalize',
  },
  filterTextActive: {
    color: colors.surface,
  },
  deleteButton: {
    alignSelf: 'flex-end',
    paddingBottom: 8,
  },
  deleteText: {
    color: colors.expense,
    fontWeight: '800',
  },
  empty: {
    color: colors.muted,
  },
});

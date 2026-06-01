import React, { useEffect, useState } from 'react';
import {
  View, Text, FlatList, TouchableOpacity, StyleSheet, Alert,
} from 'react-native';
import { useTransactionStore } from '../store';
import { COLORS, FONTS, RADIUS, SHADOW } from '../utils/theme';
import type { Transaction } from '../../shared/types';

const fmt = (n: number) => `₱${n.toLocaleString('en-PH', { minimumFractionDigits: 2 })}`;
const CAT_ICONS: Record<string, string> = {
  food:'🍔', transport:'🚌', housing:'🏠', entertainment:'🎬',
  health:'💊', education:'📚', shopping:'🛍', utilities:'💡',
  salary:'💼', freelance:'💻', investment:'📈', savings:'🏦', other:'💰',
};

export default function TransactionsScreen({ navigation }: any) {
  const { transactions, fetchAll, deleteTransaction, loading } = useTransactionStore();
  const [filter, setFilter] = useState<'all' | 'income' | 'expense'>('all');

  useEffect(() => { fetchAll(); }, []);

  const filtered = filter === 'all' ? transactions : transactions.filter(t => t.type === filter);

  const handleDelete = (tx: Transaction) => {
    Alert.alert('Delete Transaction', `Delete "${tx.description || tx.category}" (${fmt(tx.amount)})?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteTransaction(tx.id) },
    ]);
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>All Transactions</Text>
        <TouchableOpacity style={styles.addBtn} onPress={() => navigation.navigate('AddTransaction')}>
          <Text style={styles.addBtnText}>+ Add</Text>
        </TouchableOpacity>
      </View>

      {/* Filter tabs */}
      <View style={styles.filterRow}>
        {(['all', 'income', 'expense'] as const).map(f => (
          <TouchableOpacity
            key={f}
            style={[styles.filterBtn, filter === f && styles.filterBtnActive]}
            onPress={() => setFilter(f)}
          >
            <Text style={[styles.filterBtnText, filter === f && styles.filterBtnTextActive]}>
              {f === 'all' ? 'All' : f === 'income' ? '↑ Income' : '↓ Expense'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <FlatList
        data={filtered}
        keyExtractor={t => t.id}
        contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
        refreshing={loading}
        onRefresh={fetchAll}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>📋</Text>
            <Text style={styles.emptyTitle}>No Transactions</Text>
            <Text style={styles.emptyText}>Tap "+ Add" to log your first transaction.</Text>
          </View>
        }
        renderItem={({ item: tx }) => (
          <View style={styles.txCard}>
            <View style={styles.iconBox}>
              <Text style={styles.txIcon}>{CAT_ICONS[tx.category] ?? '💸'}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.txDesc}>{tx.description || tx.category}</Text>
              <Text style={styles.txMeta}>{tx.category} · {tx.date}</Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={[styles.txAmount, { color: tx.type === 'income' ? COLORS.success : COLORS.danger }]}>
                {tx.type === 'income' ? '+' : '-'}{fmt(tx.amount)}
              </Text>
              <TouchableOpacity onPress={() => handleDelete(tx)}>
                <Text style={styles.deleteBtn}>🗑</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container:          { flex: 1, backgroundColor: COLORS.bg },
  header:             { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', margin: 16 },
  title:              { fontFamily: FONTS.heading, fontSize: 22, color: COLORS.text, fontWeight: '800' },
  addBtn:             { backgroundColor: COLORS.accent, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20 },
  addBtnText:         { fontFamily: FONTS.heading, fontSize: 14, color: '#fff', fontWeight: '600' },
  filterRow:          { flexDirection: 'row', marginHorizontal: 16, marginBottom: 8, backgroundColor: COLORS.card, borderRadius: RADIUS.sm, padding: 4, ...SHADOW.xs },
  filterBtn:          { flex: 1, paddingVertical: 8, borderRadius: RADIUS.sm - 2, alignItems: 'center' },
  filterBtnActive:    { backgroundColor: COLORS.accent },
  filterBtnText:      { fontFamily: FONTS.heading, fontSize: 13, color: COLORS.textMuted, fontWeight: '600' },
  filterBtnTextActive:{ color: '#fff' },
  txCard:             { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.card, borderRadius: RADIUS.sm, padding: 12, marginBottom: 8, ...SHADOW.xs },
  iconBox:            { width: 40, height: 40, borderRadius: 12, backgroundColor: COLORS.bg, alignItems: 'center', justifyContent: 'center', marginRight: 10 },
  txIcon:             { fontSize: 20 },
  txDesc:             { fontFamily: FONTS.heading, fontSize: 14, color: COLORS.text, fontWeight: '600' },
  txMeta:             { fontFamily: FONTS.body, fontSize: 11, color: COLORS.textMuted, marginTop: 2, textTransform: 'capitalize' },
  txAmount:           { fontFamily: FONTS.mono, fontSize: 15, fontWeight: '700' },
  deleteBtn:          { fontSize: 16, marginTop: 4 },
  emptyState:         { alignItems: 'center', paddingTop: 48 },
  emptyIcon:          { fontSize: 48, marginBottom: 12 },
  emptyTitle:         { fontFamily: FONTS.heading, fontSize: 18, color: COLORS.text, fontWeight: '700', marginBottom: 8 },
  emptyText:          { fontFamily: FONTS.body, fontSize: 14, color: COLORS.textMuted, textAlign: 'center' },
});

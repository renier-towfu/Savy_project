import React, { useEffect } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  RefreshControl, StatusBar,
} from 'react-native';
import { useTransactionStore, useAIStore } from '../store';
import { COLORS, FONTS, RADIUS, SHADOW } from '../utils/theme';

const fmt = (n: number) =>
  `₱${Math.abs(n).toLocaleString('en-PH', { minimumFractionDigits: 2 })}`;

export default function DashboardScreen({ navigation }: any) {
  const { summary, fetchSummary, transactions, fetchAll, loading } = useTransactionStore();
  const { healthScore, fetchHealthScore } = useAIStore();

  const refresh = async () => {
    await Promise.all([fetchAll(), fetchSummary(), fetchHealthScore()]);
  };

  useEffect(() => { refresh(); }, []);

  const balance = summary?.balance ?? 0;
  const income  = summary?.income ?? 0;
  const expenses = summary?.expenses ?? 0;
  const score   = healthScore?.score ?? 0;
  const grade   = healthScore?.grade ?? '—';

  const scoreColor =
    score >= 70 ? COLORS.success :
    score >= 50 ? COLORS.warning : COLORS.danger;

  const recentTxs = transactions.slice(0, 5);

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={{ paddingBottom: 32 }}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={refresh} tintColor={COLORS.accent} />}
    >
      <StatusBar barStyle="light-content" backgroundColor={COLORS.primary} />

      {/* Hero balance card */}
      <View style={styles.heroCard}>
        <Text style={styles.heroLabel}>Net Balance</Text>
        <Text style={[styles.heroAmount, { color: balance >= 0 ? COLORS.success : COLORS.danger }]}>
          {balance < 0 ? '-' : ''}{fmt(balance)}
        </Text>
        <Text style={styles.heroMonth}>{summary?.month ?? '—'}</Text>

        <View style={styles.heroRow}>
          <View style={styles.heroStat}>
            <Text style={styles.heroStatLabel}>↑ Income</Text>
            <Text style={[styles.heroStatValue, { color: COLORS.success }]}>{fmt(income)}</Text>
          </View>
          <View style={styles.heroDivider} />
          <View style={styles.heroStat}>
            <Text style={styles.heroStatLabel}>↓ Expenses</Text>
            <Text style={[styles.heroStatValue, { color: COLORS.danger }]}>{fmt(expenses)}</Text>
          </View>
        </View>
      </View>

      {/* Health score pill */}
      {healthScore && (
        <TouchableOpacity style={styles.healthCard} onPress={() => navigation.navigate('Insights')}>
          <View>
            <Text style={styles.healthLabel}>Financial Health</Text>
            <Text style={styles.healthReason}>{healthScore.reasons[0]}</Text>
          </View>
          <View style={[styles.scoreBadge, { backgroundColor: scoreColor }]}>
            <Text style={styles.scoreNum}>{score}</Text>
            <Text style={styles.scoreGrade}>{grade}</Text>
          </View>
        </TouchableOpacity>
      )}

      {/* Savings rate */}
      {summary && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Savings Rate</Text>
          <View style={styles.rateBar}>
            <View style={[styles.rateFill, {
              width: `${Math.min(summary.savings_rate, 100)}%`,
              backgroundColor: summary.savings_rate >= 20 ? COLORS.success : summary.savings_rate >= 10 ? COLORS.warning : COLORS.danger,
            }]} />
          </View>
          <Text style={styles.rateLabel}>{summary.savings_rate.toFixed(1)}% saved this month</Text>
        </View>
      )}

      {/* Quick actions */}
      <View style={styles.quickRow}>
        {[
          { label: '+ Transaction', screen: 'AddTransaction', color: COLORS.accent },
          { label: '📊 Budgets', screen: 'Budget', color: COLORS.secondary },
          { label: '🎯 Goals', screen: 'Goals', color: COLORS.purple },
          { label: '🤖 AI Chat', screen: 'Assistant', color: COLORS.teal },
        ].map(btn => (
          <TouchableOpacity
            key={btn.screen}
            style={[styles.quickBtn, { backgroundColor: btn.color }]}
            onPress={() => navigation.navigate(btn.screen)}
          >
            <Text style={styles.quickBtnText}>{btn.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Recent transactions */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Recent Transactions</Text>
          <TouchableOpacity onPress={() => navigation.navigate('Transactions')}>
            <Text style={styles.seeAll}>See all →</Text>
          </TouchableOpacity>
        </View>
        {recentTxs.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>No transactions yet.</Text>
            <TouchableOpacity onPress={() => navigation.navigate('AddTransaction')}>
              <Text style={styles.emptyAction}>Add your first transaction →</Text>
            </TouchableOpacity>
          </View>
        ) : (
          recentTxs.map(tx => (
            <View key={tx.id} style={styles.txRow}>
              <View style={[styles.txDot, { backgroundColor: tx.type === 'income' ? COLORS.success : COLORS.danger }]} />
              <View style={{ flex: 1 }}>
                <Text style={styles.txDesc}>{tx.description || tx.category}</Text>
                <Text style={styles.txMeta}>{tx.category} · {tx.date}</Text>
              </View>
              <Text style={[styles.txAmount, { color: tx.type === 'income' ? COLORS.success : COLORS.danger }]}>
                {tx.type === 'income' ? '+' : '-'}{fmt(tx.amount)}
              </Text>
            </View>
          ))
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container:       { flex: 1, backgroundColor: COLORS.bg },
  heroCard:        { backgroundColor: COLORS.primary, padding: 24, margin: 16, borderRadius: RADIUS.lg, ...SHADOW.md },
  heroLabel:       { color: 'rgba(255,255,255,0.7)', fontFamily: FONTS.body, fontSize: 13, marginBottom: 4 },
  heroAmount:      { fontFamily: FONTS.display, fontSize: 38, fontWeight: '800', marginBottom: 2 },
  heroMonth:       { color: 'rgba(255,255,255,0.5)', fontFamily: FONTS.body, fontSize: 12, marginBottom: 20 },
  heroRow:         { flexDirection: 'row', alignItems: 'center' },
  heroStat:        { flex: 1, alignItems: 'center' },
  heroStatLabel:   { color: 'rgba(255,255,255,0.6)', fontFamily: FONTS.body, fontSize: 11 },
  heroStatValue:   { fontFamily: FONTS.mono, fontSize: 16, fontWeight: '700', marginTop: 2 },
  heroDivider:     { width: 1, height: 36, backgroundColor: 'rgba(255,255,255,0.2)' },
  healthCard:      { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: COLORS.card, margin: 16, marginTop: 0, padding: 16, borderRadius: RADIUS.md, ...SHADOW.sm },
  healthLabel:     { fontFamily: FONTS.heading, fontSize: 14, color: COLORS.text, fontWeight: '600' },
  healthReason:    { fontFamily: FONTS.body, fontSize: 12, color: COLORS.textMuted, marginTop: 2, maxWidth: 200 },
  scoreBadge:      { borderRadius: 12, padding: 10, alignItems: 'center', minWidth: 64 },
  scoreNum:        { fontFamily: FONTS.display, fontSize: 22, fontWeight: '800', color: '#fff' },
  scoreGrade:      { fontFamily: FONTS.body, fontSize: 10, color: 'rgba(255,255,255,0.8)', marginTop: -2 },
  section:         { marginHorizontal: 16, marginBottom: 16 },
  sectionHeader:   { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  sectionTitle:    { fontFamily: FONTS.heading, fontSize: 15, color: COLORS.text, fontWeight: '700' },
  seeAll:          { fontFamily: FONTS.body, fontSize: 13, color: COLORS.accent },
  rateBar:         { height: 8, backgroundColor: COLORS.border, borderRadius: 4, overflow: 'hidden', marginBottom: 6 },
  rateFill:        { height: '100%', borderRadius: 4 },
  rateLabel:       { fontFamily: FONTS.body, fontSize: 12, color: COLORS.textMuted },
  quickRow:        { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: 12, marginBottom: 16, gap: 8 },
  quickBtn:        { flex: 1, minWidth: '45%', padding: 14, borderRadius: RADIUS.md, alignItems: 'center' },
  quickBtnText:    { fontFamily: FONTS.heading, fontSize: 13, color: '#fff', fontWeight: '600' },
  txRow:           { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.card, padding: 12, borderRadius: RADIUS.sm, marginBottom: 8, ...SHADOW.xs },
  txDot:           { width: 10, height: 10, borderRadius: 5, marginRight: 10 },
  txDesc:          { fontFamily: FONTS.heading, fontSize: 14, color: COLORS.text, fontWeight: '600' },
  txMeta:          { fontFamily: FONTS.body, fontSize: 11, color: COLORS.textMuted, marginTop: 2 },
  txAmount:        { fontFamily: FONTS.mono, fontSize: 14, fontWeight: '700' },
  emptyState:      { alignItems: 'center', padding: 32, backgroundColor: COLORS.card, borderRadius: RADIUS.md },
  emptyText:       { fontFamily: FONTS.body, fontSize: 14, color: COLORS.textMuted, marginBottom: 8 },
  emptyAction:     { fontFamily: FONTS.heading, fontSize: 14, color: COLORS.accent },
});

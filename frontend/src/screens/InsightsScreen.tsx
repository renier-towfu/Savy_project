import React, { useEffect } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet, RefreshControl,
} from 'react-native';
import { useAIStore } from '../store';
import { COLORS, FONTS, RADIUS, SHADOW } from '../utils/theme';

const SEVERITY_COLORS = {
  low:    { bg: '#f0fdf4', border: '#86efac', text: COLORS.success },
  medium: { bg: '#fffbeb', border: '#fcd34d', text: COLORS.warning },
  high:   { bg: '#fef2f2', border: '#fca5a5', text: COLORS.danger },
};

const TYPE_ICONS: Record<string, string> = {
  warning:        '⚠️',
  recommendation: '💡',
  summary:        '📊',
  achievement:    '🏆',
};

export default function InsightsScreen() {
  const { insights, healthScore, loading, generateInsights, fetchInsights, fetchHealthScore } = useAIStore();

  const refresh = async () => {
    await Promise.all([generateInsights(), fetchHealthScore()]);
  };

  useEffect(() => { refresh(); }, []);

  const scoreColor =
    (healthScore?.score ?? 0) >= 70 ? COLORS.success :
    (healthScore?.score ?? 0) >= 50 ? COLORS.warning : COLORS.danger;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={{ paddingBottom: 32 }}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={refresh} tintColor={COLORS.accent} />}
    >
      <View style={styles.header}>
        <Text style={styles.title}>AI Insights</Text>
        <TouchableOpacity style={styles.refreshBtn} onPress={refresh}>
          <Text style={styles.refreshBtnText}>↻ Refresh</Text>
        </TouchableOpacity>
      </View>

      {/* Health Score Card */}
      {healthScore && (
        <View style={[styles.healthCard, { borderLeftColor: scoreColor }]}>
          <View style={{ flex: 1 }}>
            <Text style={styles.healthTitle}>Financial Health Score</Text>
            <Text style={styles.healthMonth}>{healthScore.month}</Text>
            {healthScore.reasons.map((r, i) => (
              <Text key={i} style={styles.healthReason}>· {r}</Text>
            ))}
          </View>
          <View style={[styles.scoreCircle, { borderColor: scoreColor }]}>
            <Text style={[styles.scoreNum, { color: scoreColor }]}>{healthScore.score}</Text>
            <Text style={[styles.scoreGrade, { color: scoreColor }]}>{healthScore.grade}</Text>
          </View>
        </View>
      )}

      {/* Insights list */}
      {insights.length === 0 && !loading ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyIcon}>🤖</Text>
          <Text style={styles.emptyTitle}>No Insights Yet</Text>
          <Text style={styles.emptyText}>Add transactions to generate AI-powered insights.</Text>
        </View>
      ) : (
        insights.map(insight => {
          const colors = SEVERITY_COLORS[insight.severity] ?? SEVERITY_COLORS.low;
          return (
            <View key={insight.id} style={[styles.card, { backgroundColor: colors.bg, borderLeftColor: colors.border }]}>
              <View style={styles.cardHeader}>
                <Text style={styles.insightIcon}>{TYPE_ICONS[insight.type] ?? '📌'}</Text>
                <Text style={[styles.insightTitle, { color: colors.text }]}>{insight.title}</Text>
              </View>
              <Text style={styles.insightMsg}>{insight.message}</Text>
              <Text style={styles.insightTime}>
                {new Date(insight.generated_at).toLocaleTimeString('en-PH', { hour: '2-digit', minute: '2-digit' })}
              </Text>
            </View>
          );
        })
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container:     { flex: 1, backgroundColor: COLORS.bg },
  header:        { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', margin: 16 },
  title:         { fontFamily: FONTS.heading, fontSize: 22, color: COLORS.text, fontWeight: '800' },
  refreshBtn:    { backgroundColor: COLORS.card, paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20, ...SHADOW.xs },
  refreshBtnText:{ fontFamily: FONTS.heading, fontSize: 13, color: COLORS.accent, fontWeight: '600' },
  healthCard:    { marginHorizontal: 16, marginBottom: 16, backgroundColor: COLORS.card, borderRadius: RADIUS.md, padding: 16, flexDirection: 'row', alignItems: 'center', borderLeftWidth: 4, ...SHADOW.sm },
  healthTitle:   { fontFamily: FONTS.heading, fontSize: 15, color: COLORS.text, fontWeight: '700' },
  healthMonth:   { fontFamily: FONTS.body, fontSize: 11, color: COLORS.textMuted, marginBottom: 6 },
  healthReason:  { fontFamily: FONTS.body, fontSize: 12, color: COLORS.textMuted, marginTop: 2 },
  scoreCircle:   { width: 72, height: 72, borderRadius: 36, borderWidth: 3, alignItems: 'center', justifyContent: 'center', marginLeft: 12 },
  scoreNum:      { fontFamily: FONTS.display, fontSize: 24, fontWeight: '800' },
  scoreGrade:    { fontFamily: FONTS.body, fontSize: 10, fontWeight: '600', marginTop: -2 },
  card:          { marginHorizontal: 16, marginBottom: 10, borderRadius: RADIUS.md, padding: 14, borderLeftWidth: 4 },
  cardHeader:    { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
  insightIcon:   { fontSize: 18, marginRight: 8 },
  insightTitle:  { fontFamily: FONTS.heading, fontSize: 14, fontWeight: '700', flex: 1 },
  insightMsg:    { fontFamily: FONTS.body, fontSize: 13, color: COLORS.text, lineHeight: 19 },
  insightTime:   { fontFamily: FONTS.body, fontSize: 10, color: COLORS.textMuted, marginTop: 6, textAlign: 'right' },
  emptyState:    { margin: 32, alignItems: 'center' },
  emptyIcon:     { fontSize: 48, marginBottom: 12 },
  emptyTitle:    { fontFamily: FONTS.heading, fontSize: 18, color: COLORS.text, fontWeight: '700', marginBottom: 8 },
  emptyText:     { fontFamily: FONTS.body, fontSize: 14, color: COLORS.textMuted, textAlign: 'center' },
});

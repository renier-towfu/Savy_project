import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Transaction, CATEGORY_LABELS } from '../../utils/categories';
import { signedCurrency } from '../../utils/format';
import { colors } from '../../utils/theme';

type Props = {
  transaction: Transaction;
  onPress?: () => void;
};

export default function TransactionRow({ transaction, onPress }: Props) {
  const amountColor = transaction.type === 'income' ? colors.income : colors.expense;

  return (
    <TouchableOpacity style={styles.row} onPress={onPress} disabled={!onPress}>
      <View style={[styles.dot, { backgroundColor: amountColor }]} />
      <View style={styles.main}>
        <Text style={styles.description} numberOfLines={1}>
          {transaction.description || CATEGORY_LABELS[transaction.category]}
        </Text>
        <Text style={styles.meta}>
          {CATEGORY_LABELS[transaction.category]} / {transaction.date}
        </Text>
      </View>
      <Text style={[styles.amount, { color: amountColor }]}>
        {signedCurrency(transaction.amount, transaction.type)}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomColor: colors.line,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 10,
  },
  main: {
    flex: 1,
    minWidth: 0,
  },
  description: {
    color: colors.ink,
    fontSize: 14,
    fontWeight: '700',
  },
  meta: {
    color: colors.muted,
    fontSize: 12,
    marginTop: 2,
  },
  amount: {
    fontSize: 13,
    fontWeight: '800',
    marginLeft: 8,
  },
});

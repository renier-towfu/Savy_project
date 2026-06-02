import React from 'react';
import { RefreshControlProps, SafeAreaView, ScrollView, StyleSheet, ViewStyle } from 'react-native';
import { colors } from '../../utils/theme';

type Props = {
  children: React.ReactNode;
  scroll?: boolean;
  style?: ViewStyle;
  refreshControl?: React.ReactElement<RefreshControlProps>;
};

export default function Screen({ children, scroll = true, style, refreshControl }: Props) {
  if (!scroll) {
    return <SafeAreaView style={[styles.screen, style]}>{children}</SafeAreaView>;
  }

  return (
    <SafeAreaView style={[styles.screen, style]}>
      <ScrollView contentContainerStyle={styles.content} refreshControl={refreshControl}>
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: 16,
    paddingBottom: 40,
  },
});

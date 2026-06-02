import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Text } from 'react-native';

import AddTransactionScreen from '../screens/AddTransactionScreen';
import BudgetScreen from '../screens/BudgetScreen';
import CategorySummaryScreen from '../screens/CategorySummaryScreen';
import DashboardScreen from '../screens/DashboardScreen';
import TransactionsScreen from '../screens/TransactionsScreen';
import { colors } from '../../utils/theme';

export type RootStackParamList = {
  MainTabs: undefined;
  EditTransaction: { transactionId: string };
};

export type TabParamList = {
  Dashboard: undefined;
  Add: undefined;
  History: undefined;
  Budget: undefined;
  Categories: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<TabParamList>();

const tabIcons: Record<keyof TabParamList, string> = {
  Dashboard: '$',
  Add: '+',
  History: '=',
  Budget: '%',
  Categories: '#',
};

function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ color }) => (
          <Text style={{ color, fontSize: 18, fontWeight: '800' }}>{tabIcons[route.name]}</Text>
        ),
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.line,
          height: 62,
          paddingBottom: 8,
          paddingTop: 6,
        },
        headerStyle: { backgroundColor: colors.surface },
        headerTintColor: colors.ink,
        headerTitleStyle: { fontWeight: '800' },
      })}
    >
      <Tab.Screen name="Dashboard" component={DashboardScreen} options={{ title: 'PocketPilot' }} />
      <Tab.Screen name="Add" component={AddTransactionScreen} options={{ title: 'Add Transaction' }} />
      <Tab.Screen name="History" component={TransactionsScreen} options={{ title: 'Transaction History' }} />
      <Tab.Screen name="Budget" component={BudgetScreen} options={{ title: 'Budget Tracker' }} />
      <Tab.Screen name="Categories" component={CategorySummaryScreen} options={{ title: 'Category Summary' }} />
    </Tab.Navigator>
  );
}

export default function AppNavigator() {
  return (
    <NavigationContainer>
      <Stack.Navigator
        screenOptions={{
          headerStyle: { backgroundColor: colors.surface },
          headerTintColor: colors.ink,
          headerTitleStyle: { fontWeight: '800' },
        }}
      >
        <Stack.Screen name="MainTabs" component={MainTabs} options={{ headerShown: false }} />
        <Stack.Screen
          name="EditTransaction"
          component={AddTransactionScreen}
          options={{ title: 'Edit Transaction' }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

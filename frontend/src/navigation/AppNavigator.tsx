// @ts-nocheck
import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Text } from 'react-native';

import DashboardScreen     from '../screens/DashboardScreen';
import TransactionsScreen  from '../screens/TransactionsScreen';
import AddTransactionScreen from '../screens/AddTransactionScreen';
import BudgetScreen        from '../screens/BudgetScreen';
import GoalsScreen         from '../screens/GoalsScreen';
import InsightsScreen      from '../screens/InsightsScreen';
import AssistantScreen     from '../screens/AssistantScreen';

import { COLORS, FONTS } from '../utils/theme';

const Tab   = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

const TAB_ICONS: Record<string, string> = {
  Dashboard:   '🏠',
  Transactions:'💳',
  Budget:      '📊',
  Goals:       '🎯',
  Insights:    '🤖',
  Assistant:   '💬',
};

function TabNavigator() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: () => (
          <Text style={{ fontSize: 20 }}>{TAB_ICONS[route.name] ?? '•'}</Text>
        ),
        tabBarLabel: ({ focused }) => (
          <Text style={{
            fontFamily: FONTS.heading,
            fontSize: 10,
            color: focused ? COLORS.accent : COLORS.textMuted,
            fontWeight: focused ? '700' : '400',
          }}>
            {route.name}
          </Text>
        ),
        tabBarStyle:       { backgroundColor: COLORS.card, borderTopColor: COLORS.border, height: 60, paddingBottom: 6 },
        headerStyle:       { backgroundColor: COLORS.primary },
        headerTintColor:   '#fff',
        headerTitleStyle:  { fontFamily: FONTS.heading, fontWeight: '700' },
      })}
    >
      <Tab.Screen name="Dashboard"    component={DashboardScreen}    options={{ title: 'PocketPilot' }} />
      <Tab.Screen name="Transactions" component={TransactionsScreen} />
      <Tab.Screen name="Budget"       component={BudgetScreen}       />
      <Tab.Screen name="Goals"        component={GoalsScreen}        />
      <Tab.Screen name="Insights"     component={InsightsScreen}     />
      <Tab.Screen name="Assistant"    component={AssistantScreen}    />
    </Tab.Navigator>
  );
}

export default function AppNavigator() {
  return (
    <NavigationContainer>
      <Stack.Navigator>
        <Stack.Screen name="Main" component={TabNavigator} options={{ headerShown: false }} />
        <Stack.Screen
          name="AddTransaction"
          component={AddTransactionScreen}
          options={{
            title: 'Add Transaction',
            headerStyle: { backgroundColor: COLORS.primary },
            headerTintColor: '#fff',
            headerTitleStyle: { fontFamily: FONTS.heading, fontWeight: '700' },
          }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

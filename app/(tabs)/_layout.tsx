import { useEffect } from 'react';
import { Tabs } from 'expo-router';
import { StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '@/constants/theme';
import { authService } from '@/services/authService';

export default function TabsLayout() {

  useEffect(() => {
    authService.getToken().then((token) => {
      if (!token) {
        authService.logout();
        return;
      }
    });
  }, []);

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: styles.tabBar,
        tabBarShowLabel: false,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          tabBarIcon: ({ focused, size }) => (
            <Ionicons
              name={focused ? 'home' : 'home-outline'}
              size={size || 24}
              color={focused ? Colors.text.cyan : Colors.text.secondary}
            />
          ),
        }}
      />

      <Tabs.Screen
        name="alerts"
        options={{
          tabBarIcon: ({ focused, size }) => (
            <Ionicons
              name={focused ? 'alert-circle' : 'alert-circle-outline'}
              size={size || 24}
              color={focused ? Colors.text.cyan : Colors.text.secondary}
            />
          ),
        }}
      />

      <Tabs.Screen
        name="sensors"
        options={{
          tabBarIcon: ({ focused, size }) => (
            <Ionicons
              name={focused ? 'hardware-chip' : 'hardware-chip-outline'}
              size={size || 24}
              color={focused ? Colors.text.cyan : Colors.text.secondary}
            />
          ),
        }}
      />

      <Tabs.Screen
        name="plan"
        options={{
          tabBarIcon: ({ focused, size }) => (
            <Ionicons
              name={focused ? 'card' : 'card-outline'}
              size={size || 24}
              color={focused ? Colors.text.cyan : Colors.text.secondary}
            />
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: Colors.background.secondary,
    borderTopColor: Colors.border.primary,
    borderTopWidth: 0.5,
    height: 60,
    paddingBottom: 8,
    paddingTop: 8,
  },
});
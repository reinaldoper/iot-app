import { useEffect, useState } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { StatusBar } from 'expo-status-bar';
import { useAuthStore } from '../store/authStore';
import { authService } from '../services/authService';
import { Colors } from '../constants/theme';
import { api } from '@/services/api';


const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, staleTime: 30000 },
  },
});

function RouteGuard() {
  const { isAuthenticated, setUser } = useAuthStore();
  const segments = useSegments();
  const router = useRouter();
  const [userLoaded, setUserLoaded] = useState(false);

  useEffect(() => {
    async function restoreSession() {
      const user = await authService.getStoredUser();

      if (user) {
        try {
          await api.get('/api/plan');
          setUser(user);
        } catch (e) {
          await authService.logout();
        }
      }

      setUserLoaded(true);
    }

    restoreSession();
  }, [setUser]);

  useEffect(() => {
    if (!userLoaded) return;

    const inAuthGroup = segments?.[0] === '(auth)';

    if (!isAuthenticated && !inAuthGroup) {
      router.replace('/(auth)/login');
    } else if (isAuthenticated && inAuthGroup) {
      router.replace('/(tabs)');
    }
  }, [userLoaded, isAuthenticated, segments, router]);

  if (!userLoaded) return null;

  return null;
}

export default function RootLayout() {
  return (
    <QueryClientProvider client={queryClient}>
      <StatusBar style="light" backgroundColor={Colors.background.primary} />
      <RouteGuard />
      <Stack screenOptions={{ headerShown: false }} />
    </QueryClientProvider>
  );
}
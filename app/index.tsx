import { useEffect } from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { useRouter, useSegments } from 'expo-router';
import { useAuth } from '@/contexts/AuthContext';

export default function Index() {
  const { user, profile, loading } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;

    const inAuth = segments[0] === 'auth';
    const inProfileSetup = segments[0] === 'profile-setup';
    const inMain = segments[0] === '(tabs)';

    if (!user && !inAuth) {
      router.replace('/auth/welcome');
    } else if (user && !profile && !inProfileSetup) {
      router.replace('/profile-setup');
    } else if (user && profile && !inMain) {
      router.replace('/(tabs)');
    }
  }, [user, profile, loading, segments]);

  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color="#22c55e" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#ffffff',
  },
});

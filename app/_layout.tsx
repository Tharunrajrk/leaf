import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useFrameworkReady } from '@/hooks/useFrameworkReady';
import { AuthProvider } from '@/contexts/AuthContext';
import { Platform, View, StyleSheet } from 'react-native';

export default function RootLayout() {
  useFrameworkReady();

  const isWeb = Platform.OS === 'web';

  useEffect(() => {
    if (isWeb) {
      // Set document title for web
      document.title = 'Leaves - Share Your Moments';

      // Add meta description
      const metaDescription = document.querySelector('meta[name="description"]');
      if (!metaDescription) {
        const meta = document.createElement('meta');
        meta.name = 'description';
        meta.content = 'A modern social media platform to share moments and connect with friends';
        document.head.appendChild(meta);
      }

      // Add theme color meta tag
      const themeColor = document.querySelector('meta[name="theme-color"]');
      if (!themeColor) {
        const meta = document.createElement('meta');
        meta.name = 'theme-color';
        meta.content = '#10b981';
        document.head.appendChild(meta);
      }
    }
  }, [isWeb]);

  return (
    <AuthProvider>
      <View style={isWeb ? styles.webContainer : styles.container}>
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="+not-found" />
        </Stack>
        <StatusBar style="auto" />
      </View>
    </AuthProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  webContainer: {
    flex: 1,
    minHeight: '100vh',
    backgroundColor: '#ffffff',
  },
});

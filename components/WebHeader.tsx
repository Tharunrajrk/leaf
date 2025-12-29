import { FC, ReactNode } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { useRouter } from 'expo-router';

interface WebHeaderProps {
  title?: string;
  showBack?: boolean;
  children?: ReactNode;
}

const WebHeader: FC<WebHeaderProps> = ({ title = 'Leaves', showBack = false, children }) => {
  const router = useRouter();
  const isWeb = Platform.OS === 'web';

  if (!isWeb) return null;

  return (
    <View style={styles.header}>
      <View style={styles.headerContent}>
        {showBack && (
          <TouchableOpacity
            onPress={() => router.back()}
            style={styles.backButton}
          >
            <Text style={styles.backText}>← Back</Text>
          </TouchableOpacity>
        )}
        <Text style={styles.title}>{title}</Text>
        <View style={styles.rightContent}>
          {children}
        </View>
      </View>
    </View>
  );
};

export { WebHeader };

const styles = StyleSheet.create({
  header: {
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
    paddingVertical: 12,
    paddingHorizontal: 20,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    maxWidth: 1200,
    alignSelf: 'center',
    width: '100%',
  },
  backButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  backText: {
    fontSize: 16,
    color: '#10b981',
    fontWeight: '600',
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#10b981',
    textAlign: 'center',
    flex: 1,
  },
  rightContent: {
    minWidth: 80,
    alignItems: 'flex-end',
  },
});
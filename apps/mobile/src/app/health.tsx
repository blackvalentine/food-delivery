import { api } from '@/lib/axios'
import { useQuery } from '@tanstack/react-query'
import type { HealthCheckResponse } from '@food-delivery/types'
import { ActivityIndicator, StyleSheet, View, Text } from 'react-native'

export default function HomeScreen() {
  const {
    data: health,
    isLoading,
    error,
  } = useQuery<HealthCheckResponse>({
    queryKey: ['health'],
    queryFn: () =>
      api.get<HealthCheckResponse>('/health').then((res) => res.data),
  })

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Food Delivery</Text>
      <Text style={styles.subtitle}>Connection Text</Text>
      {isLoading && <ActivityIndicator size="large" color="#ff6b35" />}
      {health && (
        <View>
          <Text>Status: {health.status}</Text>
          <Text>Timestamp: {new Date(health.timestamp).toISOString()}</Text>
        </View>
      )}
      {error && <Text>Error: {error.message}</Text>}
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
    padding: 24,
  },
  title: {
    fontSize: 32,
    fontWeight: '700',
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 14,
    color: '#999',
    marginBottom: 32,
  },
})

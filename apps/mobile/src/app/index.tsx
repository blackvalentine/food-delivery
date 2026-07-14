import { Redirect } from 'expo-router'
import { useAuth } from '@/context/auth-context'
import { UserRole } from '@food-delivery/types'

export default function HomeScreen() {
  const { user, isLoading } = useAuth()
  if (isLoading) return null
  if (!user) return <Redirect href="/login" />
  if (user.role === UserRole.CUSTOMER) {
    return <Redirect href="/(customer)" />;
  } else if (user.role === UserRole.RESTAURANT_OWNER) {
    return <Redirect href="/(owner)" />;
  } else if (user.role === UserRole.DRIVER) {
    return <Redirect href="/(driver)" />;
  }
  return <Redirect href="/login" />;
}

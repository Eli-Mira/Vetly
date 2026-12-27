import { Tabs } from 'expo-router';
import { Icon } from '@/components';
import { useVetlyStore } from '@/store/vetly-store';
import { colors } from '@/theme/tokens';

export default function TabsLayout() {
  const { t } = useVetlyStore();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.brand.primary,
        tabBarInactiveTintColor: colors.text.secondary,
        tabBarStyle: {
          backgroundColor: colors.surface.card,
          borderTopWidth: 1,
          borderTopColor: colors.border.subtle,
          minHeight: 60,
          paddingTop: 6,
          paddingBottom: 6,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
        },
      }}
    >
      <Tabs.Screen name="home" options={{ title: t('tabHome'), tabBarIcon: ({ color }) => <Icon name="Home" size={22} color={color} /> }} />
      <Tabs.Screen name="search" options={{ title: t('tabSearch'), tabBarIcon: ({ color }) => <Icon name="Search" size={22} color={color} /> }} />
      <Tabs.Screen name="bookings" options={{ title: t('tabBookings'), tabBarIcon: ({ color }) => <Icon name="Calendar" size={22} color={color} /> }} />
      <Tabs.Screen name="pets" options={{ title: t('tabPets'), tabBarIcon: ({ color }) => <Icon name="PawPrint" size={22} color={color} /> }} />
      <Tabs.Screen name="profile" options={{ title: t('tabProfile'), tabBarIcon: ({ color }) => <Icon name="User" size={22} color={color} /> }} />
    </Tabs>
  );
}

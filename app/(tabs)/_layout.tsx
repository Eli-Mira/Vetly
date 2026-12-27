import { Pressable, StyleSheet, View } from 'react-native';
import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText, Icon, type IconName } from '@/components';
import { useVetlyStore } from '@/store/vetly-store';
import { colors, spacing } from '@/theme/tokens';

const TAB_ICONS: Record<string, IconName> = {
  home: 'Home',
  search: 'Search',
  bookings: 'Calendar',
  pets: 'PawPrint',
  profile: 'User',
};

export default function TabsLayout() {
  const { t, isRTL } = useVetlyStore();
  const insets = useSafeAreaInsets();

  return (
    <Tabs
      screenOptions={{ headerShown: false }}
      tabBar={({ state, descriptors, navigation }) => (
        <View
          style={[
            styles.bar,
            {
              paddingBottom: Math.max(insets.bottom, 10),
              flexDirection: isRTL ? 'row-reverse' : 'row',
            },
          ]}
        >
          {state.routes.map((route, index) => {
            const { options } = descriptors[route.key];
            const focused = state.index === index;
            const label = typeof options.title === 'string' ? options.title : route.name;
            const color = focused ? colors.brand.primary : colors.text.secondary;
            const iconName = TAB_ICONS[route.name] ?? 'Home';

            return (
              <Pressable
                key={route.key}
                accessibilityRole="tab"
                accessibilityState={{ selected: focused }}
                accessibilityLabel={label}
                onPress={() => {
                  const event = navigation.emit({
                    type: 'tabPress',
                    target: route.key,
                    canPreventDefault: true,
                  });
                  if (!focused && !event.defaultPrevented) {
                    navigation.navigate(route.name);
                  }
                }}
                style={styles.item}
              >
                <Icon name={iconName} size={22} color={color} />
                <AppText
                  style={{ ...styles.label, color, fontWeight: focused ? '700' : '500' }}
                  numberOfLines={1}
                >
                  {label}
                </AppText>
              </Pressable>
            );
          })}
        </View>
      )}
    >
      <Tabs.Screen name="home" options={{ title: t('tabHome') }} />
      <Tabs.Screen name="search" options={{ title: t('tabSearch') }} />
      <Tabs.Screen name="bookings" options={{ title: t('tabBookings') }} />
      <Tabs.Screen name="pets" options={{ title: t('tabPets') }} />
      <Tabs.Screen name="profile" options={{ title: t('tabProfile') }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  bar: {
    backgroundColor: colors.surface.card,
    borderTopWidth: 1,
    borderTopColor: colors.border.subtle,
    paddingTop: spacing.sm,
    paddingHorizontal: spacing.xs,
  },
  item: {
    flex: 1,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  label: {
    fontSize: 11,
    lineHeight: 14,
  },
});

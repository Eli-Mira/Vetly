import { useEffect, useRef } from 'react';
import { Animated, Platform, Pressable, StyleSheet, View } from 'react-native';
import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText, Icon, type IconName } from '@/components';
import { useVetlyStore } from '@/store/vetly-store';
import { colors, spacing } from '@/theme/tokens';

const ACTIVE_COLOR = '#4D26E0';
const INACTIVE_COLOR = '#64748B';
const USE_NATIVE_DRIVER = Platform.OS !== 'web';

const TAB_ICONS: Record<string, IconName> = {
  home: 'Home',
  search: 'Search',
  bookings: 'Calendar',
  pets: 'PawPrint',
  profile: 'User',
};

interface TabBarItemProps {
  iconName: IconName;
  label: string;
  focused: boolean;
  onPress: () => void;
}

function TabBarItem({ iconName, label, focused, onPress }: TabBarItemProps) {
  const scale = useRef(new Animated.Value(focused ? 1.08 : 1)).current;

  useEffect(() => {
    Animated.spring(scale, {
      toValue: focused ? 1.08 : 1,
      tension: 240,
      friction: 16,
      useNativeDriver: USE_NATIVE_DRIVER,
    }).start();
  }, [focused, scale]);

  const color = focused ? ACTIVE_COLOR : INACTIVE_COLOR;

  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityState={{ selected: focused }}
      accessibilityLabel={label}
      onPress={onPress}
      onPressIn={() => {
        Animated.spring(scale, {
          toValue: 0.92,
          tension: 320,
          friction: 18,
          useNativeDriver: USE_NATIVE_DRIVER,
        }).start();
      }}
      onPressOut={() => {
        Animated.spring(scale, {
          toValue: focused ? 1.08 : 1,
          tension: 240,
          friction: 16,
          useNativeDriver: USE_NATIVE_DRIVER,
        }).start();
      }}
      style={styles.item}
    >
      {focused ? <View style={styles.indicator} /> : null}
      <Animated.View
        style={[
          styles.iconPill,
          focused && styles.iconPillActive,
          { transform: [{ scale }] },
        ]}
      >
        <Icon
          name={iconName}
          size={21}
          color={color}
          filled={false}
          strokeWidth={focused ? 2.3 : 1.75}
        />
      </Animated.View>
      <AppText
        style={{
          ...styles.label,
          color,
          fontWeight: focused ? '700' : '500',
        }}
        numberOfLines={1}
      >
        {label}
      </AppText>
    </Pressable>
  );
}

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
              direction: isRTL ? 'rtl' : 'ltr',
              flexDirection: 'row',
            },
          ]}
        >
          {state.routes.map((route, index) => {
            const { options } = descriptors[route.key];
            const focused = state.index === index;
            const label = typeof options.title === 'string' ? options.title : route.name;
            const iconName = TAB_ICONS[route.name] ?? 'Home';

            return (
              <TabBarItem
                key={route.key}
                iconName={iconName}
                label={label}
                focused={focused}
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
              />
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
    backgroundColor: colors.surface.bg,
    borderTopWidth: 1,
    borderTopColor: '#EAE6F8',
    paddingTop: 0,
    paddingHorizontal: spacing.xs,
  },
  item: {
    flex: 1,
    minHeight: 58,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingTop: 10,
  },
  indicator: {
    position: 'absolute',
    top: 0,
    width: 28,
    height: 3,
    borderRadius: 2,
    backgroundColor: ACTIVE_COLOR,
  },
  iconPill: {
    width: 48,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconPillActive: {
    backgroundColor: '#F1EDFF',
  },
  label: {
    fontSize: 11,
    lineHeight: 14,
  },
});

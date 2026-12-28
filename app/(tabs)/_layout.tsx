import { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, View } from 'react-native';
import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText, Icon, type IconName } from '@/components';
import { useVetlyStore } from '@/store/vetly-store';
import { colors, spacing } from '@/theme/tokens';

const ACTIVE_COLOR = '#4D26E0';
const INACTIVE_COLOR = '#64748B';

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
  const indicator = useRef(new Animated.Value(focused ? 1 : 0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(scale, {
        toValue: focused ? 1.08 : 1,
        tension: 240,
        friction: 16,
        useNativeDriver: true,
      }),
      Animated.timing(indicator, {
        toValue: focused ? 1 : 0,
        duration: 180,
        useNativeDriver: true,
      }),
    ]).start();
  }, [focused, indicator, scale]);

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
          useNativeDriver: true,
        }).start();
      }}
      onPressOut={() => {
        Animated.spring(scale, {
          toValue: focused ? 1.08 : 1,
          tension: 240,
          friction: 16,
          useNativeDriver: true,
        }).start();
      }}
      style={styles.item}
    >
      <Animated.View style={[styles.indicator, { opacity: indicator }]} />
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
              flexDirection: isRTL ? 'row-reverse' : 'row',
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
    backgroundColor: colors.surface.card,
    borderTopWidth: 1,
    borderTopColor: colors.border.subtle,
    paddingTop: spacing.xs,
    paddingHorizontal: spacing.xs,
  },
  item: {
    flex: 1,
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingTop: spacing.xs,
  },
  indicator: {
    position: 'absolute',
    top: 0,
    width: 24,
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

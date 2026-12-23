import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '@smile/shared';
import { MiniPlayer } from '@/modules/player/MiniPlayer';

interface TabBarProps {
  state: { routes: { key: string; name: string }[]; index: number };
  navigateToTab: (routeKey: string) => void;
}

function CustomTabBar({ state, navigateToTab }: TabBarProps) {
  const insets = useSafeAreaInsets();

  const meta: Record<
    string,
    { label: string; active: keyof typeof Ionicons.glyphMap; inactive: keyof typeof Ionicons.glyphMap }
  > = {
    index: { label: 'Home', active: 'home', inactive: 'home-outline' },
    search: { label: 'Search', active: 'search', inactive: 'search-outline' },
    library: { label: 'Library', active: 'library', inactive: 'library-outline' },
  };

  return (
    <View style={[styles.wrapper, { paddingBottom: Math.max(8, insets.bottom) }]}>
      <MiniPlayer />
      <View style={styles.tabRow}>
        {state.routes.map((route, idx) => {
          const isFocused = state.index === idx;
          const info = meta[route.name] ?? {
            label: route.name,
            active: 'ellipse',
            inactive: 'ellipse-outline',
          };
          return (
            <Pressable
              key={route.key}
              style={styles.tabBtn}
              onPress={() => navigateToTab(route.key)}
            >
              <Ionicons
                name={isFocused ? info.active : info.inactive}
                size={23}
                color={isFocused ? colors.accentBlue : colors.textSecondary}
              />
              <Text
                style={[
                  styles.label,
                  { color: isFocused ? colors.accentBlue : colors.textSecondary },
                ]}
              >
                {info.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{ headerShown: false }}
      tabBar={(props) => (
        <CustomTabBar state={props.state} navigateToTab={props.navigateToTab} />
      )}
    >
      <Tabs.Screen name="index" />
      <Tabs.Screen name="search" />
      <Tabs.Screen name="library" />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    backgroundColor: 'rgba(18,18,18,0.96)',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#222222',
    paddingTop: 4,
  },
  tabRow: {
    flexDirection: 'row',
    height: 54,
    alignItems: 'center',
  },
  tabBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  label: {
    fontSize: 11,
    fontWeight: '600',
  },
});

import React from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { colors } from '@smile/shared';
import { LibraryProvider } from '@/context/LibraryContext';
import { PlayerProvider } from '@/context/PlayerContext';
import { TrackActionSheet } from '@/components/TrackActionSheet';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <LibraryProvider>
        <PlayerProvider>
          <StatusBar style="light" />
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: colors.bg },
            }}
          >
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="album/[id]" />
            <Stack.Screen name="playlist/[id]" />
            <Stack.Screen name="artist/[id]" />
            <Stack.Screen
              name="now-playing"
              options={{
                presentation: 'modal',
                gestureEnabled: true,
                gestureDirection: 'vertical',
              }}
            />
            <Stack.Screen
              name="queue"
              options={{ presentation: 'modal' }}
            />
            <Stack.Screen name="settings" />
            <Stack.Screen name="pair" />
          </Stack>
          <TrackActionSheet />
        </PlayerProvider>
      </LibraryProvider>
    </SafeAreaProvider>
  );
}

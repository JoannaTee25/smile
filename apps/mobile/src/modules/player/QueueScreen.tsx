import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { colors, formatDuration } from '@smile/shared';
import { useMusic } from '../music/MusicContext';
import { usePlayer } from './PlayerContext';
import { CoverTile } from '../music/CoverTile';

export function QueueScreen() {
  const insets = useSafeAreaInsets();
  const { getTrack, getAlbum } = useMusic();
  const {
    currentTrack,
    queue,
    upNext,
    sourceLabel,
    playTrack,
    removeFromUpNext,
  } = usePlayer();

  const currentIdx = currentTrack ? queue.indexOf(currentTrack.id) : -1;
  const nextFromIds =
    currentIdx >= 0 ? queue.slice(currentIdx + 1, currentIdx + 16) : queue.slice(0, 15);

  return (
    <View
      style={[
        styles.container,
        {
          paddingTop: Math.max(18, insets.top),
          paddingBottom: Math.max(20, insets.bottom),
        },
      ]}
    >
      <View style={styles.header}>
        <Text style={styles.title}>Queue</Text>
        <Pressable hitSlop={10} onPress={() => router.back()}>
          <Ionicons name="close" size={26} color={colors.text} />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
        {currentTrack && (
          <>
            <Text style={styles.heading}>Now playing</Text>
            <View style={styles.row}>
              <CoverTile
                id={currentTrack.albumId || currentTrack.id}
                label={getAlbum(currentTrack.albumId)?.title ?? currentTrack.title}
                coverUrl={currentTrack.coverUrl ?? getAlbum(currentTrack.albumId)?.coverUrl}
                size={46}
              />
              <View style={{ flex: 1 }}>
                <Text style={[styles.trackTitle, { color: colors.accentBlue }]}>
                  {currentTrack.title}
                </Text>
                <Text style={styles.trackSub}>
                  {getAlbum(currentTrack.albumId)?.title ??
                    formatDuration(currentTrack.durationMs)}
                </Text>
              </View>
            </View>
          </>
        )}

        {upNext.length > 0 && (
          <>
            <Text style={styles.heading}>Next in queue</Text>
            {upNext.map((tid, idx) => {
              const t = getTrack(tid);
              if (!t) return null;
              return (
                <View key={`${tid}-${idx}`} style={styles.row}>
                  <CoverTile
                    id={t.albumId || t.id}
                    label={getAlbum(t.albumId)?.title ?? t.title}
                    coverUrl={t.coverUrl ?? getAlbum(t.albumId)?.coverUrl}
                    size={42}
                  />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.trackTitle}>{t.title}</Text>
                    <Text style={styles.trackSub}>
                      {getAlbum(t.albumId)?.title ?? formatDuration(t.durationMs)}
                    </Text>
                  </View>
                  <Pressable
                    hitSlop={10}
                    onPress={() => removeFromUpNext(idx)}
                  >
                    <Ionicons
                      name="trash-outline"
                      size={18}
                      color={colors.textSecondary}
                    />
                  </Pressable>
                </View>
              );
            })}
          </>
        )}

        <Text style={styles.heading}>Next from: {sourceLabel}</Text>
        {nextFromIds.map((tid) => {
          const t = getTrack(tid);
          if (!t) return null;
          return (
            <Pressable
              key={tid}
              style={styles.row}
              onPress={() => playTrack(tid, queue, sourceLabel)}
            >
              <CoverTile
                id={t.albumId || t.id}
                label={getAlbum(t.albumId)?.title ?? t.title}
                coverUrl={t.coverUrl ?? getAlbum(t.albumId)?.coverUrl}
                size={42}
              />
              <View style={{ flex: 1 }}>
                <Text style={styles.trackTitle}>{t.title}</Text>
                <Text style={styles.trackSub}>
                  {getAlbum(t.albumId)?.title ?? formatDuration(t.durationMs)}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.divider,
  },
  title: { color: colors.text, fontSize: 20, fontWeight: '800' },
  heading: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    paddingHorizontal: 18,
    marginTop: 18,
    marginBottom: 8,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 18,
    paddingVertical: 7,
  },
  trackTitle: { color: colors.text, fontSize: 15, fontWeight: '600' },
  trackSub: { color: colors.textSecondary, fontSize: 13 },
});

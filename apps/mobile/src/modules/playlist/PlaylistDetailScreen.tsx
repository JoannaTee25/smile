import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { colors, coverColors, hexToRgba } from '@smile/shared';
import { useMusic } from '../music/MusicContext';
import { usePlaylists } from './PlaylistContext';
import { usePlayer } from '../player/PlayerContext';
import { CoverTile } from '../music/CoverTile';
import { TrackRow } from '../music/TrackRow';

export function PlaylistDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { getTrack } = useMusic();
  const { playlists, togglePlaylistDownload } = usePlaylists();
  const { playTrack, shuffle, toggleShuffle } = usePlayer();

  const playlist = playlists.find((p) => p.id === id);
  if (!playlist) {
    return (
      <View style={styles.notFound}>
        <Text style={{ color: colors.textSecondary }}>Playlist not found.</Text>
      </View>
    );
  }

  const list = playlist.trackIds
    .map((tid) => getTrack(tid))
    .filter((t): t is NonNullable<typeof t> => !!t);
  const isLiked = playlist.id === 'pl-liked';
  const allDownloaded = list.length > 0 && list.every((t) => t.downloaded);
  const [c1] = isLiked ? [colors.accentBlue] : coverColors(playlist.id);

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={{ paddingBottom: Math.max(24, insets.bottom + 16) }}
    >
      <LinearGradient
        colors={[hexToRgba(c1, 0.52), colors.bg]}
        style={[styles.hero, { paddingTop: insets.top + 8 }]}
      >
        <Pressable
          hitSlop={12}
          style={styles.back}
          onPress={() => router.back()}
        >
          <Ionicons name="chevron-back" size={26} color={colors.text} />
        </Pressable>

        <View style={styles.coverCenter}>
          <CoverTile
            id={playlist.id}
            label={playlist.name}
            coverUrl={playlist.coverUrl}
            size={210}
            isLiked={isLiked}
            fontSize={70}
          />
        </View>

        <Text style={styles.title}>{playlist.name}</Text>
        <Text style={styles.meta}>
          {playlist.description} · {list.length} songs
        </Text>

        <View style={styles.actions}>
          <View style={styles.actionsLeft}>
            <Pressable
              hitSlop={10}
              onPress={() => togglePlaylistDownload(playlist.id)}
            >
              <Ionicons
                name={allDownloaded ? 'arrow-down-circle' : 'arrow-down-circle-outline'}
                size={25}
                color={allDownloaded ? colors.accentBlue : colors.textSecondary}
              />
            </Pressable>
            <Pressable hitSlop={10}>
              <Ionicons name="ellipsis-horizontal" size={24} color={colors.textSecondary} />
            </Pressable>
          </View>

          <View style={styles.actionsRight}>
            <Pressable hitSlop={10} onPress={toggleShuffle}>
              <Ionicons
                name="shuffle"
                size={24}
                color={shuffle ? colors.accentBlue : colors.textSecondary}
              />
            </Pressable>
            <Pressable
              onPress={() => {
                if (list[0]) {
                  playTrack(
                    list[0].id,
                    list.map((t) => t.id),
                    playlist.name
                  );
                }
              }}
            >
              <LinearGradient
                colors={[colors.accentBlue, colors.accentPurple]}
                style={styles.playBtn}
              >
                <Ionicons name="play" size={26} color="#0B0E14" style={{ marginLeft: 3 }} />
              </LinearGradient>
            </Pressable>
          </View>
        </View>
      </LinearGradient>

      {list.length === 0 ? (
        <Text style={styles.empty}>
          No songs yet. Tap ⋯ on any song to add it to this playlist.
        </Text>
      ) : (
        list.map((t) => (
          <TrackRow
            key={t.id}
            track={t}
            queueIds={list.map((tr) => tr.id)}
            sourceLabel={playlist.name}
          />
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  notFound: { flex: 1, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' },
  hero: { paddingHorizontal: 16, paddingBottom: 14 },
  back: { alignSelf: 'flex-start', paddingVertical: 6 },
  coverCenter: { alignItems: 'center', marginVertical: 14 },
  title: { color: colors.text, fontSize: 26, fontWeight: '800' },
  meta: { color: colors.textSecondary, fontSize: 13, marginTop: 4 },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 16,
  },
  actionsLeft: { flexDirection: 'row', alignItems: 'center', gap: 18 },
  actionsRight: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  playBtn: {
    width: 54,
    height: 54,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
  },
  empty: {
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: 32,
    paddingHorizontal: 32,
    fontSize: 14,
  },
});

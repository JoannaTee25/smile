import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { colors, coverColors, hexToRgba } from '@smile/shared';
import { useLibrary } from '@/context/LibraryContext';
import { usePlayer } from '@/context/PlayerContext';
import { CoverTile } from '@/components/CoverTile';
import { TrackRow } from '@/components/TrackRow';

export default function AlbumDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { albums, tracks, getArtist, toggleAlbumDownload } = useLibrary();
  const { playTrack, shuffle, toggleShuffle } = usePlayer();

  const album = albums.find((a) => a.id === id);
  if (!album) {
    return (
      <View style={styles.notFound}>
        <Text style={{ color: colors.textSecondary }}>Album not found.</Text>
      </View>
    );
  }

  const artist = getArtist(album.artistId);
  const albumTracks = tracks.filter((t) => t.albumId === album.id);
  const allDownloaded =
    albumTracks.length > 0 && albumTracks.every((t) => t.downloaded);
  const [c1] = coverColors(album.id);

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
          <CoverTile id={album.id} label={album.title} size={210} fontSize={70} />
        </View>

        <Text style={styles.title}>{album.title}</Text>
        <Text style={styles.meta}>
          {artist?.name ?? 'Unknown Artist'} · {album.year} · {albumTracks.length} songs
        </Text>

        <View style={styles.actions}>
          <View style={styles.actionsLeft}>
            <Pressable hitSlop={10}>
              <Ionicons name="heart-outline" size={24} color={colors.textSecondary} />
            </Pressable>
            <Pressable
              hitSlop={10}
              onPress={() => toggleAlbumDownload(album.id)}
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
                if (albumTracks[0]) {
                  playTrack(
                    albumTracks[0].id,
                    albumTracks.map((t) => t.id),
                    album.title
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

      {albumTracks.map((t, idx) => (
        <TrackRow
          key={t.id}
          track={t}
          index={idx}
          queueIds={albumTracks.map((tr) => tr.id)}
          sourceLabel={album.title}
          showCover={false}
        />
      ))}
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
});

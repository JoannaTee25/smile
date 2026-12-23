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

export default function ArtistDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { artists, albums, tracks } = useLibrary();
  const { playTrack, shuffle, toggleShuffle } = usePlayer();

  const artist = artists.find((a) => a.id === id);
  if (!artist) {
    return (
      <View style={styles.notFound}>
        <Text style={{ color: colors.textSecondary }}>Artist not found.</Text>
      </View>
    );
  }

  const artistTracks = tracks.filter((t) => t.artistId === artist.id);
  const artistAlbums = albums.filter((a) => a.artistId === artist.id);
  const [c1] = coverColors(artist.id);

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
            id={artist.id}
            label={artist.name}
            size={180}
            round
            fontSize={62}
          />
        </View>

        <Text style={styles.title}>{artist.name}</Text>
        <Text style={styles.meta}>{artist.monthlyLabel}</Text>

        <View style={styles.actions}>
          <Pressable hitSlop={10} onPress={toggleShuffle}>
            <Ionicons
              name="shuffle"
              size={24}
              color={shuffle ? colors.accentBlue : colors.textSecondary}
            />
          </Pressable>
          <Pressable
            onPress={() => {
              if (artistTracks[0]) {
                playTrack(
                  artistTracks[0].id,
                  artistTracks.map((t) => t.id),
                  artist.name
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
      </LinearGradient>

      <Text style={styles.sectionTitle}>Songs</Text>
      {artistTracks.map((t) => (
        <TrackRow
          key={t.id}
          track={t}
          queueIds={artistTracks.map((tr) => tr.id)}
          sourceLabel={artist.name}
        />
      ))}

      {artistAlbums.length > 0 && (
        <>
          <Text style={styles.sectionTitle}>Albums</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.carousel}
          >
            {artistAlbums.map((alb) => (
              <Pressable
                key={alb.id}
                style={styles.albCard}
                onPress={() => router.push(`/album/${alb.id}`)}
              >
                <CoverTile id={alb.id} label={alb.title} size={136} />
                <Text style={styles.albTitle} numberOfLines={1}>
                  {alb.title}
                </Text>
                <Text style={styles.albSub}>{alb.year}</Text>
              </Pressable>
            ))}
          </ScrollView>
        </>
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
  title: { color: colors.text, fontSize: 30, fontWeight: '800' },
  meta: { color: colors.textSecondary, fontSize: 13, marginTop: 4 },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 16,
    marginTop: 12,
  },
  playBtn: {
    width: 54,
    height: 54,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 19,
    fontWeight: '800',
    paddingHorizontal: 16,
    marginTop: 18,
    marginBottom: 8,
  },
  carousel: { paddingHorizontal: 16, gap: 12 },
  albCard: { width: 136 },
  albTitle: { color: colors.text, fontSize: 14, fontWeight: '700', marginTop: 8 },
  albSub: { color: colors.textSecondary, fontSize: 12, marginTop: 2 },
});

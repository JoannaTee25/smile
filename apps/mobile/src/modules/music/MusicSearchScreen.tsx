import React, { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { colors, mockBrowseCategories } from '@smile/shared';
import { useMusic } from './MusicContext';
import { usePlaylists } from '../playlist/PlaylistContext';
import { CoverTile } from './CoverTile';
import { TrackRow } from './TrackRow';

export function MusicSearchScreen() {
  const { tracks, albums, artists, getArtist } = useMusic();
  const { playlists } = usePlaylists();
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();

  const matchedTracks = q
    ? tracks.filter((t) => {
        if (q === 'downloaded') return t.downloaded;
        const artistName = getArtist(t.artistId)?.name.toLowerCase() ?? '';
        return (
          t.title.toLowerCase().includes(q) ||
          t.genre.toLowerCase().includes(q) ||
          String(t.year).includes(q) ||
          artistName.includes(q)
        );
      })
    : [];

  const matchedAlbums = q
    ? albums.filter((a) => a.title.toLowerCase().includes(q))
    : [];
  const matchedArtists = q
    ? artists.filter((a) => a.name.toLowerCase().includes(q))
    : [];
  const matchedPlaylists = q
    ? playlists.filter((p) => p.name.toLowerCase().includes(q))
    : [];

  const queueIds = matchedTracks.map((t) => t.id);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.top}>
        <Text style={styles.title}>Search</Text>
        <View style={styles.searchBar}>
          <Ionicons name="search" size={18} color={colors.textMuted} />
          <TextInput
            style={styles.input}
            placeholder="Songs, artists, albums, genres..."
            placeholderTextColor={colors.textMuted}
            value={query}
            onChangeText={setQuery}
            autoCapitalize="none"
            autoCorrect={false}
          />
          {query.length > 0 && (
            <Pressable onPress={() => setQuery('')}>
              <Ionicons name="close-circle" size={18} color={colors.textMuted} />
            </Pressable>
          )}
        </View>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: 24 }}
        keyboardShouldPersistTaps="handled"
      >
        {!q ? (
          <View style={styles.browseWrap}>
            <Text style={styles.sectionTitle}>Browse library</Text>
            <View style={styles.grid}>
              {mockBrowseCategories.map((cat) => (
                <Pressable
                  key={cat.id}
                  style={styles.tileWrap}
                  onPress={() =>
                    setQuery(
                      cat.kind === 'downloaded' ? 'downloaded' : cat.value
                    )
                  }
                >
                  <LinearGradient
                    colors={[cat.colors[0], cat.colors[1]]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.tile}
                  >
                    <Text style={styles.tileText}>{cat.label}</Text>
                  </LinearGradient>
                </Pressable>
              ))}
            </View>
          </View>
        ) : (
          <View>
            {matchedTracks.length > 0 && (
              <>
                <Text style={styles.resultHeading}>Songs</Text>
                {matchedTracks.map((t) => (
                  <TrackRow
                    key={t.id}
                    track={t}
                    queueIds={queueIds}
                    sourceLabel={`Search: ${query}`}
                  />
                ))}
              </>
            )}

            {matchedAlbums.length > 0 && (
              <>
                <Text style={styles.resultHeading}>Albums</Text>
                {matchedAlbums.map((alb) => (
                  <Pressable
                    key={alb.id}
                    style={styles.entityRow}
                    onPress={() => router.push(`/album/${alb.id}`)}
                  >
                    <CoverTile id={alb.id} label={alb.title} size={46} />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.entityTitle}>{alb.title}</Text>
                      <Text style={styles.entitySub}>Album · {alb.year}</Text>
                    </View>
                  </Pressable>
                ))}
              </>
            )}

            {matchedArtists.map((art) => (
              <Pressable
                key={art.id}
                style={styles.entityRow}
                onPress={() => router.push(`/artist/${art.id}`)}
              >
                <CoverTile id={art.id} label={art.name} size={46} round />
                <View style={{ flex: 1 }}>
                  <Text style={styles.entityTitle}>{art.name}</Text>
                  <Text style={styles.entitySub}>Artist</Text>
                </View>
              </Pressable>
            ))}

            {matchedPlaylists.map((pl) => (
              <Pressable
                key={pl.id}
                style={styles.entityRow}
                onPress={() => router.push(`/playlist/${pl.id}`)}
              >
                <CoverTile
                  id={pl.id}
                  label={pl.name}
                  size={46}
                  isLiked={pl.id === 'pl-liked'}
                />
                <View style={{ flex: 1 }}>
                  <Text style={styles.entityTitle}>{pl.name}</Text>
                  <Text style={styles.entitySub}>
                    Playlist · {pl.trackIds.length} songs
                  </Text>
                </View>
              </Pressable>
            ))}

            {matchedTracks.length === 0 &&
              matchedAlbums.length === 0 &&
              matchedArtists.length === 0 &&
              matchedPlaylists.length === 0 && (
                <Text style={styles.empty}>
                  No offline matches for &ldquo;{query}&rdquo;.
                </Text>
              )}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  top: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 12,
  },
  title: {
    color: colors.text,
    fontSize: 28,
    fontWeight: '800',
    marginBottom: 12,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.elevated,
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 44,
  },
  input: {
    flex: 1,
    color: colors.text,
    fontSize: 15,
  },
  browseWrap: {
    paddingHorizontal: 16,
    paddingTop: 6,
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 17,
    fontWeight: '700',
    marginBottom: 12,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  tileWrap: {
    width: '48.4%',
  },
  tile: {
    height: 92,
    borderRadius: 10,
    padding: 14,
    justifyContent: 'flex-start',
  },
  tileText: {
    color: '#0B0E14',
    fontSize: 16,
    fontWeight: '800',
  },
  resultHeading: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '700',
    paddingHorizontal: 16,
    marginTop: 14,
    marginBottom: 6,
  },
  entityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  entityTitle: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '600',
  },
  entitySub: {
    color: colors.textSecondary,
    fontSize: 13,
  },
  empty: {
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: 40,
    fontSize: 15,
  },
});

import React from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { colors, greeting, timeAgo } from '@smile/shared';
import { useMusic } from './MusicContext';
import { usePlaylists } from '../playlist/PlaylistContext';
import { useSync } from '../sync/SyncContext';
import { CoverTile } from './CoverTile';

export function MusicHomeScreen() {
  const { albums, artists, getArtist } = useMusic();
  const { playlists } = usePlaylists();
  const { syncStatus } = useSync();

  const quickItems = [
    ...playlists.slice(0, 3).map((pl) => ({
      id: pl.id,
      title: pl.name,
      route: `/playlist/${pl.id}` as const,
      isLiked: pl.id === 'pl-liked',
    })),
    ...albums.slice(0, 3).map((alb) => ({
      id: alb.id,
      title: alb.title,
      route: `/album/${alb.id}` as const,
      isLiked: false,
    })),
  ];

  const syncLabel =
    syncStatus.state === 'syncing'
      ? 'Syncing...'
      : syncStatus.lastSyncedAt
      ? `Synced ${timeAgo(syncStatus.lastSyncedAt)}`
      : 'Not paired';

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text style={styles.greeting}>{greeting()}</Text>
          <View style={styles.headerRight}>
            <Pressable
              style={styles.syncChip}
              onPress={() => router.push('/settings')}
            >
              <Ionicons
                name={syncStatus.state === 'syncing' ? 'sync' : 'checkmark-circle'}
                size={14}
                color={colors.accentBlue}
              />
              <Text style={styles.syncText}>{syncLabel}</Text>
            </Pressable>
            <Pressable
              hitSlop={10}
              onPress={() => router.push('/settings')}
            >
              <Ionicons
                name="settings-outline"
                size={23}
                color={colors.text}
              />
            </Pressable>
          </View>
        </View>

        <View style={styles.quickGrid}>
          {quickItems.map((item) => (
            <Pressable
              key={item.id}
              style={styles.quickCard}
              onPress={() => router.push(item.route)}
            >
              <CoverTile
                id={item.id}
                label={item.title}
                size={54}
                isLiked={item.isLiked}
              />
              <Text style={styles.quickTitle} numberOfLines={2}>
                {item.title}
              </Text>
            </Pressable>
          ))}
        </View>

        <Text style={styles.sectionTitle}>Recently added</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.carousel}
        >
          {albums.slice(0, 6).map((alb) => (
            <Pressable
              key={alb.id}
              style={styles.card}
              onPress={() => router.push(`/album/${alb.id}`)}
            >
              <CoverTile id={alb.id} label={alb.title} size={136} />
              <Text style={styles.cardTitle} numberOfLines={1}>
                {alb.title}
              </Text>
              <Text style={styles.cardSub} numberOfLines={1}>
                {getArtist(alb.artistId)?.name ?? 'Artist'}
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        <Text style={styles.sectionTitle}>Recently played</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.carousel}
        >
          {playlists.map((pl) => (
            <Pressable
              key={pl.id}
              style={styles.card}
              onPress={() => router.push(`/playlist/${pl.id}`)}
            >
              <CoverTile
                id={pl.id}
                label={pl.name}
                size={136}
                isLiked={pl.id === 'pl-liked'}
              />
              <Text style={styles.cardTitle} numberOfLines={1}>
                {pl.name}
              </Text>
              <Text style={styles.cardSub} numberOfLines={1}>
                {pl.trackIds.length} songs
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        <Text style={styles.sectionTitle}>Your artists</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.carousel}
        >
          {artists.map((artist) => (
            <Pressable
              key={artist.id}
              style={styles.artistCard}
              onPress={() => router.push(`/artist/${artist.id}`)}
            >
              <CoverTile id={artist.id} label={artist.name} size={118} round />
              <Text style={styles.cardTitle} numberOfLines={1}>
                {artist.name}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingBottom: 24,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 14,
  },
  greeting: {
    color: colors.text,
    fontSize: 24,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  syncChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(56,189,248,0.14)',
  },
  syncText: {
    color: colors.accentBlue,
    fontSize: 12,
    fontWeight: '600',
  },
  quickGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 16,
    gap: 8,
  },
  quickCard: {
    width: '48.6%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.surfaceHover,
    borderRadius: 6,
    overflow: 'hidden',
    paddingRight: 8,
  },
  quickTitle: {
    flex: 1,
    color: colors.text,
    fontSize: 13,
    fontWeight: '700',
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 20,
    fontWeight: '800',
    paddingHorizontal: 16,
    marginTop: 24,
    marginBottom: 12,
  },
  carousel: {
    paddingHorizontal: 16,
    gap: 12,
  },
  card: {
    width: 136,
  },
  artistCard: {
    width: 118,
    alignItems: 'center',
  },
  cardTitle: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '700',
    marginTop: 8,
  },
  cardSub: {
    color: colors.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
});

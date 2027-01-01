import React, { useMemo } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { colors, greeting, timeAgo } from '@smile/shared';
import { useMusic } from './MusicContext';
import { usePlaylists } from '../playlist/PlaylistContext';
import { useSync } from '../sync/SyncContext';
import { CoverTile } from './CoverTile';
import { TrackRow } from './TrackRow';

export function MusicHomeScreen() {
  const { tracks, albums } = useMusic();
  const { playlists } = usePlaylists();
  const { syncStatus, session } = useSync();

  const recentTracks = useMemo(
    () =>
      [...tracks].sort(
        (a, b) =>
          b.addedAt.localeCompare(a.addedAt) || a.title.localeCompare(b.title)
      ),
    [tracks]
  );

  const recentQueueIds = useMemo(
    () => recentTracks.map((t) => t.id),
    [recentTracks]
  );

  const quickItems = [
    {
      id: 'all-songs',
      title: 'All Songs',
      coverUrl: recentTracks[0]?.coverUrl ?? null,
      isLiked: false,
      onPress: () => router.push({ pathname: '/library', params: { filter: 'songs' } }),
    },
    ...playlists.slice(0, 3).map((pl) => ({
      id: pl.id,
      title: pl.name,
      coverUrl: pl.coverUrl ?? null,
      isLiked: pl.id === 'pl-liked',
      onPress: () => router.push(`/playlist/${pl.id}`),
    })),
    ...albums.slice(0, 2).map((alb) => ({
      id: alb.id,
      title: alb.title,
      coverUrl: alb.coverUrl ?? null,
      isLiked: false,
      onPress: () => router.push(`/album/${alb.id}`),
    })),
  ].slice(0, 6);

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
              onPress={item.onPress}
            >
              <CoverTile
                id={item.id}
                label={item.title}
                coverUrl={item.coverUrl}
                size={54}
                isLiked={item.isLiked}
              />
              <Text style={styles.quickTitle} numberOfLines={2}>
                {item.title}
              </Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitleInline}>Recently added</Text>
          {recentTracks.length > 0 && (
            <Pressable
              hitSlop={8}
              onPress={() =>
                router.push({ pathname: '/library', params: { filter: 'songs' } })
              }
            >
              <Text style={styles.seeAll}>See all ({tracks.length})</Text>
            </Pressable>
          )}
        </View>
        {recentTracks.length === 0 ? (
          session ? (
            <Text style={styles.emptyText}>
              No songs synced yet. Open Settings and tap &ldquo;Sync now&rdquo; to pull your MP3s from your laptop.
            </Text>
          ) : (
            <View style={styles.emptyCard}>
              <Ionicons
                name="musical-notes-outline"
                size={34}
                color={colors.accentBlue}
              />
              <Text style={styles.emptyCardTitle}>Your Smile library is empty</Text>
              <Text style={styles.emptyCardSub}>
                Pair with your Windows laptop on the same Wi-Fi to sync and download your MP3s for offline playback.
              </Text>
              <Pressable
                style={styles.pairCta}
                onPress={() => router.push('/pair')}
              >
                <LinearGradient
                  colors={[colors.accentBlue, colors.accentPurple]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.pairCtaInner}
                >
                  <Ionicons name="qr-code-outline" size={16} color="#0B0E14" />
                  <Text style={styles.pairCtaText}>Pair with laptop</Text>
                </LinearGradient>
              </Pressable>
            </View>
          )
        ) : (
          <View>
            {recentTracks.slice(0, 8).map((track) => (
              <TrackRow
                key={track.id}
                track={track}
                queueIds={recentQueueIds}
                sourceLabel="Recently added"
              />
            ))}
          </View>
        )}

        <Text style={styles.sectionTitle}>Your playlists</Text>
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
                coverUrl={pl.coverUrl}
                size={136}
                isLiked={pl.id === 'pl-liked'}
              />
              <Text style={styles.cardTitle} numberOfLines={1}>
                {pl.name}
              </Text>
              <Text style={styles.cardSub} numberOfLines={1}>
                {pl.trackIds.length} song{pl.trackIds.length === 1 ? '' : 's'}
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        {albums.length > 0 && (
          <>
            <Text style={styles.sectionTitle}>Your albums</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.carousel}
            >
              {albums.map((alb) => {
                const songCount = tracks.filter(
                  (t) => t.albumId === alb.id
                ).length;
                return (
                  <Pressable
                    key={alb.id}
                    style={styles.card}
                    onPress={() => router.push(`/album/${alb.id}`)}
                  >
                    <CoverTile
                      id={alb.id}
                      label={alb.title}
                      coverUrl={alb.coverUrl}
                      size={136}
                    />
                    <Text style={styles.cardTitle} numberOfLines={1}>
                      {alb.title}
                    </Text>
                    <Text style={styles.cardSub} numberOfLines={1}>
                      {songCount} song{songCount === 1 ? '' : 's'}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </>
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
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    marginTop: 24,
    marginBottom: 8,
  },
  sectionTitleInline: {
    color: colors.text,
    fontSize: 20,
    fontWeight: '800',
  },
  seeAll: {
    color: colors.accentBlue,
    fontSize: 13,
    fontWeight: '600',
  },
  emptyText: {
    color: colors.textSecondary,
    fontSize: 14,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  emptyCard: {
    marginHorizontal: 16,
    marginTop: 6,
    padding: 20,
    borderRadius: 14,
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(56,189,248,0.35)',
    alignItems: 'center',
    gap: 8,
  },
  emptyCardTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '700',
  },
  emptyCardSub: {
    color: colors.textSecondary,
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
  },
  pairCta: {
    marginTop: 6,
    borderRadius: 999,
    overflow: 'hidden',
  },
  pairCtaInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  pairCtaText: {
    color: '#0B0E14',
    fontSize: 14,
    fontWeight: '800',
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

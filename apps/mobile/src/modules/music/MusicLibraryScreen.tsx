import React, { useEffect, useMemo, useState } from 'react';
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
import { router, useLocalSearchParams } from 'expo-router';
import { colors, formatDuration } from '@smile/shared';
import { useMusic } from './MusicContext';
import { usePlaylists } from '../playlist/PlaylistContext';
import { usePlayer } from '../player/PlayerContext';
import { CoverTile } from './CoverTile';
import { TrackRow } from './TrackRow';

type Filter = 'all' | 'songs' | 'playlists' | 'albums' | 'downloaded';
type SortMode = 'recent' | 'az';

export function MusicLibraryScreen() {
  const { albums, tracks, downloadingTrackIds, downloadAllTracks } = useMusic();
  const { playlists, createPlaylist } = usePlaylists();
  const { playTrack } = usePlayer();
  const params = useLocalSearchParams<{ filter?: string }>();
  const [filter, setFilter] = useState<Filter>('all');
  const [sort, setSort] = useState<SortMode>('recent');
  const [grid, setGrid] = useState(false);

  useEffect(() => {
    if (params.filter === 'songs') {
      setFilter('songs');
    }
  }, [params.filter]);

  const sortedTracks = useMemo(() => {
    const copy = [...tracks];
    if (sort === 'az') {
      return copy.sort((a, b) => a.title.localeCompare(b.title));
    }
    return copy.sort(
      (a, b) =>
        b.addedAt.localeCompare(a.addedAt) || a.title.localeCompare(b.title)
    );
  }, [tracks, sort]);

  const downloadedAlbums = albums.filter((alb) =>
    tracks.some((t) => t.albumId === alb.id && t.downloaded)
  );

  const sortByName = <T extends { name?: string; title?: string }>(arr: T[]) => {
    if (sort !== 'az') return arr;
    return [...arr].sort((a, b) =>
      (a.name ?? a.title ?? '').localeCompare(b.name ?? b.title ?? '')
    );
  };

  const items: {
    id: string;
    title: string;
    subtitle: string;
    route: `/playlist/${string}` | `/album/${string}`;
    coverUrl?: string | null;
    isLiked?: boolean;
    downloaded?: boolean;
  }[] = [];

  if (filter === 'all' || filter === 'playlists') {
    const liked = playlists.find((p) => p.id === 'pl-liked');
    if (liked) {
      items.push({
        id: liked.id,
        title: liked.name,
        subtitle: `Playlist · ${liked.trackIds.length} songs`,
        route: `/playlist/${liked.id}`,
        coverUrl: liked.coverUrl,
        isLiked: true,
        downloaded: true,
      });
    }
    sortByName(playlists.filter((p) => p.id !== 'pl-liked')).forEach((pl) => {
      items.push({
        id: pl.id,
        title: pl.name,
        subtitle: `Playlist · ${pl.trackIds.length} songs`,
        route: `/playlist/${pl.id}`,
        coverUrl: pl.coverUrl,
      });
    });
  }

  if (filter === 'all' || filter === 'albums' || filter === 'downloaded') {
    const source = filter === 'downloaded' ? downloadedAlbums : albums;
    sortByName(source).forEach((alb) => {
      const albTracks = tracks.filter((t) => t.albumId === alb.id);
      const hasDownload = albTracks.some((t) => t.downloaded);
      items.push({
        id: alb.id,
        title: alb.title,
        subtitle: `Album · ${albTracks.length} song${albTracks.length === 1 ? '' : 's'}`,
        route: `/album/${alb.id}`,
        coverUrl: alb.coverUrl,
        downloaded: hasDownload,
      });
    });
  }

  const visibleTracks = useMemo(() => {
    if (filter === 'songs' || filter === 'all') return sortedTracks;
    if (filter === 'downloaded') {
      return sortedTracks.filter((t) => t.downloaded);
    }
    return [];
  }, [filter, sortedTracks]);

  const visibleTrackIds = useMemo(
    () => visibleTracks.map((t) => t.id),
    [visibleTracks]
  );

  const handleCreatePlaylist = () => {
    const pl = createPlaylist(`Playlist #${playlists.length}`);
    router.push(`/playlist/${pl.id}`);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Your Library</Text>
        <View style={styles.headerRight}>
          <Pressable hitSlop={10} onPress={handleCreatePlaylist}>
            <Ionicons name="add" size={28} color={colors.text} />
          </Pressable>
        </View>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.chipsScroll}
        contentContainerStyle={styles.chips}
      >
        {(
          [
            ['all', 'All'],
            ['songs', 'Songs'],
            ['playlists', 'Playlists'],
            ['albums', 'Albums'],
            ['downloaded', 'Downloaded'],
          ] as [Filter, string][]
        ).map(([key, label]) => {
          const active = filter === key;
          return (
            <Pressable key={key} onPress={() => setFilter(key)}>
              {active ? (
                <LinearGradient
                  colors={[colors.accentBlue, colors.accentPurple]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.chipActive}
                >
                  <Text style={styles.chipTextActive}>{label}</Text>
                </LinearGradient>
              ) : (
                <View style={styles.chip}>
                  <Text style={styles.chipText}>{label}</Text>
                </View>
              )}
            </Pressable>
          );
        })}
      </ScrollView>

      <View style={styles.controlsRow}>
        <Pressable
          style={styles.sortBtn}
          onPress={() => setSort((s) => (s === 'recent' ? 'az' : 'recent'))}
        >
          <Ionicons
            name="swap-vertical"
            size={16}
            color={colors.textSecondary}
          />
          <Text style={styles.sortText}>
            {sort === 'recent' ? 'Recently added' : 'A–Z'}
          </Text>
        </Pressable>
        <View style={styles.controlsRight}>
          {tracks.length > 0 && (
            <Pressable
              style={styles.downloadAllBtn}
              disabled={
                downloadingTrackIds.length > 0 ||
                tracks.every((t) => t.downloaded)
              }
              onPress={() => void downloadAllTracks()}
            >
              <Ionicons
                name={
                  tracks.every((t) => t.downloaded)
                    ? 'checkmark-circle'
                    : 'arrow-down-circle-outline'
                }
                size={15}
                color={colors.accentBlue}
              />
              <Text style={styles.downloadAllText}>
                {downloadingTrackIds.length > 0
                  ? `Downloading (${downloadingTrackIds.length})`
                  : tracks.every((t) => t.downloaded)
                  ? 'All downloaded'
                  : 'Download all'}
              </Text>
            </Pressable>
          )}
          <Pressable hitSlop={10} onPress={() => setGrid((g) => !g)}>
            <Ionicons
              name={grid ? 'list' : 'grid-outline'}
              size={20}
              color={colors.textSecondary}
            />
          </Pressable>
        </View>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={
          grid ? styles.gridContent : styles.listContent
        }
      >
        {items.map((item) =>
          grid ? (
            <Pressable
              key={item.id}
              style={styles.gridCard}
              onPress={() => router.push(item.route)}
            >
              <CoverTile
                id={item.id}
                label={item.title}
                coverUrl={item.coverUrl}
                size={156}
                isLiked={item.isLiked}
              />
              <Text style={styles.itemTitle} numberOfLines={1}>
                {item.title}
              </Text>
              <Text style={styles.itemSub} numberOfLines={1}>
                {item.subtitle}
              </Text>
            </Pressable>
          ) : (
            <Pressable
              key={item.id}
              style={styles.listRow}
              onPress={() => router.push(item.route)}
            >
              <CoverTile
                id={item.id}
                label={item.title}
                coverUrl={item.coverUrl}
                size={54}
                isLiked={item.isLiked}
              />
              <View style={{ flex: 1 }}>
                <Text style={styles.itemTitle} numberOfLines={1}>
                  {item.title}
                </Text>
                <View style={styles.subRow}>
                  {item.downloaded && (
                    <Ionicons
                      name="arrow-down-circle"
                      size={14}
                      color={colors.accentBlue}
                      style={{ marginRight: 4 }}
                    />
                  )}
                  <Text style={styles.itemSub} numberOfLines={1}>
                    {item.subtitle}
                  </Text>
                </View>
              </View>
            </Pressable>
          )
        )}

        {!grid && items.length > 0 && visibleTracks.length > 0 && (
          <Text style={styles.sectionLabel}>Songs</Text>
        )}

        {visibleTracks.map((t) =>
          grid ? (
            <Pressable
              key={t.id}
              style={styles.gridCard}
              onPress={() => playTrack(t.id, visibleTrackIds, 'Songs')}
            >
              <CoverTile
                id={t.albumId || t.id}
                label={t.title}
                coverUrl={t.coverUrl}
                size={156}
              />
              <Text style={styles.itemTitle} numberOfLines={1}>
                {t.title}
              </Text>
              <Text style={styles.itemSub} numberOfLines={1}>
                {formatDuration(t.durationMs)}
              </Text>
            </Pressable>
          ) : (
            <TrackRow
              key={t.id}
              track={t}
              queueIds={visibleTrackIds}
              sourceLabel={sort === 'recent' ? 'Recently added' : 'Songs'}
            />
          )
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 10,
  },
  title: {
    color: colors.text,
    fontSize: 28,
    fontWeight: '800',
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  chipsScroll: {
    maxHeight: 44,
  },
  chips: {
    paddingHorizontal: 16,
    gap: 8,
    alignItems: 'center',
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: colors.surfaceHover,
  },
  chipActive: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
  },
  chipText: {
    color: colors.textSecondary,
    fontSize: 13,
    fontWeight: '600',
  },
  chipTextActive: {
    color: '#0B0E14',
    fontSize: 13,
    fontWeight: '700',
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  sortBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  controlsRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  downloadAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(56,189,248,0.14)',
  },
  downloadAllText: {
    color: colors.accentBlue,
    fontSize: 12,
    fontWeight: '600',
  },
  sortText: {
    color: colors.textSecondary,
    fontSize: 13,
    fontWeight: '600',
  },
  listContent: {
    paddingBottom: 24,
  },
  sectionLabel: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    paddingHorizontal: 16,
    marginTop: 16,
    marginBottom: 4,
  },
  gridContent: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 16,
    gap: 14,
    paddingBottom: 24,
  },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 7,
  },
  gridCard: {
    width: '47%',
  },
  itemTitle: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '600',
    marginTop: 4,
  },
  subRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  itemSub: {
    color: colors.textSecondary,
    fontSize: 13,
  },
});

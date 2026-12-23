import React, { useState } from 'react';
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
import { colors } from '@smile/shared';
import { useMusic } from './MusicContext';
import { usePlaylists } from '../playlist/PlaylistContext';
import { CoverTile } from './CoverTile';

type Filter = 'all' | 'playlists' | 'artists' | 'albums' | 'downloaded';
type SortMode = 'recent' | 'az';

export function MusicLibraryScreen() {
  const { artists, albums, tracks, getArtist } = useMusic();
  const { playlists, createPlaylist } = usePlaylists();
  const [filter, setFilter] = useState<Filter>('all');
  const [sort, setSort] = useState<SortMode>('recent');
  const [grid, setGrid] = useState(false);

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
    route: `/playlist/${string}` | `/album/${string}` | `/artist/${string}`;
    round?: boolean;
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
      });
    });
  }

  if (filter === 'all' || filter === 'artists') {
    sortByName(artists).forEach((art) => {
      items.push({
        id: art.id,
        title: art.name,
        subtitle: 'Artist',
        route: `/artist/${art.id}`,
        round: true,
      });
    });
  }

  if (filter === 'all' || filter === 'albums' || filter === 'downloaded') {
    const source = filter === 'downloaded' ? downloadedAlbums : albums;
    sortByName(source).forEach((alb) => {
      const hasDownload = tracks.some(
        (t) => t.albumId === alb.id && t.downloaded
      );
      items.push({
        id: alb.id,
        title: alb.title,
        subtitle: `Album · ${getArtist(alb.artistId)?.name ?? 'Artist'}`,
        route: `/album/${alb.id}`,
        downloaded: hasDownload,
      });
    });
  }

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
            ['playlists', 'Playlists'],
            ['artists', 'Artists'],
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
        <Pressable hitSlop={10} onPress={() => setGrid((g) => !g)}>
          <Ionicons
            name={grid ? 'list' : 'grid-outline'}
            size={20}
            color={colors.textSecondary}
          />
        </Pressable>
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
                size={156}
                round={item.round}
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
                size={54}
                round={item.round}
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
  sortText: {
    color: colors.textSecondary,
    fontSize: 13,
    fontWeight: '600',
  },
  listContent: {
    paddingBottom: 24,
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

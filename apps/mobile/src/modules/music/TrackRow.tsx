import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { type Track, colors, formatDuration } from '@smile/shared';
import { useMusic } from './MusicContext';
import { usePlayer } from '../player/PlayerContext';
import { CoverTile } from './CoverTile';

interface TrackRowProps {
  track: Track;
  index?: number;
  queueIds: string[];
  sourceLabel: string;
  showCover?: boolean;
}

export function TrackRow({
  track,
  index,
  queueIds,
  sourceLabel,
  showCover = true,
}: TrackRowProps) {
  const { getAlbum, isTrackDownloading } = useMusic();
  const { currentTrack, playTrack, openActionSheet } = usePlayer();
  const album = getAlbum(track.albumId);
  const isCurrent = currentTrack?.id === track.id;
  const downloading = isTrackDownloading(track.id);

  return (
    <Pressable
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
      onPress={() => playTrack(track.id, queueIds, sourceLabel)}
    >
      {showCover ? (
        <CoverTile
          id={track.albumId || track.id}
          label={album?.title ?? track.title}
          coverUrl={track.coverUrl ?? album?.coverUrl}
          size={46}
        />
      ) : (
        <Text style={[styles.index, isCurrent && { color: colors.accentBlue }]}>
          {index !== undefined ? index + 1 : ''}
        </Text>
      )}

      <View style={styles.meta}>
        <Text
          style={[styles.title, isCurrent && { color: colors.accentBlue }]}
          numberOfLines={1}
        >
          {track.title}
        </Text>
        <View style={styles.subRow}>
          {downloading ? (
            <ActivityIndicator
              size="small"
              color={colors.accentBlue}
              style={{ marginRight: 6, transform: [{ scale: 0.7 }] }}
            />
          ) : (
            track.downloaded && (
              <Ionicons
                name="arrow-down-circle"
                size={14}
                color={colors.accentBlue}
                style={{ marginRight: 4 }}
              />
            )
          )}
          <Text style={styles.subtitle} numberOfLines={1}>
            {album ? `${album.title} · ` : ''}
            {formatDuration(track.durationMs)}
          </Text>
        </View>
      </View>

      <Pressable
        hitSlop={10}
        onPress={() => openActionSheet(track.id)}
        style={styles.more}
      >
        <Ionicons
          name="ellipsis-horizontal"
          size={20}
          color={colors.textSecondary}
        />
      </Pressable>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 16,
    gap: 12,
  },
  pressed: {
    backgroundColor: colors.surfaceHover,
  },
  index: {
    width: 24,
    textAlign: 'center',
    color: colors.textMuted,
    fontSize: 14,
    fontWeight: '600',
  },
  meta: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '600',
  },
  subRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  subtitle: {
    color: colors.textSecondary,
    fontSize: 13,
  },
  more: {
    padding: 4,
  },
});

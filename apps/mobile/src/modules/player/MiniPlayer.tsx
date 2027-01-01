import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { colors, formatDuration } from '@smile/shared';
import { useMusic } from '../music/MusicContext';
import { usePlayer } from './PlayerContext';
import { CoverTile } from '../music/CoverTile';

export function MiniPlayer() {
  const { getAlbum, toggleLike } = useMusic();
  const { currentTrack, isPlaying, progressMs, durationMs, togglePlay } =
    usePlayer();

  if (!currentTrack) return null;

  const album = getAlbum(currentTrack.albumId);
  const totalMs = durationMs > 0 ? durationMs : currentTrack.durationMs;
  const ratio = totalMs > 0 ? Math.min(1, progressMs / totalMs) : 0;

  return (
    <Pressable
      style={styles.container}
      onPress={() => router.push('/now-playing')}
    >
      <View style={styles.row}>
        <CoverTile
          id={currentTrack.albumId || currentTrack.id}
          label={album?.title ?? currentTrack.title}
          coverUrl={currentTrack.coverUrl ?? album?.coverUrl}
          size={42}
        />
        <View style={styles.meta}>
          <Text style={styles.title} numberOfLines={1}>
            {currentTrack.title}
          </Text>
          <Text style={styles.subtitle} numberOfLines={1}>
            {album?.title ?? formatDuration(totalMs)}
          </Text>
        </View>
        <Pressable
          hitSlop={10}
          style={styles.action}
          onPress={(e) => {
            e.stopPropagation();
            void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            toggleLike(currentTrack.id);
          }}
        >
          <Ionicons
            name={currentTrack.liked ? 'heart' : 'heart-outline'}
            size={22}
            color={currentTrack.liked ? colors.accentBlue : colors.textSecondary}
          />
        </Pressable>
        <Pressable
          hitSlop={10}
          style={styles.action}
          onPress={(e) => {
            e.stopPropagation();
            togglePlay();
          }}
        >
          <Ionicons
            name={isPlaying ? 'pause' : 'play'}
            size={24}
            color={colors.text}
          />
        </Pressable>
      </View>

      <View style={styles.progressBg}>
        <LinearGradient
          colors={[colors.accentBlue, colors.accentPurple]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={[styles.progressFill, { width: `${ratio * 100}%` }]}
        />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 8,
    marginBottom: 4,
    backgroundColor: colors.elevated,
    borderRadius: 10,
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#2E2E2E',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 8,
    gap: 10,
  },
  meta: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '700',
  },
  subtitle: {
    color: colors.textSecondary,
    fontSize: 12,
    marginTop: 1,
  },
  action: {
    padding: 4,
  },
  progressBg: {
    height: 2,
    backgroundColor: '#333333',
  },
  progressFill: {
    height: 2,
  },
});

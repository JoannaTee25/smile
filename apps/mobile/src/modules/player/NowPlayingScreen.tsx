import React from 'react';
import {
  Dimensions,
  type GestureResponderEvent,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { colors, coverColors, formatDuration, hexToRgba } from '@smile/shared';
import { useMusic } from '../music/MusicContext';
import { usePlayer } from './PlayerContext';
import { CoverTile } from '../music/CoverTile';

const { width } = Dimensions.get('window');
const ART_SIZE = Math.min(340, width - 56);

export function NowPlayingScreen() {
  const insets = useSafeAreaInsets();
  const { getArtist, getAlbum, toggleLike } = useMusic();
  const {
    currentTrack,
    sourceLabel,
    isPlaying,
    progressMs,
    shuffle,
    repeat,
    togglePlay,
    next,
    prev,
    seek,
    toggleShuffle,
    cycleRepeat,
    openActionSheet,
  } = usePlayer();

  if (!currentTrack) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <Text style={{ color: colors.textSecondary }}>Nothing playing</Text>
      </View>
    );
  }

  const artist = getArtist(currentTrack.artistId);
  const album = getAlbum(currentTrack.albumId);
  const [c1, c2] = coverColors(currentTrack.albumId || currentTrack.id);
  const ratio =
    currentTrack.durationMs > 0
      ? Math.min(1, progressMs / currentTrack.durationMs)
      : 0;
  const remaining = Math.max(0, currentTrack.durationMs - progressMs);

  const handleScrub = (e: GestureResponderEvent) => {
    const barWidth = width - 48;
    const x = Math.max(0, Math.min(barWidth, e.nativeEvent.locationX));
    seek((x / barWidth) * currentTrack.durationMs);
  };

  return (
    <LinearGradient
      colors={[hexToRgba(c1, 0.55), hexToRgba(c2, 0.25), colors.bg]}
      style={[
        styles.container,
        {
          paddingTop: Math.max(18, insets.top),
          paddingBottom: Math.max(24, insets.bottom + 12),
        },
      ]}
    >
      <View style={styles.topBar}>
        <Pressable hitSlop={12} onPress={() => router.back()}>
          <Ionicons name="chevron-down" size={28} color={colors.text} />
        </Pressable>
        <View style={{ alignItems: 'center', flex: 1 }}>
          <Text style={styles.playingFrom}>PLAYING FROM</Text>
          <Text style={styles.source} numberOfLines={1}>
            {sourceLabel}
          </Text>
        </View>
        <Pressable
          hitSlop={12}
          onPress={() => openActionSheet(currentTrack.id)}
        >
          <Ionicons name="ellipsis-horizontal" size={24} color={colors.text} />
        </Pressable>
      </View>

      <View style={styles.artWrap}>
        <CoverTile
          id={currentTrack.albumId || currentTrack.id}
          label={album?.title ?? currentTrack.title}
          coverUrl={currentTrack.coverUrl ?? album?.coverUrl}
          size={ART_SIZE}
          fontSize={96}
        />
      </View>

      <View style={styles.bottom}>
        <View style={styles.infoRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.title} numberOfLines={1}>
              {currentTrack.title}
            </Text>
            <Text style={styles.artist} numberOfLines={1}>
              {artist?.name ?? 'Unknown Artist'}
            </Text>
          </View>
          <Pressable
            hitSlop={12}
            onPress={() => {
              void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              toggleLike(currentTrack.id);
            }}
          >
            <Ionicons
              name={currentTrack.liked ? 'heart' : 'heart-outline'}
              size={28}
              color={currentTrack.liked ? colors.accentBlue : colors.text}
            />
          </Pressable>
        </View>

        <Pressable style={styles.scrubArea} onPress={handleScrub}>
          <View style={styles.trackBg}>
            <LinearGradient
              colors={[colors.accentBlue, colors.accentPurple]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={[styles.trackFill, { width: `${ratio * 100}%` }]}
            />
            <View
              style={[
                styles.thumb,
                { left: `${Math.min(98, ratio * 100)}%` },
              ]}
            />
          </View>
          <View style={styles.timeRow}>
            <Text style={styles.time}>{formatDuration(progressMs)}</Text>
            <Text style={styles.time}>-{formatDuration(remaining)}</Text>
          </View>
        </Pressable>

        <View style={styles.controls}>
          <Pressable hitSlop={10} onPress={toggleShuffle}>
            <Ionicons
              name="shuffle"
              size={24}
              color={shuffle ? colors.accentBlue : colors.textSecondary}
            />
          </Pressable>
          <Pressable hitSlop={10} onPress={prev}>
            <Ionicons name="play-skip-back" size={32} color={colors.text} />
          </Pressable>
          <Pressable onPress={togglePlay}>
            <LinearGradient
              colors={[colors.accentBlue, colors.accentPurple]}
              style={styles.playBtn}
            >
              <Ionicons
                name={isPlaying ? 'pause' : 'play'}
                size={34}
                color="#0B0E14"
                style={!isPlaying ? { marginLeft: 4 } : undefined}
              />
            </LinearGradient>
          </Pressable>
          <Pressable hitSlop={10} onPress={next}>
            <Ionicons name="play-skip-forward" size={32} color={colors.text} />
          </Pressable>
          <Pressable hitSlop={10} onPress={cycleRepeat}>
            <Ionicons
              name="repeat"
              size={24}
              color={
                repeat === 'one'
                  ? colors.accentPurple
                  : repeat === 'all'
                  ? colors.accentBlue
                  : colors.textSecondary
              }
            />
          </Pressable>
        </View>

        <View style={styles.footer}>
          <View style={styles.airplay}>
            <Ionicons name="headset-outline" size={18} color={colors.textSecondary} />
            <Text style={styles.footerText}>AirPlay</Text>
          </View>
          <Pressable
            style={styles.airplay}
            hitSlop={10}
            onPress={() => router.push('/queue')}
          >
            <Ionicons name="list" size={20} color={colors.textSecondary} />
            <Text style={styles.footerText}>Queue</Text>
          </Pressable>
        </View>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
    paddingHorizontal: 24,
    justifyContent: 'space-between',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  playingFrom: {
    color: colors.textSecondary,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.2,
  },
  source: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '700',
    marginTop: 2,
  },
  artWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
  },
  bottom: {
    gap: 18,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  title: {
    color: colors.text,
    fontSize: 22,
    fontWeight: '800',
  },
  artist: {
    color: colors.textSecondary,
    fontSize: 16,
    marginTop: 2,
  },
  scrubArea: {
    paddingVertical: 6,
  },
  trackBg: {
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.2)',
    position: 'relative',
    justifyContent: 'center',
  },
  trackFill: {
    height: 4,
    borderRadius: 2,
  },
  thumb: {
    position: 'absolute',
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#FFFFFF',
    marginLeft: -7,
  },
  timeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  time: {
    color: colors.textSecondary,
    fontSize: 12,
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  playBtn: {
    width: 68,
    height: 68,
    borderRadius: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 6,
  },
  airplay: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  footerText: {
    color: colors.textSecondary,
    fontSize: 13,
    fontWeight: '600',
  },
});

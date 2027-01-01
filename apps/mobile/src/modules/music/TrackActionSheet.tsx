import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { colors } from '@smile/shared';
import { useMusic } from './MusicContext';
import { usePlaylists } from '../playlist/PlaylistContext';
import { usePlayer } from '../player/PlayerContext';
import { CoverTile } from './CoverTile';

export function TrackActionSheet() {
  const { getTrack, getArtist, getAlbum, toggleLike, toggleDownload } =
    useMusic();
  const { playlists, addTrackToPlaylist } = usePlaylists();
  const { actionSheetTrackId, closeActionSheet, addToQueue } = usePlayer();
  const [pickingPlaylist, setPickingPlaylist] = useState(false);

  const track = actionSheetTrackId ? getTrack(actionSheetTrackId) : undefined;
  const artist = track ? getArtist(track.artistId) : undefined;
  const album = track ? getAlbum(track.albumId) : undefined;

  const dismiss = () => {
    setPickingPlaylist(false);
    closeActionSheet();
  };

  if (!track) return null;

  return (
    <Modal
      visible={!!actionSheetTrackId}
      transparent
      animationType="slide"
      onRequestClose={dismiss}
    >
      <Pressable style={styles.backdrop} onPress={dismiss}>
        <Pressable style={styles.sheet} onPress={() => {}}>
          <View style={styles.handle} />
          <View style={styles.header}>
            <CoverTile
              id={track.albumId || track.id}
              label={album?.title ?? track.title}
              coverUrl={track.coverUrl ?? album?.coverUrl}
              size={48}
            />
            <View style={{ flex: 1 }}>
              <Text style={styles.title} numberOfLines={1}>
                {track.title}
              </Text>
              <Text style={styles.subtitle} numberOfLines={1}>
                {artist?.name ?? 'Unknown Artist'} · {album?.title ?? ''}
              </Text>
            </View>
          </View>

          {pickingPlaylist ? (
            <ScrollView style={{ maxHeight: 280 }}>
              <Text style={styles.pickerHeading}>Add to playlist</Text>
              {playlists
                .filter((p) => p.id !== 'pl-liked')
                .map((pl) => (
                  <Pressable
                    key={pl.id}
                    style={styles.item}
                    onPress={() => {
                      addTrackToPlaylist(pl.id, track.id);
                      void Haptics.notificationAsync(
                        Haptics.NotificationFeedbackType.Success
                      );
                      dismiss();
                    }}
                  >
                    <Ionicons
                      name="musical-notes-outline"
                      size={22}
                      color={colors.accentBlue}
                    />
                    <Text style={styles.itemLabel}>{pl.name}</Text>
                  </Pressable>
                ))}
            </ScrollView>
          ) : (
            <View>
              <SheetItem
                icon={track.liked ? 'heart' : 'heart-outline'}
                iconColor={track.liked ? colors.accentBlue : colors.text}
                label={track.liked ? 'Remove from Liked Songs' : 'Like song'}
                onPress={() => {
                  void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  toggleLike(track.id);
                  dismiss();
                }}
              />
              <SheetItem
                icon="add-circle-outline"
                label="Add to playlist"
                onPress={() => setPickingPlaylist(true)}
              />
              <SheetItem
                icon="list-outline"
                label="Add to queue"
                onPress={() => {
                  addToQueue(track.id);
                  dismiss();
                }}
              />
              <SheetItem
                icon={
                  track.downloaded
                    ? 'arrow-down-circle'
                    : 'arrow-down-circle-outline'
                }
                iconColor={track.downloaded ? colors.accentBlue : colors.text}
                label={
                  track.downloaded
                    ? 'Remove download'
                    : 'Download for offline play'
                }
                onPress={() => {
                  toggleDownload(track.id);
                  dismiss();
                }}
              />
              {Boolean(track.albumId) && (
                <SheetItem
                  icon="disc-outline"
                  label="Go to album"
                  onPress={() => {
                    dismiss();
                    router.push(`/album/${track.albumId}`);
                  }}
                />
              )}
              <SheetItem
                icon="person-outline"
                label="Go to artist"
                onPress={() => {
                  dismiss();
                  router.push(`/artist/${track.artistId}`);
                }}
              />
            </View>
          )}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

function SheetItem({
  icon,
  label,
  iconColor = colors.text,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  iconColor?: string;
  onPress: () => void;
}) {
  return (
    <Pressable style={styles.item} onPress={onPress}>
      <Ionicons name={icon} size={22} color={iconColor} />
      <Text style={styles.itemLabel}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.elevated,
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    paddingBottom: 32,
    paddingTop: 10,
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#555555',
    marginBottom: 14,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 20,
    paddingBottom: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.divider,
    marginBottom: 6,
  },
  title: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '700',
  },
  subtitle: {
    color: colors.textSecondary,
    fontSize: 13,
    marginTop: 2,
  },
  pickerHeading: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: 20,
    paddingVertical: 13,
  },
  itemLabel: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '500',
  },
});

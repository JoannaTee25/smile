import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { colors, formatFileSize, timeAgo } from '@smile/shared';
import { useUser } from './UserContext';
import { useMusic } from '../music/MusicContext';
import { useSync } from '../sync/SyncContext';

export function UserSettingsScreen() {
  const { profile, faceIdEnabled, setFaceIdEnabled } = useUser();
  const { tracks, downloadingTrackIds, downloadAllTracks, clearDownloads } =
    useMusic();
  const { syncStatus, session, pairError, syncNow, unpair } = useSync();

  const downloadedTracks = tracks.filter((t) => t.downloaded);
  const downloadedBytes = downloadedTracks.reduce(
    (sum, t) => sum + (t.fileSizeBytes ?? 4800000),
    0
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Pressable hitSlop={12} onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={26} color={colors.text} />
        </Pressable>
        <Text style={styles.headerTitle}>Settings</Text>
        <View style={{ width: 26 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.card}>
          <View style={styles.laptopRow}>
            <LinearGradient
              colors={[colors.accentBlue, colors.accentPurple]}
              style={styles.iconCircle}
            >
              <Ionicons name="laptop-outline" size={22} color="#0B0E14" />
            </LinearGradient>
            <View style={{ flex: 1 }}>
              <Text style={styles.cardTitle}>{syncStatus.deviceName}</Text>
              <Text style={styles.cardSub}>
                {syncStatus.state === 'syncing'
                  ? 'Syncing library over Wi-Fi...'
                  : syncStatus.state === 'never-paired'
                  ? 'Not paired yet — tap "Pair with laptop"'
                  : syncStatus.state === 'laptop-not-found'
                  ? pairError ?? 'Laptop not found on this Wi-Fi'
                  : `Synced ${
                      syncStatus.lastSyncedAt
                        ? timeAgo(syncStatus.lastSyncedAt)
                        : 'never'
                    }`}
              </Text>
            </View>
          </View>

          <Pressable
            style={styles.syncBtn}
            onPress={() => (session ? void syncNow() : router.push('/pair'))}
            disabled={syncStatus.state === 'syncing'}
          >
            <LinearGradient
              colors={[colors.accentBlue, colors.accentPurple]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.syncBtnInner}
            >
              {syncStatus.state === 'syncing' ? (
                <ActivityIndicator color="#0B0E14" size="small" />
              ) : (
                <Ionicons name={session ? 'sync' : 'qr-code-outline'} size={18} color="#0B0E14" />
              )}
              <Text style={styles.syncBtnText}>
                {syncStatus.state === 'syncing'
                  ? 'Syncing...'
                  : session
                  ? 'Sync now'
                  : 'Pair with laptop'}
              </Text>
            </LinearGradient>
          </Pressable>

          {session && (
            <Pressable style={styles.clearBtn} onPress={unpair}>
              <Text style={styles.clearBtnText}>Unpair laptop</Text>
            </Pressable>
          )}
        </View>

        <View style={styles.card}>
          <Pressable
            style={styles.row}
            onPress={() => router.push('/pair')}
          >
            <Ionicons name="qr-code-outline" size={22} color={colors.accentBlue} />
            <Text style={styles.rowLabel}>Pair with laptop</Text>
            <Ionicons
              name="chevron-forward"
              size={18}
              color={colors.textMuted}
            />
          </Pressable>

          <View style={styles.divider} />

          <View style={styles.row}>
            <Ionicons name="scan-outline" size={22} color={colors.accentPurple} />
            <Text style={styles.rowLabel}>Face ID lock</Text>
            <Switch
              value={faceIdEnabled}
              onValueChange={setFaceIdEnabled}
              trackColor={{ false: '#333333', true: colors.accentBlue }}
              thumbColor="#FFFFFF"
            />
          </View>
        </View>

        <View style={styles.card}>
          <View style={styles.row}>
            <Ionicons name="phone-portrait-outline" size={22} color={colors.textSecondary} />
            <View style={{ flex: 1 }}>
              <Text style={styles.rowLabel}>Offline storage used</Text>
              <Text style={styles.cardSub}>
                {formatFileSize(downloadedBytes)} · {downloadedTracks.length} downloaded songs
              </Text>
            </View>
          </View>

          {tracks.length > downloadedTracks.length && (
            <Pressable
              style={styles.downloadAllBtn}
              disabled={downloadingTrackIds.length > 0}
              onPress={() => void downloadAllTracks()}
            >
              {downloadingTrackIds.length > 0 ? (
                <ActivityIndicator color={colors.accentBlue} size="small" />
              ) : (
                <Ionicons
                  name="arrow-down-circle-outline"
                  size={18}
                  color={colors.accentBlue}
                />
              )}
              <Text style={styles.downloadAllBtnText}>
                {downloadingTrackIds.length > 0
                  ? `Downloading (${downloadingTrackIds.length})...`
                  : `Download all songs for offline (${tracks.length - downloadedTracks.length} left)`}
              </Text>
            </Pressable>
          )}

          <Pressable style={styles.clearBtn} onPress={() => void clearDownloads()}>
            <Text style={styles.clearBtnText}>Clear downloads</Text>
          </Pressable>
        </View>

        <Text style={styles.about}>
          Signed in as {profile.displayName} ({profile.role}){'\n'}
          Smile v0.4 · Offline Wi-Fi Music Player{'\n'}
          Uploads are only allowed from your Windows desktop app.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  headerTitle: { color: colors.text, fontSize: 18, fontWeight: '800' },
  content: { padding: 16, gap: 16, paddingBottom: 32 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 16,
    gap: 14,
  },
  laptopRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: { color: colors.text, fontSize: 16, fontWeight: '700' },
  cardSub: { color: colors.textSecondary, fontSize: 13, marginTop: 2 },
  syncBtn: { borderRadius: 999, overflow: 'hidden' },
  syncBtnInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
  },
  syncBtnText: { color: '#0B0E14', fontSize: 14, fontWeight: '800' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  rowLabel: { flex: 1, color: colors.text, fontSize: 15, fontWeight: '600' },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: colors.divider },
  downloadAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: 'rgba(56,189,248,0.16)',
    borderRadius: 999,
    paddingVertical: 10,
  },
  downloadAllBtnText: {
    color: colors.accentBlue,
    fontWeight: '700',
    fontSize: 14,
  },
  clearBtn: {
    backgroundColor: 'rgba(248,113,113,0.16)',
    borderRadius: 999,
    paddingVertical: 10,
    alignItems: 'center',
  },
  clearBtnText: { color: colors.danger, fontWeight: '700', fontSize: 14 },
  about: {
    color: colors.textMuted,
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18,
    marginTop: 8,
  },
});

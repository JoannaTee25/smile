import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { colors } from '@smile/shared';

export default function PairScreen() {
  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <Pressable hitSlop={12} onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={26} color={colors.text} />
        </Pressable>
        <Text style={styles.headerTitle}>Pair with laptop</Text>
        <View style={{ width: 26 }} />
      </View>

      <View style={styles.content}>
        <View style={styles.cameraFrame}>
          <View style={[styles.corner, styles.tl]} />
          <View style={[styles.corner, styles.tr]} />
          <View style={[styles.corner, styles.bl]} />
          <View style={[styles.corner, styles.br]} />
          <Ionicons name="qr-code-outline" size={76} color={colors.accentBlue} />
          <Text style={styles.cameraText}>Camera scanner preview (Phase 4)</Text>
        </View>

        <View style={styles.steps}>
          <Text style={styles.stepTitle}>How to connect</Text>
          <Text style={styles.step}>
            1. Open Smile on your Windows laptop and connect both devices to the same Wi-Fi.
          </Text>
          <Text style={styles.step}>
            2. Go to Manage → Pair phone on your laptop to display the QR code.
          </Text>
          <Text style={styles.step}>
            3. Point your iPhone camera at that QR code to sync your library securely.
          </Text>
        </View>

        <Pressable style={styles.doneBtn} onPress={() => router.back()}>
          <LinearGradient
            colors={[colors.accentBlue, colors.accentPurple]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.doneInner}
          >
            <Text style={styles.doneText}>Back to settings</Text>
          </LinearGradient>
        </Pressable>
      </View>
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
  content: {
    flex: 1,
    padding: 20,
    justifyContent: 'space-between',
  },
  cameraFrame: {
    height: 290,
    borderRadius: 18,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
    position: 'relative',
  },
  cameraText: {
    color: colors.textSecondary,
    fontSize: 13,
    fontWeight: '600',
  },
  corner: {
    position: 'absolute',
    width: 34,
    height: 34,
    borderColor: colors.accentPurple,
  },
  tl: { top: 20, left: 20, borderTopWidth: 4, borderLeftWidth: 4, borderTopLeftRadius: 8 },
  tr: { top: 20, right: 20, borderTopWidth: 4, borderRightWidth: 4, borderTopRightRadius: 8 },
  bl: { bottom: 20, left: 20, borderBottomWidth: 4, borderLeftWidth: 4, borderBottomLeftRadius: 8 },
  br: { bottom: 20, right: 20, borderBottomWidth: 4, borderRightWidth: 4, borderBottomRightRadius: 8 },
  steps: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 16,
    gap: 10,
  },
  stepTitle: { color: colors.text, fontSize: 16, fontWeight: '700' },
  step: { color: colors.textSecondary, fontSize: 14, lineHeight: 20 },
  doneBtn: { borderRadius: 999, overflow: 'hidden' },
  doneInner: { paddingVertical: 14, alignItems: 'center' },
  doneText: { color: '#0B0E14', fontSize: 15, fontWeight: '800' },
});

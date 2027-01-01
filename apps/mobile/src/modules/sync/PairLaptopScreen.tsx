import React, { useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { colors, parsePairingUrl } from '@smile/shared';
import { useSync } from './SyncContext';

export function PairLaptopScreen() {
  const { pairWithLaptop, pairError, syncStatus } = useSync();
  const [permission, requestPermission] = useCameraPermissions();
  const [scannerOpen, setScannerOpen] = useState(false);
  const [pairingUrl, setPairingUrl] = useState('');
  const [host, setHost] = useState('');
  const [port, setPort] = useState('47800');
  const [code, setCode] = useState('');
  const [connecting, setConnecting] = useState(false);
  const scanHandledRef = useRef(false);

  const handleOpenScanner = async () => {
    if (Platform.OS === 'web') {
      Alert.alert(
        'Camera unavailable',
        'Paste the pairing link or type the IP, Port, and Code manually.'
      );
      return;
    }
    if (!permission?.granted) {
      const next = await requestPermission();
      if (!next.granted) {
        Alert.alert(
          'Camera permission needed',
          'Allow camera access in Settings to scan the QR code, or paste the pairing link below.'
        );
        return;
      }
    }
    scanHandledRef.current = false;
    setScannerOpen(true);
  };

  const handleBarcodeScanned = async ({ data }: { data: string }) => {
    if (scanHandledRef.current || connecting) return;
    const parsed = parsePairingUrl(data);
    if (!parsed) return;

    scanHandledRef.current = true;
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setScannerOpen(false);
    setPairingUrl(data);
    setHost(parsed.host);
    setPort(String(parsed.port));
    setCode(parsed.code);

    setConnecting(true);
    try {
      const ok = await pairWithLaptop({
        pairingUrl: data,
        deviceName: 'iPhone',
      });
      if (ok) {
        router.back();
      }
    } finally {
      setConnecting(false);
    }
  };

  const handleConnect = async () => {
    if (connecting) return;
    setConnecting(true);
    try {
      const ok = await pairWithLaptop({
        pairingUrl: pairingUrl.trim() || undefined,
        host,
        port,
        code,
        deviceName: 'iPhone',
      });
      if (ok) {
        router.back();
      }
    } finally {
      setConnecting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <Pressable hitSlop={12} onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={26} color={colors.text} />
        </Pressable>
        <Text style={styles.headerTitle}>Pair with laptop</Text>
        <View style={{ width: 26 }} />
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          {scannerOpen ? (
            <View style={styles.cameraActiveFrame}>
              <CameraView
                style={StyleSheet.absoluteFill}
                facing="back"
                barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
                onBarcodeScanned={(event) => void handleBarcodeScanned(event)}
              />
              <View style={[styles.corner, styles.tl]} />
              <View style={[styles.corner, styles.tr]} />
              <View style={[styles.corner, styles.bl]} />
              <View style={[styles.corner, styles.br]} />
              <Pressable
                style={styles.closeScannerBtn}
                onPress={() => setScannerOpen(false)}
              >
                <Ionicons name="close" size={18} color="#FFFFFF" />
                <Text style={styles.closeScannerText}>Close</Text>
              </Pressable>
            </View>
          ) : (
            <Pressable
              style={styles.cameraFrame}
              onPress={() => void handleOpenScanner()}
            >
              <View style={[styles.corner, styles.tl]} />
              <View style={[styles.corner, styles.tr]} />
              <View style={[styles.corner, styles.bl]} />
              <View style={[styles.corner, styles.br]} />
              <Ionicons
                name="qr-code-outline"
                size={52}
                color={colors.accentBlue}
              />
              <Text style={styles.cameraText}>
                Tap to scan QR code with camera
              </Text>
              <Text style={styles.cameraSubText}>
                Point at the QR code under Manage → Pair phone on your laptop
              </Text>
            </Pressable>
          )}

          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Paste pairing link</Text>
            <TextInput
              style={styles.input}
              placeholder="smile://pair?host=192.168.1.x&port=47800&code=..."
              placeholderTextColor={colors.textMuted}
              autoCapitalize="none"
              autoCorrect={false}
              value={pairingUrl}
              onChangeText={setPairingUrl}
            />

            <Text style={styles.orText}>— or enter manually —</Text>

            <View style={styles.row}>
              <View style={{ flex: 2 }}>
                <Text style={styles.label}>Laptop IP</Text>
                <TextInput
                  style={styles.input}
                  placeholder="192.168.1.10"
                  placeholderTextColor={colors.textMuted}
                  autoCapitalize="none"
                  keyboardType="decimal-pad"
                  value={host}
                  onChangeText={setHost}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>Port</Text>
                <TextInput
                  style={styles.input}
                  placeholder="47800"
                  placeholderTextColor={colors.textMuted}
                  keyboardType="number-pad"
                  value={port}
                  onChangeText={setPort}
                />
              </View>
            </View>

            <Text style={styles.label}>One-time Pairing Code</Text>
            <TextInput
              style={[styles.input, { letterSpacing: 1.5 }]}
              placeholder="e.g. A1B2C3D4E5F6"
              placeholderTextColor={colors.textMuted}
              autoCapitalize="characters"
              autoCorrect={false}
              value={code}
              onChangeText={setCode}
            />

            {pairError && <Text style={styles.errorText}>{pairError}</Text>}
          </View>

          <Pressable
            style={styles.doneBtn}
            disabled={connecting || syncStatus.state === 'syncing'}
            onPress={() => void handleConnect()}
          >
            <LinearGradient
              colors={[colors.accentBlue, colors.accentPurple]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.doneInner}
            >
              {connecting ? (
                <ActivityIndicator color="#0B0E14" size="small" />
              ) : (
                <Text style={styles.doneText}>Connect &amp; Sync Library</Text>
              )}
            </LinearGradient>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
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
    padding: 18,
    gap: 16,
    paddingBottom: 32,
  },
  cameraFrame: {
    height: 190,
    borderRadius: 16,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 28,
    position: 'relative',
  },
  cameraActiveFrame: {
    height: 220,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#000000',
    position: 'relative',
  },
  cameraText: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '700',
  },
  cameraSubText: {
    color: colors.textSecondary,
    fontSize: 12,
    textAlign: 'center',
  },
  closeScannerBtn: {
    position: 'absolute',
    top: 12,
    right: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(18,18,18,0.78)',
  },
  closeScannerText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  corner: {
    position: 'absolute',
    width: 26,
    height: 26,
    borderColor: colors.accentPurple,
  },
  tl: { top: 16, left: 16, borderTopWidth: 3, borderLeftWidth: 3, borderTopLeftRadius: 6 },
  tr: { top: 16, right: 16, borderTopWidth: 3, borderRightWidth: 3, borderTopRightRadius: 6 },
  bl: { bottom: 16, left: 16, borderBottomWidth: 3, borderLeftWidth: 3, borderBottomLeftRadius: 6 },
  br: { bottom: 16, right: 16, borderBottomWidth: 3, borderRightWidth: 3, borderBottomRightRadius: 6 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 16,
    gap: 10,
  },
  sectionTitle: { color: colors.text, fontSize: 15, fontWeight: '700' },
  label: { color: colors.textSecondary, fontSize: 12, fontWeight: '600', marginBottom: 4 },
  row: { flexDirection: 'row', gap: 10 },
  input: {
    backgroundColor: colors.elevated,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: colors.text,
    fontSize: 14,
  },
  orText: {
    color: colors.textMuted,
    fontSize: 12,
    textAlign: 'center',
    marginVertical: 4,
  },
  errorText: { color: colors.danger, fontSize: 13, marginTop: 4 },
  doneBtn: { borderRadius: 999, overflow: 'hidden' },
  doneInner: { paddingVertical: 14, alignItems: 'center' },
  doneText: { color: '#0B0E14', fontSize: 15, fontWeight: '800' },
});

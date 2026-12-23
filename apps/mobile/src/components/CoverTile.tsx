import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { coverColors, coverInitials } from '@smile/shared';

interface CoverTileProps {
  id: string;
  label: string;
  size: number;
  round?: boolean;
  isLiked?: boolean;
  fontSize?: number;
}

export function CoverTile({
  id,
  label,
  size,
  round = false,
  isLiked = false,
  fontSize,
}: CoverTileProps) {
  const [c1, c2] = isLiked ? ['#38BDF8', '#A78BFA'] : coverColors(id);
  const borderRadius = round ? size / 2 : Math.max(4, Math.round(size * 0.08));

  return (
    <LinearGradient
      colors={[c1, c2]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[
        styles.tile,
        {
          width: size,
          height: size,
          borderRadius,
        },
      ]}
    >
      {isLiked ? (
        <Ionicons
          name="heart"
          size={Math.round(size * 0.45)}
          color="#0B0E14"
        />
      ) : (
        <View>
          <Text
            style={[
              styles.initials,
              { fontSize: fontSize ?? Math.max(12, Math.round(size * 0.34)) },
            ]}
          >
            {coverInitials(label)}
          </Text>
        </View>
      )}
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  tile: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  initials: {
    color: '#0B0E14',
    fontWeight: '800',
    letterSpacing: -0.5,
  },
});

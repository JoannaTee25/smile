import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { coverColors, coverInitials } from '@smile/shared';

interface CoverTileProps {
  id: string;
  label: string;
  coverUrl?: string | null;
  size: number;
  round?: boolean;
  isLiked?: boolean;
  fontSize?: number;
}

export function CoverTile({
  id,
  label,
  coverUrl,
  size,
  round = false,
  isLiked = false,
  fontSize,
}: CoverTileProps) {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [coverUrl]);

  const [c1, c2] = isLiked ? ['#38BDF8', '#A78BFA'] : coverColors(id);
  const borderRadius = round ? size / 2 : Math.max(4, Math.round(size * 0.08));
  const showImage = Boolean(coverUrl && !isLiked && !imgError);

  if (showImage) {
    return (
      <View
        style={[
          styles.tile,
          { width: size, height: size, borderRadius },
        ]}
      >
        <Image
          source={{ uri: coverUrl! }}
          style={{ width: size, height: size, borderRadius }}
          contentFit="cover"
          onError={() => setImgError(true)}
        />
      </View>
    );
  }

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

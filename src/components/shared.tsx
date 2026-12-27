import { useState, type ReactNode } from 'react';
import {
  Image,
  StyleSheet,
  Text,
  View,
  type ImageStyle,
  type TextStyle,
} from 'react-native';
import { colors, radii, spacing, typography } from '@/theme/tokens';

export interface AppTextProps {
  children: ReactNode;
  style?: TextStyle;
  numberOfLines?: number;
  accessibilityLabel?: string;
}

export function AppText({ children, style, numberOfLines, accessibilityLabel }: AppTextProps) {
  return (
    <Text
      accessibilityLabel={accessibilityLabel}
      numberOfLines={numberOfLines}
      style={[{ color: colors.text.primary }, style]}
    >
      {children}
    </Text>
  );
}

export interface AvatarProps {
  uri?: string;
  initials: string;
  size?: number;
  rounded?: boolean;
}

export function Avatar({ uri, initials, size = 48, rounded = true }: AvatarProps) {
  const [imageFailed, setImageFailed] = useState(false);
  if (uri && !imageFailed) {
    return (
      <Image
        source={{ uri }}
        onError={() => setImageFailed(true)}
        style={{ width: size, height: size, borderRadius: rounded ? size / 2 : radii.chip }}
      />
    );
  }
  return (
    <View
      accessibilityLabel={`${initials} avatar`}
      style={{
        width: size,
        height: size,
        borderRadius: rounded ? size / 2 : radii.chip,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.brand.lavenderSoft,
      }}
    >
      <AppText style={{ color: colors.brand.primary, fontWeight: '700', fontSize: size * 0.32 }}>
        {initials.slice(0, 2).toUpperCase()}
      </AppText>
    </View>
  );
}

export interface ImageFrameProps {
  uri: string;
  style?: ImageStyle;
  resizeMode?: 'cover' | 'contain';
  fallback?: ReactNode;
}

export function ImageFrame({ uri, style, resizeMode = 'cover', fallback }: ImageFrameProps) {
  const [failed, setFailed] = useState(false);
  if (!uri || failed) return <View style={style}>{fallback}</View>;
  return (
    <Image
      source={{ uri }}
      onError={() => setFailed(true)}
      resizeMode={resizeMode}
      style={style}
    />
  );
}

export function Divider() {
  return <View style={{ height: 1, backgroundColor: colors.border.subtle }} />;
}

export function initialsFromName(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0] ?? '')
    .join('')
    .toUpperCase();
}

import { useState, type ReactNode } from 'react';
import {
  Image,
  StyleSheet,
  Text,
  View,
  type ImageStyle,
  type StyleProp,
  type TextProps,
  type TextStyle,
} from 'react-native';
import { colors, fonts, radii } from '@/theme/tokens';

const ARABIC_RE = /[\u0600-\u06FF]/;

function containsArabic(node: ReactNode): boolean {
  if (typeof node === 'string') return ARABIC_RE.test(node);
  if (typeof node === 'number' || node == null || typeof node === 'boolean') return false;
  if (Array.isArray(node)) return node.some(containsArabic);
  return false;
}

function cairoFontForWeight(weight: TextStyle['fontWeight']): string {
  const normalized = String(weight ?? '400');
  if (normalized === 'bold' || normalized === '700' || normalized === '800' || normalized === '900') {
    return fonts.bold;
  }
  if (normalized === '500' || normalized === '600') {
    return fonts.semibold;
  }
  return fonts.regular;
}

export interface AppTextProps {
  children: ReactNode;
  style?: StyleProp<TextStyle>;
  numberOfLines?: number;
  accessibilityLabel?: string;
  accessibilityRole?: TextProps['accessibilityRole'];
  accessibilityLiveRegion?: TextProps['accessibilityLiveRegion'];
}

export function AppText({
  children,
  style,
  numberOfLines,
  accessibilityLabel,
  accessibilityRole,
  accessibilityLiveRegion,
}: AppTextProps) {
  const hasArabic = containsArabic(children);
  const flattened = hasArabic ? StyleSheet.flatten(style) : undefined;
  const useArabicFont = hasArabic && !flattened?.fontFamily;
  const arabicStyle: TextStyle | undefined = useArabicFont
    ? { fontFamily: cairoFontForWeight(flattened?.fontWeight), fontWeight: 'normal' }
    : undefined;

  return (
    <Text
      accessibilityLabel={accessibilityLabel}
      accessibilityRole={accessibilityRole}
      accessibilityLiveRegion={accessibilityLiveRegion}
      numberOfLines={numberOfLines}
      style={[{ color: colors.text.primary }, style, arabicStyle]}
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

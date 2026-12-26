import { useMemo } from 'react';
import { View } from 'react-native';
import { create } from 'qrcode';
import Svg, { Path, Rect } from 'react-native-svg';
import { colors } from '@/theme/tokens';

export interface QrCodeSvgProps {
  value: string;
  size?: number;
  accessibilityLabel?: string;
}

const QUIET_ZONE = 4;

export function QrCodeSvg({ value, size = 180, accessibilityLabel }: QrCodeSvgProps) {
  const qr = useMemo(() => create(value, { errorCorrectionLevel: 'H' }), [value]);
  const dimension = qr.modules.size + QUIET_ZONE * 2;
  const path = useMemo(() => {
    let data = '';
    for (let row = 0; row < qr.modules.size; row += 1) {
      for (let column = 0; column < qr.modules.size; column += 1) {
        if (qr.modules.get(row, column)) {
          data += `M${column + QUIET_ZONE} ${row + QUIET_ZONE}h1v1h-1z`;
        }
      }
    }
    return data;
  }, [qr]);
  const center = Math.floor(qr.modules.size / 2) + QUIET_ZONE;

  return (
    <View
      accessible
      accessibilityLabel={accessibilityLabel ?? `QR code for ${value}`}
      style={{ width: size, height: size, alignSelf: 'center', backgroundColor: colors.surface.card }}
    >
      <Svg width={size} height={size} viewBox={`0 0 ${dimension} ${dimension}`}>
        <Rect width={dimension} height={dimension} fill={colors.surface.card} />
        <Path d={path} fill={colors.text.primary} />
        <Rect x={center} y={center} width={1} height={1} fill={colors.brand.primary} />
      </Svg>
    </View>
  );
}

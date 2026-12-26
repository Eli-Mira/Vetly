import { useMemo } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Line, Polyline, Rect, Text as SvgText } from 'react-native-svg';
import type { WeightEntry } from '@/data/canonical-dataset';
import { colors, spacing, typography } from '@/theme/tokens';
import { AppText } from './shared';

export interface WeightChartSvgProps {
  entries: WeightEntry[];
  healthyRangeKg: [number, number];
  currentWeightLabel?: string;
  width?: number;
  height?: number;
}

export function WeightChartSvg({
  entries,
  healthyRangeKg,
  currentWeightLabel,
  width = 320,
  height = 184,
}: WeightChartSvgProps) {
  const chart = useMemo(() => {
    const padding = { left: 44, right: 12, top: 20, bottom: 28 };
    const innerWidth = width - padding.left - padding.right;
    const innerHeight = height - padding.top - padding.bottom;
    const values = entries.map((entry) => entry.kg);
    const minimum = Math.min(...values, healthyRangeKg[0]);
    const maximum = Math.max(...values, healthyRangeKg[1]);
    const spread = Math.max(maximum - minimum, 1);
    const plotMinimum = minimum - spread * 0.1;
    const plotMaximum = maximum + spread * 0.1;
    const y = (value: number) =>
      padding.top + ((plotMaximum - value) / (plotMaximum - plotMinimum)) * innerHeight;
    const points = entries.map((entry, index) => ({
      x: padding.left + (entries.length <= 1 ? innerWidth / 2 : (index / (entries.length - 1)) * innerWidth),
      y: y(entry.kg),
      label: entry.date,
      kg: entry.kg,
    }));

    return {
      points,
      polyline: points.map((point) => `${point.x},${point.y}`).join(' '),
      bandY: y(healthyRangeKg[1]),
      bandHeight: Math.max(0, y(healthyRangeKg[0]) - y(healthyRangeKg[1])),
      padding,
      innerWidth,
      axisMaximum: Math.ceil(plotMaximum * 10) / 10,
      axisMinimum: Math.floor(plotMinimum * 10) / 10,
    };
  }, [entries, healthyRangeKg, height, width]);

  if (!entries.length) return null;
  const current = chart.points[chart.points.length - 1];
  return (
    <View accessibilityLabel={`Weight chart, current weight ${current.kg} kilograms`}>
      <Svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
        <Rect
          x={chart.padding.left}
          y={chart.bandY}
          width={chart.innerWidth}
          height={chart.bandHeight}
          fill={colors.brand.lavender}
          opacity={0.35}
          rx={6}
        />
        <Line
          x1={chart.padding.left}
          y1={chart.padding.top}
          x2={chart.padding.left}
          y2={height - chart.padding.bottom}
          stroke={colors.border.subtle}
          strokeWidth={1}
        />
        <Line
          x1={chart.padding.left}
          y1={height - chart.padding.bottom}
          x2={width - chart.padding.right}
          y2={height - chart.padding.bottom}
          stroke={colors.border.subtle}
          strokeWidth={1}
        />
        <SvgText
          x={chart.padding.left - spacing.sm}
          y={chart.padding.top + 4}
          textAnchor="end"
          fontSize={11}
          fill={colors.text.secondary}
        >
          {chart.axisMaximum}
        </SvgText>
        <SvgText
          x={chart.padding.left - spacing.sm}
          y={height - chart.padding.bottom + 4}
          textAnchor="end"
          fontSize={11}
          fill={colors.text.secondary}
        >
          {chart.axisMinimum}
        </SvgText>
        {chart.points.length > 1 ? (
          <Polyline
            points={chart.polyline}
            fill="none"
            stroke={colors.brand.primary}
            strokeWidth={2.5}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ) : null}
        {chart.points.map((point, index) => (
          <Circle
            key={`${point.label}-${index}`}
            cx={point.x}
            cy={point.y}
            r={index === chart.points.length - 1 ? 5 : 3}
            fill={index === chart.points.length - 1 ? colors.brand.primary : colors.brand.lavender}
            stroke={colors.surface.card}
            strokeWidth={2}
          />
        ))}
      </Svg>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingLeft: chart.padding.left }}>
        <AppText style={{ ...typography.chip, color: colors.text.secondary }}>{entries[0]?.date}</AppText>
        {entries.length > 1 ? (
          <AppText style={{ ...typography.chip, color: colors.text.secondary }}>{entries[entries.length - 1]?.date}</AppText>
        ) : null}
      </View>
      <View
        style={{
          position: 'absolute',
          top: 0,
          right: 8,
          backgroundColor: colors.brand.primary,
          borderRadius: 9999,
          paddingHorizontal: 10,
          paddingVertical: 4,
        }}
      >
        <AppText style={{ ...typography.chip, color: colors.text.inverse, fontWeight: '600' }}>
          {currentWeightLabel ?? `${current.kg} kg`}
        </AppText>
      </View>
    </View>
  );
}

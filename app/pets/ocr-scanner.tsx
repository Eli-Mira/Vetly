import { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { Image as GalleryIcon, Zap } from 'lucide-react-native';
import {
  AnimatedPressable,
  AppText,
  Icon,
  PetAnimalIcon,
  type IconName,
} from '@/components';
import { localizeDataText } from '@/i18n/data-localizer';
import { translateRecordType } from '@/i18n/translations';
import { useVetlyStore } from '@/store/vetly-store';
import { colors, layout, radii, spacing, typography } from '@/theme/tokens';

const USE_NATIVE_DRIVER = Platform.OS !== 'web';
const EASE_SCAN = Easing.inOut(Easing.cubic);

const SCAN_MODES = [
  'Vaccine Sticker',
  'Lab Report',
  'Clinic Receipt',
  'Handwritten Rx',
] as const;

type ScanMode = (typeof SCAN_MODES)[number];

interface ModeGuideSpec {
  icon: IconName;
  guideWidthPct: `${number}%`;
  guideHeightPct: `${number}%`;
  tipEn: string;
  tipAr: string;
  badgeEn: string;
  badgeAr: string;
  ghostLines: number;
}

const MODE_GUIDE: Record<ScanMode, ModeGuideSpec> = {
  'Vaccine Sticker': {
    icon: 'Syringe',
    guideWidthPct: '82%',
    guideHeightPct: '48%',
    tipEn: 'Center vaccine label, barcode & batch number',
    tipAr: 'ضع ملصق التطعيم والباركود ورقم التشغيلة بالمنتصف',
    badgeEn: 'Sticker Reticle',
    badgeAr: 'إطار الملصق',
    ghostLines: 2,
  },
  'Lab Report': {
    icon: 'FlaskConical',
    guideWidthPct: '80%',
    guideHeightPct: '74%',
    tipEn: 'Fit the full lab panel and reference values',
    tipAr: 'اجعل كامل جدول التحليل والقيم المرجعية داخل الإطار',
    badgeEn: 'Full Sheet',
    badgeAr: 'تقرير كامل',
    ghostLines: 4,
  },
  'Clinic Receipt': {
    icon: 'FileText',
    guideWidthPct: '62%',
    guideHeightPct: '76%',
    tipEn: 'Align clinic header, visit date & EGP total',
    tipAr: 'اضبط ترويسة العيادة والتاريخ والإجمالي بالجنيه',
    badgeEn: 'Receipt Strip',
    badgeAr: 'إيصال طولي',
    ghostLines: 4,
  },
  'Handwritten Rx': {
    icon: 'Pill',
    guideWidthPct: '78%',
    guideHeightPct: '72%',
    tipEn: 'Hold steady in clear light for handwriting OCR',
    tipAr: 'ثبّت الكاميرا في إضاءة واضحة لقراءة خط الطبيب',
    badgeEn: 'Rx Pad',
    badgeAr: 'روشتة طبية',
    ghostLines: 3,
  },
};

function useReduceMotion() {
  const [reduce, setReduce] = useState(false);

  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => {
        if (active) setReduce(Boolean(enabled));
      })
      .catch(() => {});

    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', (enabled) => {
      if (active) setReduce(Boolean(enabled));
    });

    return () => {
      active = false;
      sub.remove();
    };
  }, []);

  return reduce;
}

function triggerHaptic(kind: 'light' | 'medium' = 'light') {
  if (Platform.OS === 'web') return;
  const style =
    kind === 'medium'
      ? Haptics.ImpactFeedbackStyle.Medium
      : Haptics.ImpactFeedbackStyle.Light;
  Haptics.impactAsync(style).catch(() => {});
}

export default function OcrScannerScreen() {
  const { petId: initialPetId } = useLocalSearchParams<{ petId?: string }>();
  const store = useVetlyStore();
  const reduceMotion = useReduceMotion();
  const tr = (en: string, ar: string) => (store.lang === 'ar' ? ar : en);

  const [selectedPetId, setSelectedPetId] = useState<string>(
    initialPetId && store.pets.some((p) => p.id === initialPetId)
      ? initialPetId
      : (store.pets[0]?.id ?? 'pet-1'),
  );
  const [mode, setMode] = useState<ScanMode>('Vaccine Sticker');
  const [flashOn, setFlashOn] = useState(false);
  const [offlineQueue, setOfflineQueue] = useState(false);
  const [queuedCount, setQueuedCount] = useState(0);
  const [isCapturing, setIsCapturing] = useState(false);
  const [viewportHeight, setViewportHeight] = useState(280);

  const scanProgress = useRef(new Animated.Value(0)).current;
  const flashOpacity = useRef(new Animated.Value(0)).current;
  const captureTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const activeGuide = MODE_GUIDE[mode];
  const modeDisplay = translateRecordType(store.lang, mode);

  useEffect(() => {
    if (reduceMotion || isCapturing) {
      scanProgress.stopAnimation();
      return;
    }

    scanProgress.setValue(0);
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(scanProgress, {
          toValue: 1,
          duration: 2100,
          easing: EASE_SCAN,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(scanProgress, {
          toValue: 0,
          duration: 2100,
          easing: EASE_SCAN,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [isCapturing, reduceMotion, scanProgress]);

  useEffect(() => {
    return () => {
      if (captureTimerRef.current) {
        clearTimeout(captureTimerRef.current);
      }
    };
  }, []);

  const navigateToReview = (source: 'camera' | 'gallery' | 'pdf' | 'offline') => {
    const base = `/pets/ocr-review?petId=${encodeURIComponent(selectedPetId)}&mode=${encodeURIComponent(mode)}`;
    const url = source === 'offline' ? `${base}&offline=1` : `${base}&source=${source}`;
    router.push(url);
  };

  const handleCapture = (source: 'camera' | 'gallery' | 'pdf') => {
    if (isCapturing) return;

    if (source !== 'camera') {
      triggerHaptic('light');
      navigateToReview(source);
      return;
    }

    triggerHaptic('medium');
    setIsCapturing(true);

    if (!reduceMotion) {
      flashOpacity.setValue(0);
      Animated.sequence([
        Animated.timing(flashOpacity, {
          toValue: 0.52,
          duration: 75,
          easing: Easing.out(Easing.quad),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(flashOpacity, {
          toValue: 0,
          duration: 145,
          easing: Easing.in(Easing.quad),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]).start();
    }

    captureTimerRef.current = setTimeout(() => {
      setIsCapturing(false);
      if (offlineQueue) {
        setQueuedCount((count) => count + 1);
      } else {
        navigateToReview('camera');
      }
    }, 220);
  };

  const laserTravel = Math.max(viewportHeight - 48, 120);
  const laserTranslateY = scanProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [24, laserTravel],
  });

  const steps = [
    { num: '1', label: tr('Capture', 'التقاط'), active: true },
    { num: '2', label: tr('Review', 'مراجعة'), active: false },
    { num: '3', label: tr('Save', 'حفظ'), active: false },
  ];

  return (
    <View style={styles.root}>
      <SafeAreaView style={[styles.frame, { direction: store.isRTL ? 'rtl' : 'ltr' }]}>
        {/* Top Bar: Back + Horizontal Pet Pill Selector + Flash */}
        <View style={styles.topBar}>
          <AnimatedPressable
            accessibilityRole="button"
            accessibilityLabel={store.t('closeLabel')}
            onPress={() => router.back()}
            haptic
            style={styles.glassCircleBtn}
          >
            <Icon name="ChevronLeft" size={20} color={colors.text.inverse} flipInRTL />
          </AnimatedPressable>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.petScrollContent}
            style={styles.petScroll}
          >
            {store.pets.map((pet) => {
              const active = pet.id === selectedPetId;
              const petLabel = localizeDataText(store.lang, pet.name);
              return (
                <Pressable
                  key={pet.id}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  accessibilityLabel={petLabel}
                  onPress={() => {
                    triggerHaptic('light');
                    setSelectedPetId(pet.id);
                  }}
                  style={[styles.petPill, active && styles.petPillActive]}
                >
                  <PetAnimalIcon
                    category={pet.type}
                    size={16}
                    color={active ? colors.text.inverse : colors.brand.lavender}
                  />
                  <AppText
                    numberOfLines={1}
                    style={{
                      ...typography.supportMedium,
                      color: active ? colors.text.inverse : 'rgba(255,255,255,0.84)',
                      fontWeight: active ? '600' : '500',
                    }}
                  >
                    {petLabel}
                  </AppText>
                </Pressable>
              );
            })}
          </ScrollView>

          <AnimatedPressable
            accessibilityRole="button"
            accessibilityLabel={flashOn ? store.t('flashOnLabel') : store.t('flashAutoLabel')}
            accessibilityState={{ selected: flashOn }}
            onPress={() => {
              triggerHaptic('light');
              setFlashOn((prev) => !prev);
            }}
            style={[styles.glassCircleBtn, flashOn && styles.flashActiveBtn]}
          >
            <Zap
              size={18}
              strokeWidth={1.85}
              color={flashOn ? colors.accent.amber : colors.text.inverse}
              fill={flashOn ? colors.accent.amber : 'none'}
            />
          </AnimatedPressable>
        </View>

        {/* Compact 3-Step Workflow Progress Header */}
        <View style={styles.stepperRow} accessibilityRole="summary">
          {steps.map((step, idx) => (
            <View key={step.num} style={styles.stepItemWrap}>
              <View style={[styles.stepPill, step.active && styles.stepPillActive]}>
                <View style={[styles.stepDot, step.active && styles.stepDotActive]}>
                  <AppText
                    style={{
                      fontSize: 10,
                      lineHeight: 12,
                      fontWeight: '700',
                      color: step.active ? colors.brand.primary : 'rgba(255,255,255,0.6)',
                    }}
                  >
                    {step.num}
                  </AppText>
                </View>
                <AppText
                  numberOfLines={1}
                  style={{
                    ...typography.chip,
                    fontWeight: step.active ? '700' : '500',
                    color: step.active ? colors.text.inverse : 'rgba(255,255,255,0.58)',
                  }}
                >
                  {step.label}
                </AppText>
              </View>
              {idx < steps.length - 1 ? <View style={styles.stepConnector} /> : null}
            </View>
          ))}
        </View>

        {/* Hero Viewfinder Stage */}
        <View style={styles.stageWrap}>
          <View
            style={styles.viewport}
            onLayout={(event) => {
              const nextHeight = Math.round(event.nativeEvent.layout.height);
              if (nextHeight > 0 && Math.abs(nextHeight - viewportHeight) > 4) {
                setViewportHeight(nextHeight);
              }
            }}
          >
            {/* Top HUD Status Pill */}
            <View style={styles.hudTopRow}>
              <View style={styles.hudPill}>
                <View
                  style={[
                    styles.statusDot,
                    {
                      backgroundColor: isCapturing
                        ? colors.brand.scale[300]
                        : flashOn
                          ? colors.accent.amber
                          : colors.accent.emerald,
                    },
                  ]}
                />
                <AppText style={styles.hudPillText} numberOfLines={1}>
                  {isCapturing
                    ? tr('Extracting document...', 'جارٍ استخراج البيانات...')
                    : flashOn
                      ? tr('Studio Flash On', 'الفلاش مفعّل')
                      : tr('Auto-focus ready', 'التركيز التلقائي جاهز')}
                </AppText>
              </View>

              <View style={styles.hudModePill}>
                <Icon name={activeGuide.icon} size={13} color={colors.brand.lavender} />
                <AppText style={styles.hudModeText} numberOfLines={1}>
                  {tr(activeGuide.badgeEn, activeGuide.badgeAr)}
                </AppText>
              </View>
            </View>

            {/* Luminous Paw Purple L-Shaped Precision Corner Brackets */}
            <View pointerEvents="none" style={[styles.corner, styles.cornerTL]} />
            <View pointerEvents="none" style={[styles.corner, styles.cornerTR]} />
            <View pointerEvents="none" style={[styles.corner, styles.cornerBL]} />
            <View pointerEvents="none" style={[styles.corner, styles.cornerBR]} />

            {/* Adaptive Ghost Document Guide */}
            <View style={styles.guideCenterWrap}>
              <View
                style={[
                  styles.ghostFrame,
                  {
                    width: activeGuide.guideWidthPct,
                    height: activeGuide.guideHeightPct,
                  },
                ]}
              >
                <View style={styles.ghostBadgeIcon}>
                  <Icon name={activeGuide.icon} size={22} color={colors.brand.lavender} />
                </View>

                <View style={styles.ghostLinesGroup}>
                  {Array.from({ length: activeGuide.ghostLines }).map((_, i) => (
                    <View
                      key={i}
                      style={[
                        styles.ghostBar,
                        { width: i === 0 ? '68%' : i === activeGuide.ghostLines - 1 ? '44%' : '86%' },
                      ]}
                    />
                  ))}
                </View>

                <AppText style={styles.guideHeadline} numberOfLines={2}>
                  {store.t('alignInsideFrame').replace('{mode}', modeDisplay)}
                </AppText>
              </View>
            </View>

            {/* Micro-tip Footer Inside Viewport */}
            <View style={styles.hudBottomHint}>
              <AppText style={styles.hudHintText} numberOfLines={2}>
                {tr(activeGuide.tipEn, activeGuide.tipAr)}
              </AppText>
            </View>

            {/* 60fps Animated Laser Scan Beam (paused automatically on Reduce Motion) */}
            {!reduceMotion && !isCapturing ? (
              <Animated.View
                pointerEvents="none"
                style={[
                  styles.laserTrack,
                  { transform: [{ translateY: laserTranslateY }] },
                ]}
              >
                <View style={styles.laserGlow} />
                <View style={styles.laserCore} />
              </Animated.View>
            ) : null}

            {/* Interactive 220ms Capture Pulse Overlay */}
            <Animated.View
              pointerEvents="none"
              style={[styles.capturePulseOverlay, { opacity: flashOpacity }]}
            />

            {/* Floating Offline Queue Toast Pill */}
            {queuedCount > 0 ? (
              <View style={styles.queueToast}>
                <View style={styles.queueToastDot} />
                <View style={{ flex: 1 }}>
                  <AppText style={styles.queueToastTitle} numberOfLines={1}>
                    {store.t('queuedOfflineTitle').replace('{count}', String(queuedCount))}
                  </AppText>
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={store.t('reviewBtn')}
                  onPress={() => {
                    triggerHaptic('light');
                    navigateToReview('offline');
                  }}
                  style={styles.queueReviewPill}
                >
                  <AppText style={styles.queueReviewText}>{store.t('reviewBtn')}</AppText>
                </Pressable>
              </View>
            ) : null}
          </View>
        </View>

        {/* Bottom Studio Camera Deck */}
        <View style={styles.deck}>
          {/* Single Horizontal Scrollable Segmented Mode Pill Strip */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.modeStripContent}
          >
            {SCAN_MODES.map((item) => {
              const active = item === mode;
              const spec = MODE_GUIDE[item];
              return (
                <Pressable
                  key={item}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  accessibilityLabel={translateRecordType(store.lang, item)}
                  onPress={() => {
                    triggerHaptic('light');
                    setMode(item);
                  }}
                  style={[styles.modePill, active && styles.modePillActive]}
                >
                  <Icon
                    name={spec.icon}
                    size={15}
                    color={active ? colors.text.inverse : colors.brand.lavender}
                  />
                  <AppText
                    numberOfLines={1}
                    style={{
                      ...typography.chip,
                      fontWeight: active ? '700' : '500',
                      color: active ? colors.text.inverse : 'rgba(255,255,255,0.82)',
                    }}
                  >
                    {translateRecordType(store.lang, item)}
                  </AppText>
                </Pressable>
              );
            })}
          </ScrollView>

          {/* Compact Offline Queue Pill Toggle */}
          <View style={styles.offlineToggleWrap}>
            <Pressable
              accessibilityRole="switch"
              accessibilityState={{ checked: offlineQueue }}
              accessibilityLabel={tr('Offline Queue', 'الحفظ بدون إنترنت')}
              hitSlop={8}
              onPress={() => {
                triggerHaptic('light');
                setOfflineQueue((prev) => !prev);
              }}
              style={[styles.offlinePill, offlineQueue && styles.offlinePillActive]}
            >
              <Icon
                name="Clock"
                size={14}
                color={offlineQueue ? colors.accent.amber : colors.brand.lavender}
              />
              <AppText style={styles.offlinePillLabel}>
                {tr('Offline Queue', 'الحفظ بدون إنترنت')}
              </AppText>
              <View style={[styles.offlineStateTag, offlineQueue && styles.offlineStateTagOn]}>
                <AppText
                  style={{
                    fontSize: 10,
                    lineHeight: 13,
                    fontWeight: '700',
                    color: offlineQueue ? '#0B0816' : 'rgba(255,255,255,0.72)',
                  }}
                >
                  {offlineQueue ? tr('ON', 'مفعّل') : tr('OFF', 'إيقاف')}
                </AppText>
              </View>
            </Pressable>
          </View>

          {/* Balanced 3-Control Pro Camera Deck */}
          <View style={styles.shutterDeck}>
            <AnimatedPressable
              accessibilityRole="button"
              accessibilityLabel={store.t('galleryBtn')}
              onPress={() => handleCapture('gallery')}
              scaleTo={0.94}
              style={styles.sideGlassBtn}
            >
              <GalleryIcon size={20} strokeWidth={1.75} color={colors.text.inverse} />
              <AppText style={styles.sideGlassLabel} numberOfLines={1}>
                {store.t('galleryBtn')}
              </AppText>
            </AnimatedPressable>

            <AnimatedPressable
              accessibilityRole="button"
              accessibilityLabel={
                offlineQueue ? store.t('queueOpenReviewBtn') : store.t('captureExtractBtn')
              }
              accessibilityState={{ busy: isCapturing }}
              onPress={() => handleCapture('camera')}
              scaleTo={0.91}
              style={[styles.shutterRing, isCapturing && styles.shutterRingCapturing]}
            >
              <View style={styles.shutterCore}>
                <Icon
                  name={offlineQueue ? 'Plus' : 'Camera'}
                  size={24}
                  color={colors.text.inverse}
                />
              </View>
            </AnimatedPressable>

            <AnimatedPressable
              accessibilityRole="button"
              accessibilityLabel={store.t('uploadPdfBtn')}
              onPress={() => handleCapture('pdf')}
              scaleTo={0.94}
              style={styles.sideGlassBtn}
            >
              <Icon name="Paperclip" size={20} color={colors.text.inverse} />
              <AppText style={styles.sideGlassLabel} numberOfLines={1}>
                {tr('PDF', 'PDF')}
              </AppText>
            </AnimatedPressable>
          </View>
        </View>
      </SafeAreaView>
    </View>
  );
}

const DARKROOM_BG = '#0B0816';
const GLASS_FILL = 'rgba(255, 255, 255, 0.08)';
const GLASS_BORDER = 'rgba(255, 255, 255, 0.14)';

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: DARKROOM_BG,
  },
  frame: {
    flex: 1,
    width: '100%',
    maxWidth: Platform.OS === 'web' ? layout.mobileFrameMaxWidth : undefined,
    alignSelf: Platform.OS === 'web' ? 'center' : undefined,
    backgroundColor: DARKROOM_BG,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xs,
    paddingBottom: spacing.md,
    gap: spacing.sm,
  },
  topBar: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  glassCircleBtn: {
    width: layout.minTouchTarget,
    height: layout.minTouchTarget,
    borderRadius: radii.full,
    backgroundColor: GLASS_FILL,
    borderWidth: 1,
    borderColor: GLASS_BORDER,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flashActiveBtn: {
    backgroundColor: 'rgba(255, 159, 28, 0.16)',
    borderColor: 'rgba(255, 159, 28, 0.55)',
  },
  petScroll: {
    flex: 1,
  },
  petScrollContent: {
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: 2,
  },
  petPill: {
    minHeight: 40,
    paddingHorizontal: spacing.md,
    borderRadius: radii.full,
    backgroundColor: GLASS_FILL,
    borderWidth: 1,
    borderColor: GLASS_BORDER,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  petPillActive: {
    backgroundColor: colors.brand.primary,
    borderColor: colors.brand.scale[300],
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 2,
  },
  stepItemWrap: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  stepPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: radii.full,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.09)',
  },
  stepPillActive: {
    backgroundColor: colors.brand.primary,
    borderColor: colors.brand.scale[300],
  },
  stepDot: {
    width: 16,
    height: 16,
    borderRadius: radii.full,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepDotActive: {
    backgroundColor: colors.text.inverse,
  },
  stepConnector: {
    width: 14,
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    marginHorizontal: 4,
  },
  stageWrap: {
    flex: 1,
    paddingVertical: spacing.xs,
  },
  viewport: {
    flex: 1,
    minHeight: 260,
    borderRadius: 24,
    backgroundColor: '#130E24',
    borderWidth: 1,
    borderColor: 'rgba(197, 178, 255, 0.18)',
    overflow: 'hidden',
    position: 'relative',
    justifyContent: 'space-between',
    padding: spacing.md,
  },
  hudTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xs,
    zIndex: 3,
  },
  hudPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radii.full,
    backgroundColor: 'rgba(11, 8, 22, 0.72)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    flexShrink: 1,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: radii.full,
  },
  hudPillText: {
    ...typography.chip,
    color: 'rgba(255, 255, 255, 0.9)',
    fontWeight: '600',
  },
  hudModePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radii.full,
    backgroundColor: 'rgba(77, 38, 224, 0.28)',
    borderWidth: 1,
    borderColor: 'rgba(197, 178, 255, 0.34)',
  },
  hudModeText: {
    ...typography.chip,
    color: colors.brand.lavender,
    fontWeight: '600',
  },
  corner: {
    position: 'absolute',
    width: 28,
    height: 28,
    borderColor: colors.brand.scale[400],
    zIndex: 2,
  },
  cornerTL: {
    top: 54,
    left: 14,
    borderTopWidth: 3,
    borderLeftWidth: 3,
    borderTopLeftRadius: 12,
  },
  cornerTR: {
    top: 54,
    right: 14,
    borderTopWidth: 3,
    borderRightWidth: 3,
    borderTopRightRadius: 12,
  },
  cornerBL: {
    bottom: 46,
    left: 14,
    borderBottomWidth: 3,
    borderLeftWidth: 3,
    borderBottomLeftRadius: 12,
  },
  cornerBR: {
    bottom: 46,
    right: 14,
    borderBottomWidth: 3,
    borderRightWidth: 3,
    borderBottomRightRadius: 12,
  },
  guideCenterWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.sm,
  },
  ghostFrame: {
    borderRadius: 18,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: 'rgba(197, 178, 255, 0.42)',
    backgroundColor: 'rgba(77, 38, 224, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    gap: spacing.sm,
  },
  ghostBadgeIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: 'rgba(126, 89, 255, 0.22)',
    borderWidth: 1,
    borderColor: 'rgba(197, 178, 255, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ghostLinesGroup: {
    width: '78%',
    alignItems: 'center',
    gap: 6,
  },
  ghostBar: {
    height: 5,
    borderRadius: radii.full,
    backgroundColor: 'rgba(197, 178, 255, 0.2)',
  },
  guideHeadline: {
    ...typography.supportMedium,
    color: colors.text.inverse,
    textAlign: 'center',
  },
  hudBottomHint: {
    alignItems: 'center',
    paddingHorizontal: spacing.sm,
    zIndex: 3,
  },
  hudHintText: {
    ...typography.chip,
    color: 'rgba(197, 178, 255, 0.88)',
    textAlign: 'center',
  },
  laserTrack: {
    position: 'absolute',
    left: 20,
    right: 20,
    top: 0,
    height: 22,
    justifyContent: 'center',
    zIndex: 4,
  },
  laserGlow: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 18,
    borderRadius: radii.full,
    backgroundColor: 'rgba(126, 89, 255, 0.22)',
  },
  laserCore: {
    height: 2,
    borderRadius: radii.full,
    backgroundColor: colors.brand.lavender,
  },
  capturePulseOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#E2D7FF',
    zIndex: 5,
  },
  queueToast: {
    position: 'absolute',
    left: spacing.md,
    right: spacing.md,
    bottom: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingStart: spacing.md,
    paddingEnd: spacing.xs,
    paddingVertical: spacing.xs,
    borderRadius: radii.full,
    backgroundColor: 'rgba(19, 14, 36, 0.94)',
    borderWidth: 1,
    borderColor: 'rgba(197, 178, 255, 0.42)',
    zIndex: 6,
  },
  queueToastDot: {
    width: 8,
    height: 8,
    borderRadius: radii.full,
    backgroundColor: colors.accent.amber,
  },
  queueToastTitle: {
    ...typography.chip,
    color: colors.text.inverse,
    fontWeight: '600',
  },
  queueReviewPill: {
    minHeight: 34,
    paddingHorizontal: spacing.md,
    borderRadius: radii.full,
    backgroundColor: colors.brand.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  queueReviewText: {
    ...typography.chip,
    color: colors.text.inverse,
    fontWeight: '700',
  },
  deck: {
    gap: spacing.sm,
    paddingTop: spacing.xs,
  },
  modeStripContent: {
    gap: spacing.xs,
    paddingVertical: 2,
  },
  modePill: {
    minHeight: 40,
    paddingHorizontal: spacing.md,
    borderRadius: radii.full,
    backgroundColor: GLASS_FILL,
    borderWidth: 1,
    borderColor: GLASS_BORDER,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  modePillActive: {
    backgroundColor: colors.brand.primary,
    borderColor: colors.brand.scale[300],
  },
  offlineToggleWrap: {
    alignItems: 'center',
  },
  offlinePill: {
    minHeight: 36,
    paddingStart: 12,
    paddingEnd: 8,
    paddingVertical: 5,
    borderRadius: radii.full,
    backgroundColor: GLASS_FILL,
    borderWidth: 1,
    borderColor: GLASS_BORDER,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  offlinePillActive: {
    backgroundColor: 'rgba(255, 159, 28, 0.14)',
    borderColor: 'rgba(255, 159, 28, 0.45)',
  },
  offlinePillLabel: {
    ...typography.chip,
    color: 'rgba(255, 255, 255, 0.9)',
    fontWeight: '600',
  },
  offlineStateTag: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: radii.full,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
  },
  offlineStateTagOn: {
    backgroundColor: colors.accent.amber,
  },
  shutterDeck: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.sm,
    paddingTop: 2,
  },
  sideGlassBtn: {
    minWidth: 74,
    minHeight: 54,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radii.full,
    backgroundColor: GLASS_FILL,
    borderWidth: 1,
    borderColor: GLASS_BORDER,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  sideGlassLabel: {
    ...typography.chip,
    color: 'rgba(255, 255, 255, 0.92)',
    fontWeight: '600',
  },
  shutterRing: {
    width: 76,
    height: 76,
    borderRadius: radii.full,
    borderWidth: 3,
    borderColor: colors.text.inverse,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(77, 38, 224, 0.18)',
  },
  shutterRingCapturing: {
    borderColor: colors.brand.lavender,
  },
  shutterCore: {
    width: 60,
    height: 60,
    borderRadius: radii.full,
    backgroundColor: colors.brand.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

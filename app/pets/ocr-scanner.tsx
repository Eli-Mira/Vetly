import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as DocumentPicker from 'expo-document-picker';
import * as Haptics from 'expo-haptics';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { Image as GalleryIcon, Zap } from 'lucide-react-native';
import {
  AnimatedPressable,
  AppText,
  Icon,
  PetAnimalIcon,
  useReduceMotion,
  type IconName,
} from '@/components';
import { localizeDataText } from '@/i18n/data-localizer';
import { translateRecordType } from '@/i18n/translations';
import {
  clearPendingOcrScan,
  enqueueOfflineOcrPhoto,
  getOfflineOcrQueue,
  runOnDeviceOcr,
  setPendingOcrScan,
  shiftOfflineOcrPhoto,
} from '@/services/real-ocr';
import { useVetlyStore } from '@/store/vetly-store';
import { colors, layout, radii, spacing, typography } from '@/theme/tokens';

const USE_NATIVE_DRIVER = Platform.OS !== 'web';
const IS_WEB = Platform.OS === 'web';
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

const IMAGE_EXT_RE = /\.(?:jpe?g|png|webp|heic|heif|bmp)$/i;

function triggerHaptic(kind: 'light' | 'medium' = 'light') {
  if (IS_WEB) return;
  const style =
    kind === 'medium'
      ? Haptics.ImpactFeedbackStyle.Medium
      : Haptics.ImpactFeedbackStyle.Light;
  Haptics.impactAsync(style).catch(() => {});
}

export default function OcrScannerScreen() {
  const { petId: initialPetId } = useLocalSearchParams<{ petId?: string }>();
  const store = useVetlyStore();
  const isFocused = useIsFocused();
  const reduceMotion = useReduceMotion();
  const tr = (en: string, ar: string) => (store.lang === 'ar' ? ar : en);

  const [permission, requestPermission] = useCameraPermissions({
    get: !IS_WEB,
  });

  const [selectedPetId, setSelectedPetId] = useState<string>(
    initialPetId && store.pets.some((p) => p.id === initialPetId)
      ? initialPetId
      : (store.pets[0]?.id ?? 'pet-1'),
  );
  const [mode, setMode] = useState<ScanMode>('Vaccine Sticker');
  const [flashOn, setFlashOn] = useState(false);
  const [offlineQueue, setOfflineQueue] = useState(false);
  const [queuedCount, setQueuedCount] = useState(() => getOfflineOcrQueue().length);
  const [isCapturing, setIsCapturing] = useState(false);
  const [isReadingText, setIsReadingText] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [feedbackNotice, setFeedbackNotice] = useState('');
  const [viewportHeight, setViewportHeight] = useState(280);

  const cameraRef = useRef<CameraView | null>(null);
  const scanProgress = useRef(new Animated.Value(0)).current;
  const flashOpacity = useRef(new Animated.Value(0)).current;
  const captureTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const activeGuide = MODE_GUIDE[mode];
  const modeDisplay = translateRecordType(store.lang, mode);
  const liveCameraActive = !IS_WEB && isFocused && Boolean(permission?.granted);
  const isBusy = isCapturing || isReadingText;

  useEffect(() => {
    if (!liveCameraActive) {
      setCameraReady(false);
    }
  }, [liveCameraActive]);

  useEffect(() => {
    if (isFocused) {
      setQueuedCount(getOfflineOcrQueue().length);
    }
  }, [isFocused]);

  useEffect(() => {
    if (reduceMotion || isBusy || (!IS_WEB && !permission?.granted)) {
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
  }, [isBusy, permission?.granted, reduceMotion, scanProgress]);

  useEffect(() => {
    return () => {
      if (captureTimerRef.current) {
        clearTimeout(captureTimerRef.current);
      }
    };
  }, []);

  const pulseCaptureFlash = () => {
    if (reduceMotion) return;
    flashOpacity.setValue(0);
    Animated.sequence([
      Animated.timing(flashOpacity, {
        toValue: 0.45,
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
  };

  const navigateToReview = (
    source: 'camera' | 'gallery' | 'pdf' | 'offline',
    targetPetId = selectedPetId,
    targetMode: ScanMode = mode,
    scanId?: number,
  ) => {
    const base = `/pets/ocr-review?petId=${encodeURIComponent(targetPetId)}&mode=${encodeURIComponent(targetMode)}`;
    const withSource = source === 'offline' ? `${base}&offline=1` : `${base}&source=${source}`;
    const url = scanId ? `${withSource}&scanId=${encodeURIComponent(String(scanId))}` : withSource;
    router.push(url);
  };

  const processImageAndOpenReview = async (
    imageUri: string,
    source: 'camera' | 'gallery' | 'pdf' | 'offline',
    targetPetId = selectedPetId,
    targetMode: ScanMode = mode,
    documentName?: string,
  ) => {
    setIsReadingText(true);
    setFeedbackNotice('');
    try {
      const result = await runOnDeviceOcr(imageUri, targetMode, store.lang, {
        source,
        documentName,
      });
      setPendingOcrScan(result);
      navigateToReview(source, targetPetId, targetMode, result.scannedAt);
    } finally {
      setIsReadingText(false);
    }
  };

  const handleRequestCameraPermission = async () => {
    triggerHaptic('light');
    setFeedbackNotice('');
    if (permission && !permission.granted && !permission.canAskAgain) {
      void Linking.openSettings().catch(() => {
        setFeedbackNotice(
          tr(
            'Open your device Settings to enable Camera for VETLY, or use Gallery/PDF below.',
            'افتح إعدادات الجهاز لتفعيل الكاميرا لتطبيق VETLY، أو استخدم المعرض أو PDF بالأسفل.',
          ),
        );
      });
      return;
    }
    try {
      const next = await requestPermission();
      if (!next.granted) {
        setFeedbackNotice(
          tr(
            'Camera permission is off. Enable it in device settings or import a photo from Gallery or PDF.',
            'إذن الكاميرا غير مفعّل. يمكنك تفعيله من إعدادات الجهاز أو استيراد صورة من المعرض أو ملف PDF.',
          ),
        );
      }
    } catch {
      setFeedbackNotice(
        tr(
          'Could not request camera access right now. Use Gallery or PDF import below instead.',
          'تعذر طلب إذن الكاميرا الآن. يمكنك استخدام المعرض أو استيراد PDF بالأسفل.',
        ),
      );
    }
  };

  const handleCameraShutter = async () => {
    if (isBusy) return;
    setFeedbackNotice('');

    if (IS_WEB) {
      triggerHaptic('medium');
      setIsCapturing(true);
      pulseCaptureFlash();
      captureTimerRef.current = setTimeout(() => {
        setIsCapturing(false);
        if (offlineQueue) {
          setQueuedCount((count) => count + 1);
        } else {
          clearPendingOcrScan();
          navigateToReview('camera');
        }
      }, 220);
      return;
    }

    if (!permission?.granted) {
      await handleRequestCameraPermission();
      return;
    }

    if (!cameraRef.current || !cameraReady) {
      setFeedbackNotice(
        tr(
          'Camera is still focusing. Wait a moment and tap the shutter again.',
          'الكاميرا لا تزال تستعد للتركيز. انتظر لحظة ثم اضغط زر الالتقاط مرة أخرى.',
        ),
      );
      return;
    }

    triggerHaptic('medium');
    setIsCapturing(true);
    pulseCaptureFlash();

    try {
      const photo = await cameraRef.current.takePictureAsync({ quality: 0.8 });
      if (!photo?.uri) {
        setFeedbackNotice(
          tr(
            'Photo capture returned empty. Hold steady and try tapping the shutter again.',
            'لم يتم حفظ اللقطة بنجاح. ثبّت الهاتف وحاول الالتقاط مرة أخرى.',
          ),
        );
        return;
      }

      if (offlineQueue) {
        const nextCount = enqueueOfflineOcrPhoto({
          uri: photo.uri,
          mode,
          petId: selectedPetId,
          capturedAt: Date.now(),
        });
        setQueuedCount(nextCount);
        return;
      }

      await processImageAndOpenReview(photo.uri, 'camera');
    } catch {
      setFeedbackNotice(
        tr(
          'Could not capture a photo right now. Retry the shutter or pick an image from Gallery.',
          'تعذر التقاط الصورة الآن. أعد المحاولة أو اختر صورة من المعرض.',
        ),
      );
    } finally {
      setIsCapturing(false);
    }
  };

  const handleGalleryPick = async () => {
    if (isBusy) return;
    triggerHaptic('light');
    setFeedbackNotice('');

    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 0.85,
      });

      if (result.canceled || !result.assets?.[0]?.uri) {
        return;
      }

      await processImageAndOpenReview(result.assets[0].uri, 'gallery');
    } catch {
      setFeedbackNotice(
        tr(
          'Could not open your photo gallery. Check media permissions and try again.',
          'تعذر فتح معرض الصور. تحقق من أذونات الصور وحاول مرة أخرى.',
        ),
      );
    }
  };

  const handleDocumentPick = async () => {
    if (isBusy) return;
    triggerHaptic('light');
    setFeedbackNotice('');

    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['image/*', 'application/pdf'],
        copyToCacheDirectory: true,
      });

      if (result.canceled || !result.assets?.[0]?.uri) {
        return;
      }

      const asset = result.assets[0];
      const isImage =
        Boolean(asset.mimeType?.toLowerCase().startsWith('image/')) ||
        IMAGE_EXT_RE.test(asset.name ?? '');

      if (isImage) {
        await processImageAndOpenReview(
          asset.uri,
          'pdf',
          selectedPetId,
          mode,
          asset.name,
        );
        return;
      }

      setPendingOcrScan({
        status: 'pdf_attached',
        source: 'pdf',
        hintMode: mode,
        documentUri: asset.uri,
        documentName: asset.name || 'document.pdf',
        rawText: '',
        rawLines: [],
        scannedAt: Date.now(),
      });
      navigateToReview('pdf');
    } catch {
      setFeedbackNotice(
        tr(
          'Could not open the document picker. Try again or use Gallery for photos.',
          'تعذر فتح متصفح الملفات. حاول مرة أخرى أو استخدم المعرض للصور.',
        ),
      );
    }
  };

  const handleReviewQueued = async () => {
    if (isBusy) return;
    triggerHaptic('light');
    setFeedbackNotice('');

    const queued = shiftOfflineOcrPhoto();
    if (queued) {
      setQueuedCount(getOfflineOcrQueue().length);
      const queuedMode = SCAN_MODES.includes(queued.mode as ScanMode)
        ? (queued.mode as ScanMode)
        : mode;
      await processImageAndOpenReview(
        queued.uri,
        'offline',
        queued.petId,
        queuedMode,
      );
      return;
    }

    setQueuedCount(0);
    clearPendingOcrScan();
    navigateToReview('offline');
  };

  const laserTravel = Math.max(viewportHeight - 56, 140);
  const laserTranslateY = scanProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [56, laserTravel],
  });

  const steps = [
    { num: '1', label: tr('Capture', 'التقاط'), active: true },
    { num: '2', label: tr('Review', 'مراجعة'), active: false },
    { num: '3', label: tr('Save', 'حفظ'), active: false },
  ];

  const statusPillLabel = isReadingText
    ? tr('Reading text...', 'جاري قراءة النص...')
    : isCapturing
      ? tr('Capturing photo...', 'جارٍ التقاط الصورة...')
      : liveCameraActive
        ? flashOn
          ? tr('Torch On · Live Camera', 'الفلاش مفعّل · كاميرا مباشرة')
          : tr('Live Camera Ready', 'الكاميرا جاهزة')
        : IS_WEB
          ? flashOn
            ? tr('Studio Flash On', 'الفلاش مفعّل')
            : tr('Auto-focus ready', 'التركيز التلقائي جاهز')
          : tr('Camera access needed', 'يلزم إذن الكاميرا');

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
            <Icon name="ChevronLeft" size={20} color={colors.text.primary} flipInRTL />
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
                    color={active ? colors.text.inverse : colors.brand.primary}
                  />
                  <AppText
                    numberOfLines={1}
                    style={{
                      ...typography.supportMedium,
                      color: active ? colors.text.inverse : colors.text.body,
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
              color={flashOn ? colors.status.warningText : colors.text.primary}
              fill={flashOn ? colors.accent.amber : 'none'}
            />
          </AnimatedPressable>
        </View>

        {/* Compact 3-Step Workflow Progress Header */}
        <View
          style={styles.stepperRow}
          accessible
          accessibilityRole="summary"
          accessibilityLabel={tr('Step 1 of 3: Capture', 'الخطوة 1 من 3: التقاط')}
        >
          {steps.map((step, idx) => (
            <View key={step.num} style={styles.stepItemWrap}>
              <View style={[styles.stepPill, step.active && styles.stepPillActive]}>
                <View style={[styles.stepDot, step.active && styles.stepDotActive]}>
                  <AppText
                    style={{
                      fontSize: 10,
                      lineHeight: 12,
                      fontWeight: '700',
                      color: step.active ? colors.brand.primary : colors.text.body,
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
                    color: step.active ? colors.text.inverse : colors.text.secondary,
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
            {/* Real Native Live Camera Feed behind brackets & HUD */}
            {liveCameraActive ? (
              <CameraView
                ref={cameraRef}
                style={StyleSheet.absoluteFill}
                facing="back"
                enableTorch={liveCameraActive && flashOn}
                onCameraReady={() => setCameraReady(true)}
              />
            ) : null}

            {/* Top HUD Status Pill (high-contrast pill backing readable over live camera) */}
            <View style={styles.hudTopRow}>
              <View style={styles.hudPill}>
                <View
                  style={[
                    styles.statusDot,
                    {
                      backgroundColor: isBusy
                        ? colors.brand.scale[400]
                        : flashOn
                          ? colors.accent.amber
                          : liveCameraActive || IS_WEB
                            ? colors.accent.emerald
                            : colors.status.warning,
                    },
                  ]}
                />
                <AppText style={styles.hudPillText} numberOfLines={1}>
                  {statusPillLabel}
                </AppText>
              </View>

              <View style={styles.hudModePill}>
                <Icon name={activeGuide.icon} size={13} color={colors.brand.primary} />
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

            {/* Center Stage: Native Permission Card OR Live Framing Reticle OR Web Guide */}
            <View style={styles.guideCenterWrap}>
              {!IS_WEB && !permission?.granted ? (
                <View style={styles.permissionCard}>
                  <View style={styles.ghostBadgeIcon}>
                    <Icon name="Camera" size={22} color={colors.brand.primary} />
                  </View>
                  <AppText style={styles.permissionTitle}>
                    {tr('Scan Real Vet Documents', 'امسح المستندات البيطرية مباشرة')}
                  </AppText>
                  <AppText style={styles.permissionBody}>
                    {tr(
                      'Allow camera access to read vaccine stickers, prescriptions, lab panels, and clinic receipts on-device.',
                      'اسمح باستخدام الكاميرا لقراءة ملصقات التطعيم والروشتات والتحاليل والإيصالات مباشرة على جهازك.',
                    )}
                  </AppText>
                  <AnimatedPressable
                    accessibilityRole="button"
                    accessibilityLabel={tr('Allow Camera Access', 'السماح باستخدام الكاميرا')}
                    onPress={handleRequestCameraPermission}
                    style={styles.permissionBtn}
                  >
                    <Icon name="Camera" size={16} color={colors.text.inverse} />
                    <AppText style={styles.permissionBtnText}>
                      {tr('Allow Camera Access', 'السماح باستخدام الكاميرا')}
                    </AppText>
                  </AnimatedPressable>
                  <AppText style={styles.permissionSubHint}>
                    {tr(
                      'Gallery & PDF import work immediately below.',
                      'يمكنك أيضاً استخدام المعرض أو ملف PDF مباشرة بالأسفل.',
                    )}
                  </AppText>
                </View>
              ) : liveCameraActive ? (
                <View
                  pointerEvents="none"
                  style={[
                    styles.liveReticleFrame,
                    {
                      width: activeGuide.guideWidthPct,
                      height: activeGuide.guideHeightPct,
                    },
                  ]}
                >
                  {isReadingText ? (
                    <View style={styles.readingBadge}>
                      <ActivityIndicator size="small" color={colors.brand.primary} />
                      <AppText style={styles.readingBadgeText}>
                        {tr('Reading text...', 'جاري قراءة النص...')}
                      </AppText>
                    </View>
                  ) : null}
                </View>
              ) : (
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
                    <Icon name={activeGuide.icon} size={22} color={colors.brand.primary} />
                  </View>

                  <View style={styles.ghostLinesGroup}>
                    {Array.from({ length: activeGuide.ghostLines }).map((_, i) => (
                      <View
                        key={i}
                        style={[
                          styles.ghostBar,
                          {
                            width:
                              i === 0
                                ? '68%'
                                : i === activeGuide.ghostLines - 1
                                  ? '44%'
                                  : '86%',
                          },
                        ]}
                      />
                    ))}
                  </View>

                  <AppText style={styles.guideHeadline} numberOfLines={2}>
                    {store.t('alignInsideFrame').replace('{mode}', modeDisplay)}
                  </AppText>
                </View>
              )}
            </View>

            {/* Micro-tip Footer Inside Viewport (high-contrast pill when live camera active) */}
            <View style={styles.hudBottomHint}>
              <View style={[styles.hudHintChip, liveCameraActive && styles.hudHintChipLive]}>
                <AppText style={styles.hudHintText} numberOfLines={2}>
                  {tr(activeGuide.tipEn, activeGuide.tipAr)}
                </AppText>
              </View>
            </View>

            {/* 60fps Animated Laser Scan Beam (paused automatically on Reduce Motion or permission gate) */}
            {!reduceMotion && !isBusy && (IS_WEB || permission?.granted) ? (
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

            {/* Interactive Capture Pulse Overlay */}
            <Animated.View
              pointerEvents="none"
              style={[styles.capturePulseOverlay, { opacity: flashOpacity }]}
            />
          </View>
        </View>

        {/* Bottom Studio Camera Deck */}
        <View style={styles.deck}>
          {/* Actionable Feedback Banner (permission / capture errors) */}
          {feedbackNotice ? (
            <View style={styles.feedbackBanner}>
              <Icon name="AlertTriangle" size={15} color={colors.status.warningText} />
              <AppText style={styles.feedbackBannerText}>{feedbackNotice}</AppText>
            </View>
          ) : null}

          {/* Offline Queue Toast Pill (above mode strip so viewfinder corners & tips stay unobstructed) */}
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
                onPress={handleReviewQueued}
                style={styles.queueReviewPill}
              >
                <AppText style={styles.queueReviewText}>{store.t('reviewBtn')}</AppText>
              </Pressable>
            </View>
          ) : null}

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
                    color={active ? colors.text.inverse : colors.brand.primary}
                  />
                  <AppText
                    numberOfLines={1}
                    style={{
                      ...typography.chip,
                      fontWeight: active ? '700' : '500',
                      color: active ? colors.text.inverse : colors.text.body,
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
                color={offlineQueue ? colors.status.warningText : colors.brand.primary}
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
                    color: offlineQueue ? colors.text.primary : colors.text.body,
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
              onPress={handleGalleryPick}
              scaleTo={0.94}
              style={styles.sideGlassBtn}
            >
              <GalleryIcon size={20} strokeWidth={1.75} color={colors.text.primary} />
              <AppText style={styles.sideGlassLabel} numberOfLines={1}>
                {store.t('galleryBtn')}
              </AppText>
            </AnimatedPressable>

            <AnimatedPressable
              accessibilityRole="button"
              accessibilityLabel={
                offlineQueue ? store.t('queueOpenReviewBtn') : store.t('captureExtractBtn')
              }
              accessibilityState={{ busy: isBusy }}
              onPress={handleCameraShutter}
              scaleTo={0.91}
              style={[styles.shutterRing, isBusy && styles.shutterRingCapturing]}
            >
              <View style={styles.shutterCore}>
                {isBusy ? (
                  <ActivityIndicator size="small" color={colors.text.inverse} />
                ) : (
                  <Icon
                    name={offlineQueue ? 'Plus' : 'Camera'}
                    size={24}
                    color={colors.text.inverse}
                  />
                )}
              </View>
            </AnimatedPressable>

            <AnimatedPressable
              accessibilityRole="button"
              accessibilityLabel={store.t('uploadPdfBtn')}
              onPress={handleDocumentPick}
              scaleTo={0.94}
              style={styles.sideGlassBtn}
            >
              <Icon name="Paperclip" size={20} color={colors.text.primary} />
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

const PAGE_BG = colors.surface.bg;
const PILL_FILL = colors.surface.card;
const PILL_BORDER = colors.border.subtle;

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: PAGE_BG,
  },
  frame: {
    flex: 1,
    width: '100%',
    maxWidth: IS_WEB ? layout.mobileFrameMaxWidth : undefined,
    alignSelf: IS_WEB ? 'center' : undefined,
    backgroundColor: PAGE_BG,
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
    backgroundColor: PILL_FILL,
    borderWidth: 1,
    borderColor: PILL_BORDER,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flashActiveBtn: {
    backgroundColor: colors.accent.amberBg,
    borderColor: colors.status.warningBorder,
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
    minHeight: 44,
    paddingHorizontal: spacing.md,
    borderRadius: radii.full,
    backgroundColor: PILL_FILL,
    borderWidth: 1,
    borderColor: PILL_BORDER,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  petPillActive: {
    backgroundColor: colors.brand.primary,
    borderColor: colors.brand.primary,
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
    backgroundColor: colors.surface.card,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  stepPillActive: {
    backgroundColor: colors.brand.primary,
    borderColor: colors.brand.primary,
  },
  stepDot: {
    width: 16,
    height: 16,
    borderRadius: radii.full,
    backgroundColor: colors.surface.soft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepDotActive: {
    backgroundColor: colors.text.inverse,
  },
  stepConnector: {
    width: 14,
    height: 1,
    backgroundColor: colors.border.strong,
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
    backgroundColor: colors.brand.lavenderSoft,
    borderWidth: 1,
    borderColor: colors.brand.lavender,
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
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    borderWidth: 1,
    borderColor: colors.border.subtle,
    flexShrink: 1,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: radii.full,
  },
  hudPillText: {
    ...typography.chip,
    color: colors.text.primary,
    fontWeight: '600',
  },
  hudModePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radii.full,
    backgroundColor: 'rgba(241, 237, 255, 0.95)',
    borderWidth: 1,
    borderColor: colors.brand.lavender,
  },
  hudModeText: {
    ...typography.chip,
    color: colors.brand.primary,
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
    zIndex: 3,
  },
  liveReticleFrame: {
    borderRadius: 18,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.brand.scale[400],
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.md,
  },
  readingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.full,
    backgroundColor: 'rgba(255, 255, 255, 0.96)',
    borderWidth: 1,
    borderColor: colors.brand.lavender,
  },
  readingBadgeText: {
    ...typography.supportMedium,
    color: colors.text.primary,
    fontWeight: '600',
  },
  permissionCard: {
    width: '90%',
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.96)',
    borderWidth: 1,
    borderColor: colors.brand.lavender,
    padding: spacing.lg,
    alignItems: 'center',
    gap: spacing.sm,
  },
  permissionTitle: {
    ...typography.cardTitle,
    color: colors.text.primary,
    textAlign: 'center',
  },
  permissionBody: {
    ...typography.support,
    color: colors.text.body,
    textAlign: 'center',
  },
  permissionBtn: {
    minHeight: layout.minTouchTarget,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.full,
    backgroundColor: colors.brand.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    marginTop: spacing.xs,
  },
  permissionBtnText: {
    ...typography.supportMedium,
    color: colors.text.inverse,
    fontWeight: '700',
  },
  permissionSubHint: {
    ...typography.chip,
    color: colors.text.secondary,
    textAlign: 'center',
  },
  ghostFrame: {
    borderRadius: 18,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.brand.scale[400],
    backgroundColor: 'rgba(255, 255, 255, 0.72)',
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
    backgroundColor: colors.brand.scale[100],
    borderWidth: 1,
    borderColor: colors.brand.lavender,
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
    backgroundColor: colors.brand.lavender,
  },
  guideHeadline: {
    ...typography.supportMedium,
    color: colors.text.primary,
    textAlign: 'center',
  },
  hudBottomHint: {
    alignItems: 'center',
    paddingHorizontal: spacing.xs,
    zIndex: 3,
  },
  hudHintChip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radii.full,
  },
  hudHintChipLive: {
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  hudHintText: {
    ...typography.chip,
    color: colors.text.primary,
    textAlign: 'center',
    fontWeight: '500',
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
    backgroundColor: 'rgba(126, 89, 255, 0.20)',
  },
  laserCore: {
    height: 2,
    borderRadius: radii.full,
    backgroundColor: colors.brand.scale[400],
  },
  capturePulseOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#E2D7FF',
    zIndex: 5,
  },
  feedbackBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.input,
    backgroundColor: colors.status.warningBg,
    borderWidth: 1,
    borderColor: colors.status.warningBorder,
  },
  feedbackBannerText: {
    ...typography.chip,
    color: colors.status.warningText,
    flex: 1,
    fontWeight: '600',
  },
  queueToast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingStart: spacing.md,
    paddingEnd: spacing.xs,
    paddingVertical: spacing.xs,
    borderRadius: radii.full,
    backgroundColor: colors.surface.card,
    borderWidth: 1,
    borderColor: colors.brand.scale[400],
  },
  queueToastDot: {
    width: 8,
    height: 8,
    borderRadius: radii.full,
    backgroundColor: colors.accent.amber,
  },
  queueToastTitle: {
    ...typography.chip,
    color: colors.text.primary,
    fontWeight: '600',
  },
  queueReviewPill: {
    minHeight: 44,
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
    minHeight: 44,
    paddingHorizontal: spacing.md,
    borderRadius: radii.full,
    backgroundColor: PILL_FILL,
    borderWidth: 1,
    borderColor: PILL_BORDER,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  modePillActive: {
    backgroundColor: colors.brand.primary,
    borderColor: colors.brand.primary,
  },
  offlineToggleWrap: {
    alignItems: 'center',
  },
  offlinePill: {
    minHeight: 44,
    paddingStart: 12,
    paddingEnd: 8,
    paddingVertical: 5,
    borderRadius: radii.full,
    backgroundColor: PILL_FILL,
    borderWidth: 1,
    borderColor: PILL_BORDER,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  offlinePillActive: {
    backgroundColor: colors.accent.amberBg,
    borderColor: colors.status.warningBorder,
  },
  offlinePillLabel: {
    ...typography.chip,
    color: colors.text.primary,
    fontWeight: '600',
  },
  offlineStateTag: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: radii.full,
    backgroundColor: colors.surface.soft,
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
    backgroundColor: PILL_FILL,
    borderWidth: 1,
    borderColor: PILL_BORDER,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  sideGlassLabel: {
    ...typography.chip,
    color: colors.text.primary,
    fontWeight: '600',
  },
  shutterRing: {
    width: 76,
    height: 76,
    borderRadius: radii.full,
    borderWidth: 3,
    borderColor: colors.brand.scale[400],
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.brand.lavenderSoft,
  },
  shutterRingCapturing: {
    borderColor: colors.brand.primary,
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

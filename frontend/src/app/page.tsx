'use client';
import React, { useRef, useState, useEffect, useCallback, useMemo } from 'react';
import Webcam from 'react-webcam';
import {
  Camera,
  Timer,
  Sparkles,
  Glasses,
  Shirt,
  PersonStanding,
  Layers,
  ShoppingBag,
  Star,
  SlidersHorizontal,
  SplitSquareHorizontal,
  ScanFace,
  Upload,
  Video,
  Search,
  X,
  Check,
  RotateCcw,
  Wand2,
} from 'lucide-react';
import { useMediaPipe } from '@/hooks/useMediaPipe';
import {
  EYEWEAR,
  TOPS,
  BOTTOMS,
  OUTFITS,
  CatalogItem,
  Category,
  ColorVariant,
} from '@/lib/catalog';
import { LandmarkTracker } from '@/lib/trackingFilter';
import {
  Point2D,
  FitAdjustments,
  FilterPreset,
  TrackingDynamics,
  drawFaceLensEffects,
  drawGlasses,
  drawTopWear,
  drawBottomWear,
  drawOutfit,
  drawPoseSkeleton,
  drawFaceMeshHud,
} from '@/lib/arRenderer';
import MirrorFrame from '@/components/MirrorFrame';
import LoadingScreen from '@/components/LoadingScreen';
import CapturePreview, { Snapshot } from '@/components/CapturePreview';
import ItemCard from '@/components/ItemCard';
import GarmentPreview from '@/components/GarmentPreview';
import RecommendPanel from '@/components/RecommendPanel';
import CartDrawer, { CartEntry } from '@/components/CartDrawer';

const CATEGORIES: { id: Category; label: string; icon: React.ReactNode }[] = [
  { id: 'eyewear', label: 'Eyewear', icon: <Glasses size={14} /> },
  { id: 'tops', label: 'Tops', icon: <Shirt size={14} /> },
  { id: 'bottoms', label: 'Bottoms', icon: <PersonStanding size={14} /> },
  { id: 'outfits', label: 'Outfits', icon: <Layers size={14} /> },
];

const LENS_PRESETS: { id: FilterPreset; label: string; filterCss: string }[] = [
  { id: 'natural', label: 'Natural', filterCss: 'none' },
  { id: 'studio', label: 'Studio', filterCss: 'contrast(1.04) saturate(1.06) brightness(1.03)' },
  { id: 'glam', label: 'Glam Trail', filterCss: 'contrast(1.06) saturate(1.12) brightness(1.04)' },
  { id: 'cyber', label: 'Cyber Trail', filterCss: 'contrast(1.1) saturate(1.16)' },
];

export default function Home() {
  const webcamRef = useRef<Webcam>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mirrorStageRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const photoImgRef = useRef<HTMLImageElement | null>(null);

  const faceTrackerRef = useRef(new LandmarkTracker(1.8, 0.065));
  const poseTrackerRef = useRef(new LandmarkTracker(1.2, 0.045));
  const photoLandmarksRef = useRef<{ face: Point2D[] | null; pose: Point2D[] | null }>({
    face: null,
    pose: null,
  });

  const { poseLandmarker, faceLandmarker, isLoaded, phase, progress, loadingStatus } = useMediaPipe();
  const [loadingDismissed, setLoadingDismissed] = useState(false);

  // Catalog & Browsing
  const [activeTab, setActiveTab] = useState<Category>('eyewear');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTag, setActiveTag] = useState<string>('All');
  const [inspectedItem, setInspectedItem] = useState<CatalogItem>(EYEWEAR[0]);

  // Equipped AR Layers
  const [equippedEyewear, setEquippedEyewear] = useState<CatalogItem | null>(EYEWEAR[0]);
  const [equippedTop, setEquippedTop] = useState<CatalogItem | null>(null);
  const [equippedBottom, setEquippedBottom] = useState<CatalogItem | null>(null);
  const [equippedOutfit, setEquippedOutfit] = useState<CatalogItem | null>(null);

  // Variant & Size
  const [variantMap, setVariantMap] = useState<Record<string, ColorVariant>>({});
  const [sizeMap, setSizeMap] = useState<Record<string, string>>({});

  // Fit Calibration & Lens Mode
  const [showFitPanel, setShowFitPanel] = useState(false);
  const [eyewearFit, setEyewearFit] = useState<FitAdjustments>({ scale: 1, offsetY: 0 });
  const [apparelFit, setApparelFit] = useState<FitAdjustments>({ scale: 1, offsetY: 0 });
  const [filterPreset, setFilterPreset] = useState<FilterPreset>('glam');

  // Mirror & Camera Controls
  const [sourceMode, setSourceMode] = useState<'camera' | 'photo'>('camera');
  const [uploadedPhotoUrl, setUploadedPhotoUrl] = useState<string | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [showHud, setShowHud] = useState(false);
  const [isTracking, setIsTracking] = useState(false);

  // Before / After Interactive Split Curtain
  const [showBefore, setShowBefore] = useState(false);
  const [splitPercent, setSplitPercent] = useState(50);
  const isDraggingSplit = useRef(false);

  // Capture & Lookbook
  const [countdown, setCountdown] = useState<number | null>(null);
  const [flash, setFlash] = useState(false);
  const [snapshots, setSnapshots] = useState<Snapshot[]>([]);

  // Bag & Toast
  const [cart, setCart] = useState<CartEntry[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2400);
  }, []);

  const getItemColors = useCallback(
    (item: CatalogItem) => {
      const chosen = variantMap[item.id];
      if (chosen) {
        return {
          name: chosen.name,
          primary: chosen.primary,
          accent: chosen.accent,
          lensColor: chosen.lensColor ?? item.lensColor ?? 'rgba(180,160,80,0.38)',
        };
      }
      const fallbackVariant = item.variants?.[0];
      return {
        name: fallbackVariant?.name ?? 'Signature',
        primary: item.frameColor ?? item.color ?? '#1e293b',
        accent: item.accent,
        lensColor: item.lensColor ?? 'rgba(180,160,80,0.38)',
      };
    },
    [variantMap]
  );

  const inspectedColors = getItemColors(inspectedItem);
  const activeAccent = inspectedColors.accent;
  const activeLensPreset = LENS_PRESETS.find((p) => p.id === filterPreset) ?? LENS_PRESETS[0];

  const rawCategoryItems = useMemo(() => {
    switch (activeTab) {
      case 'eyewear':
        return EYEWEAR;
      case 'tops':
        return TOPS;
      case 'bottoms':
        return BOTTOMS;
      case 'outfits':
        return OUTFITS;
    }
  }, [activeTab]);

  const availableTags = useMemo(() => {
    const tags = Array.from(new Set(rawCategoryItems.map((i) => i.tag)));
    return ['All', ...tags];
  }, [rawCategoryItems]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return rawCategoryItems.filter((item) => {
      const tagMatch = activeTag === 'All' || item.tag === activeTag;
      const searchMatch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.tag.toLowerCase().includes(q) ||
        (item.description?.toLowerCase().includes(q) ?? false);
      return tagMatch && searchMatch;
    });
  }, [rawCategoryItems, activeTag, searchQuery]);

  const equipItem = useCallback((item: CatalogItem) => {
    setInspectedItem(item);
    setActiveTab(item.category);
    if (item.category === 'eyewear') {
      setEquippedEyewear(item);
    } else if (item.category === 'tops') {
      setEquippedOutfit(null);
      setEquippedTop(item);
    } else if (item.category === 'bottoms') {
      setEquippedOutfit(null);
      setEquippedBottom(item);
    } else if (item.category === 'outfits') {
      setEquippedTop(null);
      setEquippedBottom(null);
      setEquippedOutfit(item);
    }
  }, []);

  const isItemEquipped = useCallback(
    (item: CatalogItem) => {
      if (item.category === 'eyewear') return equippedEyewear?.id === item.id;
      if (item.category === 'tops') return equippedTop?.id === item.id;
      if (item.category === 'bottoms') return equippedBottom?.id === item.id;
      return equippedOutfit?.id === item.id;
    },
    [equippedEyewear, equippedTop, equippedBottom, equippedOutfit]
  );

  const toggleEquipInspected = () => {
    if (isItemEquipped(inspectedItem)) {
      if (inspectedItem.category === 'eyewear') setEquippedEyewear(null);
      else if (inspectedItem.category === 'tops') setEquippedTop(null);
      else if (inspectedItem.category === 'bottoms') setEquippedBottom(null);
      else setEquippedOutfit(null);
    } else {
      equipItem(inspectedItem);
    }
  };

  const sizeOptions =
    inspectedItem.category === 'eyewear'
      ? ['Narrow', 'Standard', 'Wide']
      : ['XS', 'S', 'M', 'L', 'XL'];
  const currentSize =
    sizeMap[inspectedItem.id] ?? (inspectedItem.category === 'eyewear' ? 'Standard' : 'M');

  const handleAddToBag = (itemToAdd: CatalogItem = inspectedItem) => {
    const colors = getItemColors(itemToAdd);
    const size =
      sizeMap[itemToAdd.id] ?? (itemToAdd.category === 'eyewear' ? 'Standard' : 'M');
    const key = `${itemToAdd.id}::${colors.name}::${size}`;

    setCart((prev) => {
      const existing = prev.find((e) => e.key === key);
      if (existing) {
        return prev.map((e) => (e.key === key ? { ...e, quantity: e.quantity + 1 } : e));
      }
      return [
        ...prev,
        {
          key,
          item: itemToAdd,
          variantName: colors.name,
          primaryColor: colors.primary,
          accentColor: colors.accent,
          size,
          quantity: 1,
        },
      ];
    });
    showToast(`Added ${itemToAdd.name} (${colors.name}) to bag`);
  };

  const renderARFrame = useCallback(
    (
      ctx: CanvasRenderingContext2D,
      faceLm: Point2D[] | null,
      poseLm: Point2D[] | null,
      sourceEl?: HTMLVideoElement | HTMLImageElement,
      mirrored = true,
      faceDynamics?: TrackingDynamics,
      poseDynamics?: TrackingDynamics
    ) => {
      ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);

      const fDyn: TrackingDynamics = faceDynamics ?? {
        sway: { x: 0, y: 0 },
        speed: 0,
        trail: [],
        preset: filterPreset,
      };
      const pDyn: TrackingDynamics = poseDynamics ?? {
        sway: { x: 0, y: 0 },
        speed: 0,
        trail: [],
        preset: filterPreset,
      };

      // 1. Pose / Articulated Apparel Layer
      if (poseLm && poseLm.length > 0) {
        if (equippedOutfit) {
          const oc = getItemColors(equippedOutfit);
          drawOutfit(
            ctx,
            poseLm,
            equippedOutfit.topColor ?? oc.primary,
            oc.accent,
            equippedOutfit.bottomColor ?? oc.primary,
            oc.accent,
            equippedOutfit.bottomStyle ?? 'pants',
            apparelFit,
            pDyn
          );
        } else {
          if (
            equippedBottom &&
            poseLm[23] &&
            poseLm[24] &&
            poseLm[25] &&
            poseLm[26] &&
            poseLm[27] &&
            poseLm[28]
          ) {
            const bc = getItemColors(equippedBottom);
            drawBottomWear(
              ctx,
              poseLm[23],
              poseLm[24],
              poseLm[25],
              poseLm[26],
              poseLm[27],
              poseLm[28],
              bc.primary,
              bc.accent,
              equippedBottom.style ?? 'pants',
              apparelFit,
              pDyn
            );
          }
          if (equippedTop && poseLm[11] && poseLm[12] && poseLm[23] && poseLm[24]) {
            const tc = getItemColors(equippedTop);
            drawTopWear(
              ctx,
              poseLm[11],
              poseLm[12],
              poseLm[23],
              poseLm[24],
              tc.primary,
              tc.accent,
              apparelFit,
              poseLm[13],
              poseLm[14],
              pDyn
            );
          }
        }
        if (showHud) {
          drawPoseSkeleton(ctx, poseLm, activeAccent);
        }
      }

      // 2. Face Lens Effects + 3D Eyewear Layer
      if (faceLm && faceLm.length > 0) {
        drawFaceLensEffects(ctx, faceLm, activeAccent, filterPreset, fDyn.trail);
        if (equippedEyewear) {
          const ec = getItemColors(equippedEyewear);
          drawGlasses(
            ctx,
            faceLm,
            equippedEyewear.shape ?? 'square',
            ec.primary,
            ec.lensColor,
            ec.accent,
            sourceEl,
            eyewearFit,
            mirrored,
            fDyn
          );
        }
        if (showHud) {
          drawFaceMeshHud(ctx, faceLm, activeAccent);
        }
      }
    },
    [
      equippedOutfit,
      equippedBottom,
      equippedTop,
      equippedEyewear,
      getItemColors,
      apparelFit,
      eyewearFit,
      showHud,
      activeAccent,
      filterPreset,
    ]
  );

  // Live Webcam AR Loop with One-Euro Adaptive Tracking & Spring Trailing
  useEffect(() => {
    if (!isLoaded || sourceMode !== 'camera') return;
    const faceTracker = faceTrackerRef.current;
    const poseTracker = poseTrackerRef.current;
    let raf: number;
    let lastVideoTime = -1;
    let lastTrackingState = false;

    const needsFace = Boolean(equippedEyewear) || showHud || filterPreset !== 'natural';
    const needsPose = Boolean(equippedTop || equippedBottom || equippedOutfit) || showHud;

    const tick = () => {
      const video = webcamRef.current?.video;
      const canvas = canvasRef.current;
      if (!video || !canvas || video.readyState < 2 || video.videoWidth === 0) {
        raf = requestAnimationFrame(tick);
        return;
      }

      if (canvas.width !== video.videoWidth) canvas.width = video.videoWidth;
      if (canvas.height !== video.videoHeight) canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      if (lastVideoTime === video.currentTime) {
        raf = requestAnimationFrame(tick);
        return;
      }
      lastVideoTime = video.currentTime;

      const now = performance.now();
      const W = canvas.width;
      const H = canvas.height;
      const px = (l: { x: number; y: number; z?: number }): Point2D => ({
        x: (1 - l.x) * W,
        y: l.y * H,
        z: l.z,
      });

      let detectedFace: Point2D[] | null = null;
      let faceDyn: TrackingDynamics | undefined;
      let detectedPose: Point2D[] | null = null;
      let poseDyn: TrackingDynamics | undefined;

      if (needsFace && faceLandmarker) {
        const res = faceLandmarker.detectForVideo(video, now);
        if (res.faceLandmarks?.length) {
          const tracked = faceTracker.update(res.faceLandmarks[0].map(px), now, 168);
          detectedFace = tracked.points;
          faceDyn = {
            sway: tracked.sway,
            speed: tracked.speed,
            trail: tracked.trail,
            preset: filterPreset,
          };
        }
      }

      if (needsPose && poseLandmarker) {
        const res = poseLandmarker.detectForVideo(video, now + 0.1);
        if (res.landmarks?.length) {
          const tracked = poseTracker.update(res.landmarks[0].map(px), now, 11);
          detectedPose = tracked.points;
          poseDyn = {
            sway: tracked.sway,
            speed: tracked.speed,
            trail: tracked.trail,
            preset: filterPreset,
          };
        }
      }

      const trackingNow = Boolean(detectedFace || detectedPose);
      if (trackingNow !== lastTrackingState) {
        lastTrackingState = trackingNow;
        setIsTracking(trackingNow);
      }

      renderARFrame(ctx, detectedFace, detectedPose, video, true, faceDyn, poseDyn);
      raf = requestAnimationFrame(tick);
    };

    tick();
    return () => {
      cancelAnimationFrame(raf);
      faceTracker.reset();
      poseTracker.reset();
    };
  }, [
    isLoaded,
    sourceMode,
    faceLandmarker,
    poseLandmarker,
    equippedEyewear,
    equippedTop,
    equippedBottom,
    equippedOutfit,
    showHud,
    filterPreset,
    renderARFrame,
  ]);

  const processUploadedPhoto = useCallback(
    (img: HTMLImageElement) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      canvas.width = img.naturalWidth || 720;
      canvas.height = img.naturalHeight || 960;
      const W = canvas.width;
      const H = canvas.height;
      const px = (l: { x: number; y: number; z?: number }): Point2D => ({
        x: l.x * W,
        y: l.y * H,
        z: l.z,
      });

      const now = performance.now();
      let faceLm: Point2D[] | null = null;
      let poseLm: Point2D[] | null = null;

      try {
        if (faceLandmarker) {
          const fRes = faceLandmarker.detectForVideo(img, now);
          if (fRes.faceLandmarks?.length) faceLm = fRes.faceLandmarks[0].map(px);
        }
        if (poseLandmarker) {
          const pRes = poseLandmarker.detectForVideo(img, now + 2);
          if (pRes.landmarks?.length) poseLm = pRes.landmarks[0].map(px);
        }
      } catch (err) {
        console.warn('Photo detection warning:', err);
      }

      photoLandmarksRef.current = { face: faceLm, pose: poseLm };
      setIsTracking(Boolean(faceLm || poseLm));

      const ctx = canvas.getContext('2d');
      if (ctx) renderARFrame(ctx, faceLm, poseLm, img, false);
    },
    [faceLandmarker, poseLandmarker, renderARFrame]
  );

  useEffect(() => {
    if (sourceMode !== 'photo' || !photoImgRef.current || !isLoaded) return;
    const img = photoImgRef.current;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    if (!photoLandmarksRef.current.face && !photoLandmarksRef.current.pose) {
      processUploadedPhoto(img);
    } else {
      renderARFrame(
        ctx,
        photoLandmarksRef.current.face,
        photoLandmarksRef.current.pose,
        img,
        false
      );
    }
  }, [sourceMode, isLoaded, processUploadedPhoto, renderARFrame]);

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    photoLandmarksRef.current = { face: null, pose: null };
    setUploadedPhotoUrl(url);
    setSourceMode('photo');
    setCameraError(null);
    e.target.value = '';
  };

  const captureSnapshot = useCallback(() => {
    const arCanvas = canvasRef.current;
    if (!arCanvas) return;

    const out = document.createElement('canvas');
    out.width = arCanvas.width || 1280;
    out.height = arCanvas.height || 720;
    const x = out.getContext('2d');
    if (!x) return;

    if (sourceMode === 'camera') {
      const v = webcamRef.current?.video;
      if (!v || v.videoWidth === 0) return;
      out.width = v.videoWidth;
      out.height = v.videoHeight;
      x.save();
      if (activeLensPreset.filterCss !== 'none') x.filter = activeLensPreset.filterCss;
      x.translate(out.width, 0);
      x.scale(-1, 1);
      x.drawImage(v, 0, 0, out.width, out.height);
      x.restore();
    } else if (photoImgRef.current) {
      x.save();
      if (activeLensPreset.filterCss !== 'none') x.filter = activeLensPreset.filterCss;
      x.drawImage(photoImgRef.current, 0, 0, out.width, out.height);
      x.restore();
    } else {
      return;
    }

    x.drawImage(arCanvas, 0, 0, out.width, out.height);

    x.save();
    x.fillStyle = 'rgba(0, 0, 0, 0.5)';
    x.beginPath();
    x.roundRect(18, out.height - 46, 174, 28, 99);
    x.fill();
    x.fillStyle = '#ffffff';
    x.font = '700 12px Outfit, Inter, sans-serif';
    x.fillText('AURA ATELIER TRY-ON', 32, out.height - 28);
    x.restore();

    setFlash(true);
    setTimeout(() => setFlash(false), 260);

    const activeNames = [
      equippedEyewear?.name,
      equippedOutfit?.name,
      equippedTop?.name,
      equippedBottom?.name,
    ].filter(Boolean);

    const snap: Snapshot = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      url: out.toDataURL('image/png'),
      ts: Date.now(),
      label: activeNames.length > 0 ? activeNames.join(' + ') : 'Studio Look',
    };
    setSnapshots((prev) => [snap, ...prev].slice(0, 8));
    showToast('Look saved to Lookbook');
  }, [
    sourceMode,
    activeLensPreset,
    equippedEyewear,
    equippedOutfit,
    equippedTop,
    equippedBottom,
    showToast,
  ]);

  const startTimerCapture = () => {
    if (countdown !== null) return;
    setCountdown(3);
  };

  useEffect(() => {
    if (countdown === null) return;
    const timer = setTimeout(() => {
      if (countdown <= 1) {
        setCountdown(null);
        captureSnapshot();
      } else {
        setCountdown(countdown - 1);
      }
    }, 950);
    return () => clearTimeout(timer);
  }, [countdown, captureSnapshot]);

  const updateSplitFromPointer = (clientX: number) => {
    const el = mirrorStageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const pct = Math.max(8, Math.min(92, ((clientX - rect.left) / rect.width) * 100));
    setSplitPercent(pct);
  };

  const equippedList = [
    equippedEyewear && { type: 'Eyewear', item: equippedEyewear, clear: () => setEquippedEyewear(null) },
    equippedOutfit && { type: 'Outfit', item: equippedOutfit, clear: () => setEquippedOutfit(null) },
    equippedTop && { type: 'Top', item: equippedTop, clear: () => setEquippedTop(null) },
    equippedBottom && { type: 'Bottom', item: equippedBottom, clear: () => setEquippedBottom(null) },
  ].filter(Boolean) as { type: string; item: CatalogItem; clear: () => void }[];

  const totalBagCount = cart.reduce((sum, e) => sum + e.quantity, 0);
  const currentFit = activeTab === 'eyewear' ? eyewearFit : apparelFit;
  const setCurrentFit = activeTab === 'eyewear' ? setEyewearFit : setApparelFit;

  return (
    <div className="studio-shell">
      {!isLoaded && !loadingDismissed && (
        <LoadingScreen
          phase={phase}
          progress={progress}
          status={loadingStatus}
          onDismiss={() => setLoadingDismissed(true)}
        />
      )}

      {flash && <div className="capture-flash" />}

      {countdown !== null && countdown > 0 && (
        <div className="countdown-overlay">
          <div className="countdown-number" style={{ color: activeAccent }}>
            {countdown}
          </div>
          <p className="countdown-label">HOLD YOUR POSE</p>
        </div>
      )}

      {toast && (
        <div className="fixed top-5 left-1/2 -translate-x-1/2 z-[120] px-4 py-2 rounded-full bg-black/85 backdrop-blur-xl border border-white/15 text-xs font-semibold text-white flex items-center gap-2 shadow-2xl animate-[fadeIn_0.2s_ease]">
          <Sparkles size={13} style={{ color: activeAccent }} />
          {toast}
        </div>
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handlePhotoUpload}
      />

      {/* ── STICKY TOP NAVBAR ───────────────────────────────────────────── */}
      <header className="studio-navbar">
        <div className="studio-navbar-inner">
          <div className="flex items-center gap-3">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center border border-white/15 shadow-lg transition-colors"
              style={{
                background: `linear-gradient(135deg, ${activeAccent}44, rgba(255,255,255,0.06))`,
                boxShadow: `0 0 20px ${activeAccent}33`,
              }}
            >
              <Sparkles size={17} className="text-white" />
            </div>
            <div className="leading-none">
              <h1 className="text-sm sm:text-base font-extrabold tracking-tight text-white">
                AURA <span className="font-light text-white/60">ATELIER</span>
              </h1>
              <p className="text-[10px] text-white/45 tracking-[0.2em] uppercase mt-0.5">
                AI Virtual Fitting Room
              </p>
            </div>
          </div>

          <div className="hidden md:flex items-center gap-2">
            <div
              className={`flex items-center gap-2 px-3 py-1.5 rounded-full border text-[11px] font-semibold backdrop-blur-xl ${
                isLoaded
                  ? isTracking
                    ? 'bg-emerald-500/10 border-emerald-400/30 text-emerald-300'
                    : 'bg-white/5 border-white/15 text-white/75'
                  : 'bg-amber-500/10 border-amber-400/30 text-amber-300'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  isLoaded
                    ? isTracking
                      ? 'bg-emerald-400 animate-pulse'
                      : 'bg-white/50'
                    : 'bg-amber-400 animate-ping'
                }`}
              />
              {!isLoaded
                ? loadingStatus
                : isTracking
                ? activeTab === 'eyewear'
                  ? '3D Face Lock Active'
                  : 'Body & Cloth Tracking'
                : 'Align in Frame'}
            </div>

            <div className="flex items-center p-0.5 rounded-full bg-white/[0.04] border border-white/10">
              <button
                type="button"
                onClick={() => {
                  setSourceMode('camera');
                  setCameraError(null);
                }}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all cursor-pointer ${
                  sourceMode === 'camera'
                    ? 'bg-white text-black shadow'
                    : 'text-white/60 hover:text-white'
                }`}
              >
                <Video size={12} /> Live
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all cursor-pointer ${
                  sourceMode === 'photo'
                    ? 'bg-white text-black shadow'
                    : 'text-white/60 hover:text-white'
                }`}
              >
                <Upload size={12} /> Photo
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="md:hidden w-9 h-9 rounded-full bg-white/5 border border-white/15 flex items-center justify-center text-white/80 hover:text-white cursor-pointer"
              title="Upload Photo"
              aria-label="Upload Photo"
            >
              <Upload size={15} />
            </button>

            <button
              type="button"
              onClick={() => setShowHud((v) => !v)}
              className={`w-9 h-9 rounded-full border flex items-center justify-center transition-all cursor-pointer ${
                showHud
                  ? 'bg-white text-black border-transparent'
                  : 'bg-white/5 border-white/15 text-white/80 hover:bg-white/10'
              }`}
              title="Toggle AI Tracking Mesh"
              aria-label="Toggle AI Tracking Mesh"
            >
              <ScanFace size={16} />
            </button>

            <button
              type="button"
              onClick={() => setShowFitPanel((v) => !v)}
              className={`w-9 h-9 rounded-full border flex items-center justify-center transition-all cursor-pointer ${
                showFitPanel
                  ? 'bg-white text-black border-transparent'
                  : 'bg-white/5 border-white/15 text-white/80 hover:bg-white/10'
              }`}
              title="Calibrate Fit & Scale"
              aria-label="Calibrate Fit & Scale"
            >
              <SlidersHorizontal size={15} />
            </button>

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="relative flex items-center gap-1.5 h-9 px-3 rounded-full bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-bold text-white transition-all cursor-pointer"
              aria-label="Open Atelier Bag"
            >
              <ShoppingBag size={15} />
              <span className="hidden sm:inline">Bag</span>
              {totalBagCount > 0 && (
                <span
                  className="min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-extrabold text-black flex items-center justify-center"
                  style={{ background: activeAccent }}
                >
                  {totalBagCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* ── MAIN SCROLLABLE STUDIO WORKSPACE ────────────────────────────── */}
      <div className="studio-layout">
        {/* LEFT COLUMN: STICKY SMART MIRROR + SNAPCHAT QUICK LENS BAR */}
        <section className="mirror-column">
          <div
            ref={mirrorStageRef}
            className="mirror-stage"
            onPointerMove={(e) => {
              if (isDraggingSplit.current) updateSplitFromPointer(e.clientX);
            }}
            onPointerUp={() => {
              isDraggingSplit.current = false;
            }}
            onPointerLeave={() => {
              isDraggingSplit.current = false;
            }}
          >
            {sourceMode === 'camera' ? (
              cameraError ? (
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-6 bg-[#070a12] z-10">
                  <div className="w-14 h-14 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center mb-4 text-white/70">
                    <Video size={24} />
                  </div>
                  <h2 className="text-base font-bold text-white mb-1">Camera Access Needed</h2>
                  <p className="text-xs text-white/50 max-w-xs leading-relaxed mb-5">
                    {cameraError} Allow webcam access or upload any photo to test the AR mirror.
                  </p>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="px-4 py-2.5 rounded-xl bg-white text-black text-xs font-bold flex items-center gap-2 hover:bg-white/90 cursor-pointer"
                    >
                      <Upload size={14} /> Upload Photo
                    </button>
                    <button
                      type="button"
                      onClick={() => setCameraError(null)}
                      className="px-4 py-2.5 rounded-xl bg-white/10 border border-white/15 text-white text-xs font-semibold hover:bg-white/15 cursor-pointer"
                    >
                      Retry Camera
                    </button>
                  </div>
                </div>
              ) : (
                <Webcam
                  ref={webcamRef}
                  audio={false}
                  mirrored={true}
                  playsInline
                  style={{ filter: activeLensPreset.filterCss }}
                  onUserMediaError={(err) =>
                    setCameraError(
                      typeof err === 'string' ? err : err?.message || 'Unable to access webcam.'
                    )
                  }
                  className="absolute inset-0 w-full h-full object-cover"
                />
              )
            ) : (
              uploadedPhotoUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={uploadedPhotoUrl}
                  alt="Uploaded model"
                  style={{ filter: activeLensPreset.filterCss }}
                  onLoad={(e) => {
                    photoImgRef.current = e.currentTarget;
                    processUploadedPhoto(e.currentTarget);
                  }}
                  className="absolute inset-0 w-full h-full object-cover"
                />
              )
            )}

            <canvas
              ref={canvasRef}
              className="absolute inset-0 w-full h-full object-cover z-10 pointer-events-none"
              style={
                showBefore ? { clipPath: `inset(0 0 0 ${splitPercent}%)` } : undefined
              }
            />

            {showBefore && (
              <div
                className="absolute inset-y-0 z-30 flex items-center cursor-ew-resize select-none"
                style={{ left: `${splitPercent}%`, transform: 'translateX(-50%)' }}
                onPointerDown={(e) => {
                  isDraggingSplit.current = true;
                  updateSplitFromPointer(e.clientX);
                }}
              >
                <div className="w-0.5 h-full bg-white/75 shadow-[0_0_12px_rgba(255,255,255,0.8)]" />
                <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 left-1/2 w-9 h-9 rounded-full bg-white text-black shadow-xl flex items-center justify-center border-2 border-black/20">
                  <SplitSquareHorizontal size={15} />
                </div>
                <span className="absolute top-14 right-3 px-2 py-0.5 rounded-md bg-black/60 backdrop-blur-md text-[10px] font-bold text-white/80 whitespace-nowrap">
                  ORIGINAL
                </span>
                <span
                  className="absolute top-14 left-3 px-2 py-0.5 rounded-md bg-black/60 backdrop-blur-md text-[10px] font-bold whitespace-nowrap"
                  style={{ color: activeAccent }}
                >
                  AURA AR
                </span>
              </div>
            )}

            <div className="absolute inset-0 z-20 pointer-events-none">
              <MirrorFrame accent={activeAccent} isLoaded={isLoaded} isTracking={isTracking} />
            </div>

            {/* Active Wearing Layer Chips */}
            {equippedList.length > 0 && (
              <div className="absolute top-11 left-3.5 z-30 flex flex-wrap gap-1.5 max-w-[78%]">
                {equippedList.map(({ type, item, clear }) => (
                  <div
                    key={item.id}
                    className="flex items-center gap-1.5 pl-2.5 pr-1.5 py-1 rounded-full bg-black/60 backdrop-blur-xl border border-white/15 text-[11px] text-white shadow-lg"
                  >
                    <span
                      className="w-2 h-2 rounded-full flex-shrink-0"
                      style={{ background: getItemColors(item).accent }}
                    />
                    <span className="text-white/50 font-medium">{type}:</span>
                    <span className="font-semibold truncate max-w-[96px]">{item.name}</span>
                    <button
                      type="button"
                      onClick={clear}
                      className="w-4 h-4 rounded-full hover:bg-white/20 flex items-center justify-center text-white/60 hover:text-white cursor-pointer"
                      aria-label={`Remove ${item.name}`}
                    >
                      <X size={10} />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Fit Calibration Popover */}
            {showFitPanel && (
              <div className="absolute top-12 right-3.5 z-40 w-64 rounded-2xl bg-[#080c15]/92 backdrop-blur-2xl border border-white/15 p-3.5 shadow-2xl space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white">
                    {activeTab === 'eyewear' ? 'Eyewear Fit Calibration' : 'Garment Fit Calibration'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setCurrentFit({ scale: 1, offsetY: 0 })}
                    className="text-[10px] text-white/55 hover:text-white flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw size={10} /> Reset
                  </button>
                </div>

                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px] text-white/65">
                    <span>Scale</span>
                    <span className="font-mono text-white">{Math.round(currentFit.scale * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0.8}
                    max={1.25}
                    step={0.01}
                    value={currentFit.scale}
                    onChange={(e) =>
                      setCurrentFit((prev) => ({ ...prev, scale: parseFloat(e.target.value) }))
                    }
                    className="w-full accent-white cursor-pointer"
                  />
                </label>

                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px] text-white/65">
                    <span>Vertical Offset</span>
                    <span className="font-mono text-white">{currentFit.offsetY}px</span>
                  </div>
                  <input
                    type="range"
                    min={-30}
                    max={30}
                    step={1}
                    value={currentFit.offsetY}
                    onChange={(e) =>
                      setCurrentFit((prev) => ({ ...prev, offsetY: parseInt(e.target.value, 10) }))
                    }
                    className="w-full accent-white cursor-pointer"
                  />
                </label>
              </div>
            )}

            <CapturePreview
              snapshots={snapshots}
              onDelete={(id) => setSnapshots((prev) => prev.filter((s) => s.id !== id))}
              accent={activeAccent}
            />

            {/* Bottom Capture Bar */}
            <div className="absolute bottom-3.5 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/65 backdrop-blur-2xl border border-white/15 shadow-2xl">
              <button
                type="button"
                onClick={() => setShowBefore((v) => !v)}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-bold transition-all cursor-pointer ${
                  showBefore
                    ? 'bg-white text-black'
                    : 'bg-white/5 text-white/80 hover:bg-white/15'
                }`}
                title="Before / After Split Comparison"
              >
                <SplitSquareHorizontal size={14} />
                <span className="hidden sm:inline">Compare</span>
              </button>

              <button
                type="button"
                onClick={captureSnapshot}
                disabled={!isLoaded}
                className="flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-extrabold text-black shadow-lg transition-all hover:brightness-110 active:scale-95 disabled:opacity-40 cursor-pointer"
                style={{
                  background: `linear-gradient(135deg, #ffffff, ${activeAccent})`,
                  boxShadow: `0 0 24px ${activeAccent}55`,
                }}
              >
                <Camera size={15} />
                Capture Look
              </button>

              <button
                type="button"
                onClick={startTimerCapture}
                disabled={!isLoaded || countdown !== null}
                className="flex items-center gap-1.5 px-3 py-2 rounded-full bg-white/5 hover:bg-white/15 text-xs font-bold text-white/80 transition-all disabled:opacity-40 cursor-pointer"
                title="3-Second Self-Timer"
              >
                <Timer size={14} />
                <span>3s</span>
              </button>
            </div>
          </div>

          {/* ── SNAPCHAT-STYLE LENS MOOD & HORIZONTAL SWIPE STRIP ───────── */}
          <div className="lens-strip-card">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-white/75">
                <Wand2 size={13} style={{ color: activeAccent }} />
                <span>Lens Trail Mode</span>
              </div>
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                {LENS_PRESETS.map((preset) => {
                  const active = filterPreset === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setFilterPreset(preset.id)}
                      className={`px-3 py-1 rounded-full text-[11px] font-bold whitespace-nowrap border transition-all cursor-pointer ${
                        active
                          ? 'bg-white text-black border-white shadow'
                          : 'bg-white/[0.04] border-white/10 text-white/60 hover:text-white'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Scrollable Snapchat-style circular quick-try lenses */}
            <div className="flex items-center gap-2.5 overflow-x-auto pt-2 pb-1 snap-x no-scrollbar">
              {rawCategoryItems.map((item) => {
                const colors = getItemColors(item);
                const equipped = isItemEquipped(item);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => equipItem(item)}
                    className="flex flex-col items-center gap-1 flex-shrink-0 snap-start group cursor-pointer"
                  >
                    <div
                      className={`w-13 h-13 rounded-full flex items-center justify-center border-2 transition-all ${
                        equipped
                          ? 'scale-105 bg-white/15 border-white'
                          : 'bg-white/[0.04] border-white/15 group-hover:border-white/40'
                      }`}
                      style={equipped ? { boxShadow: `0 0 18px ${colors.accent}55` } : undefined}
                    >
                      <GarmentPreview
                        item={item}
                        primaryColor={colors.primary}
                        accentColor={colors.accent}
                        size={30}
                      />
                    </div>
                    <span
                      className={`text-[10px] font-semibold max-w-[64px] truncate ${
                        equipped ? 'text-white' : 'text-white/50'
                      }`}
                    >
                      {item.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* RIGHT COLUMN: NEAT, NATURALLY SCROLLABLE ATELIER WARDROBE */}
        <aside className="wardrobe-column">
          {/* Category & Filter Header */}
          <div className="wardrobe-section space-y-3">
            <div className="grid grid-cols-4 gap-1.5 p-1 rounded-2xl bg-white/[0.04] border border-white/[0.08]">
              {CATEGORIES.map((cat) => {
                const active = activeTab === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    id={`tab-${cat.id}`}
                    onClick={() => {
                      setActiveTab(cat.id);
                      setActiveTag('All');
                    }}
                    className={`flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      active
                        ? 'bg-white text-black shadow-md'
                        : 'text-white/60 hover:text-white hover:bg-white/5'
                    }`}
                  >
                    {cat.icon}
                    <span>{cat.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="relative">
              <Search
                size={14}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/40 pointer-events-none"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={`Search ${activeTab} styles...`}
                className="w-full pl-9 pr-8 py-2.5 rounded-xl bg-white/[0.04] border border-white/[0.08] text-xs text-white placeholder:text-white/35 focus:outline-none focus:border-white/30"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white cursor-pointer"
                  aria-label="Clear search"
                >
                  <X size={13} />
                </button>
              )}
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
              {availableTags.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setActiveTag(tag)}
                  className={`px-3 py-1 rounded-full text-[11px] font-bold whitespace-nowrap border transition-all cursor-pointer ${
                    activeTag === tag
                      ? 'bg-white/15 border-white/40 text-white'
                      : 'bg-transparent border-white/10 text-white/50 hover:text-white/80'
                  }`}
                >
                  {tag}
                </button>
              ))}
            </div>
          </div>

          {/* Selected Piece Studio Card */}
          <div className="product-card">
            <div className="product-card-top">
              <div className="product-meta min-w-0">
                <div className="product-badges">
                  <span
                    className="product-tag"
                    style={{ color: activeAccent, background: activeAccent + '22' }}
                  >
                    {inspectedItem.tag}
                  </span>
                  <span className="product-rating">
                    <Star size={10} fill="#fbbf24" /> {inspectedItem.rating ?? 4.9}
                  </span>
                </div>
                <h2 className="product-name truncate">{inspectedItem.name}</h2>
                <p className="product-sub">
                  {inspectedColors.name} · Complimentary Delivery
                </p>
              </div>

              <div className="product-price-wrap">
                <div className="product-price">${inspectedItem.price}</div>
                <div className="product-price-old">
                  ${Math.round(inspectedItem.price * 1.25)}
                </div>
              </div>
            </div>

            {inspectedItem.description && (
              <p className="product-desc">{inspectedItem.description}</p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              {inspectedItem.variants && inspectedItem.variants.length > 0 && (
                <div className="color-row">
                  <span className="color-label">Finish</span>
                  <div className="flex items-center gap-1.5">
                    {inspectedItem.variants.map((variant) => {
                      const active = inspectedColors.name === variant.name;
                      return (
                        <button
                          key={variant.name}
                          type="button"
                          title={variant.name}
                          onClick={() => {
                            setVariantMap((prev) => ({ ...prev, [inspectedItem.id]: variant }));
                            if (!isItemEquipped(inspectedItem)) equipItem(inspectedItem);
                          }}
                          className={`w-5 h-5 rounded-full border-2 transition-transform cursor-pointer ${
                            active ? 'border-white scale-115' : 'border-white/20 hover:scale-105'
                          }`}
                          style={{
                            background: `linear-gradient(135deg, ${variant.primary}, ${variant.accent})`,
                          }}
                          aria-label={`Select ${variant.name}`}
                        />
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="flex items-center gap-1">
                {sizeOptions.map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => setSizeMap((prev) => ({ ...prev, [inspectedItem.id]: sz }))}
                    className={`px-2 py-0.5 rounded-md text-[10px] font-bold border transition-all cursor-pointer ${
                      currentSize === sz
                        ? 'bg-white text-black border-white'
                        : 'bg-white/[0.04] text-white/60 border-white/10 hover:text-white'
                    }`}
                  >
                    {sz}
                  </button>
                ))}
              </div>
            </div>

            <div className="product-actions">
              <button
                type="button"
                onClick={toggleEquipInspected}
                className="btn-primary"
              >
                {isItemEquipped(inspectedItem) ? (
                  <>
                    <Check size={15} strokeWidth={2.5} /> Wearing
                  </>
                ) : (
                  <>
                    <Sparkles size={15} /> Try On
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => handleAddToBag(inspectedItem)}
                className="btn-accent"
                style={{
                  background: `linear-gradient(135deg, ${activeAccent}, #ffffff)`,
                  boxShadow: `0 4px 20px ${activeAccent}40`,
                }}
              >
                <ShoppingBag size={15} /> Add to Bag
              </button>
            </div>
          </div>

          {/* Full Scrollable Collection Grid (no cramped inner height cap!) */}
          <div className="wardrobe-section space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-extrabold tracking-wider uppercase text-white/60">
                {activeTab} Collection
              </h3>
              <span className="text-[11px] text-white/40">{filteredItems.length} styles</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 gap-3">
              {filteredItems.length === 0 ? (
                <div className="col-span-full py-10 text-center text-xs text-white/45">
                  No pieces match your filter.
                </div>
              ) : (
                filteredItems.map((item) => {
                  const colors = getItemColors(item);
                  return (
                    <ItemCard
                      key={item.id}
                      item={item}
                      isSelected={inspectedItem.id === item.id}
                      isEquipped={isItemEquipped(item)}
                      primaryColor={colors.primary}
                      accentColor={colors.accent}
                      onClick={() => equipItem(item)}
                    />
                  );
                })
              )}
            </div>
          </div>

          {/* Stylist Recommendations */}
          <RecommendPanel item={inspectedItem} onSelect={equipItem} />
        </aside>
      </div>

      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        entries={cart}
        onUpdateQty={(key, delta) =>
          setCart((prev) =>
            prev
              .map((e) => (e.key === key ? { ...e, quantity: e.quantity + delta } : e))
              .filter((e) => e.quantity > 0)
          )
        }
        onRemove={(key) => setCart((prev) => prev.filter((e) => e.key !== key))}
        onClear={() => setCart([])}
        accent={activeAccent}
      />
    </div>
  );
}

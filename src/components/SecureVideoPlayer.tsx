import { useEffect, useRef, useState, useCallback } from 'react';
import { Play, Pause, Volume2, VolumeX, Maximize, Minimize, Settings, SkipBack, SkipForward, Loader2, AlertTriangle } from 'lucide-react';
import { cn } from '../lib/utils';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { useT } from '../i18n/hooks';

interface SecureVideoPlayerProps {
  videoId: string;
  lessonId: string;
  onProgress?: (progress: number) => void;
  onComplete?: () => void;
}

interface WatermarkConfig {
  text: string;
  x: number;
  y: number;
  opacity: number;
  fontSize: number;
}

interface PlaybackResponse {
  ok: boolean;
  status: number;
  data: Record<string, unknown> | null;
  message: string | null;
}

/**
 * Videoni «ko'rgan» chegarasi — serverda hisoblanadi (`record_watch_heartbeat`,
 * 20261217110000). Mijoz faqat shu raqamgacha oldinga yura oladi; bag'ish
 * (GRACE) — heartbeat orasidagi 10 sekundlik tabiiy bo'shliq uchun.
 */
const GRACE_SECONDS = 20;
/** Noto'g'ri checkpoint javobidan keyin qayta ko'riladigan oraliq. */
const REWIND_SECONDS = 20;
/** Tezlik ro'yxati — `maxRate`dan yuqorisi ko'rsatilmaydi. */
const SPEED_OPTIONS = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];

interface CheckpointQuestion {
  id: string;
  at_seconds: number;
  question: string;
  options: string[];
  answered_correct: boolean;
}

interface CheckpointVerdict {
  is_correct: boolean;
  correct_answer: string | null;
  explanation: string | null;
}

/**
 * `video-playback` Edge Function’iga murojaat. `functions.invoke` foydalanuvchi
 * JWT'sini o'zi yuboradi — anon kalitni `Authorization`ga qo'yish funksiya
 * tomonida `auth.getUser()` ni sindiradi va sessiya hech qachon ochilmaydi.
 */
async function callPlayback(action: string, payload: Record<string, unknown> = {}): Promise<PlaybackResponse> {
  if (!isSupabaseConfigured) return { ok: false, status: 0, data: null, message: 'backend' };
  const { data, error, response } = await supabase.functions.invoke('video-playback', {
    body: { action, ...payload },
  });
  const status = response?.status ?? 0;
  if (error) return { ok: false, status, data: (data as Record<string, unknown>) ?? null, message: error.message };
  return { ok: true, status, data: (data as Record<string, unknown>) ?? null, message: null };
}

/** Xabar kaliti — o'zbekcha asl matn. Render paytida tarjima qilinadi. */
interface PlayerError {
  source: string;
}

/**
 * Xato holati foydalanuvchiga sababi bilan aytiladi — «biror narsa yuklanmoqda» emas.
 * Matn `t()` orqali o'tadi, shuning uchun bu yerda faqat kalit qaytadi.
 */
function playbackErrorText(res: PlaybackResponse): PlayerError {
  if (res.status === 0) return { source: 'Videoni yuklab bo‘lmadi — qayta urinib ko‘ring.' };
  if (res.status === 401) return { source: "Videoni ko'rish uchun tizimga kirish kerak." };
  // Ketma-ketlik qulfi: edge funksiya signed URL’ni BERMDAYDI — bu shunchaki
  // matn emas, faylga hech qanday yo‘l bilan kirib bo‘lmaydi.
  if (res.status === 403 && res.data?.error === 'sequence_locked') {
    return { source: 'Bu dars oldingi darsni oxirigacha ko‘rmasingiz ochilmaydi.' };
  }
  if (res.status === 403) return { source: "Bu videoni ko'rish huquqingiz yo'q — kursga yozilgach ochiladi." };
  if (res.status === 404) return { source: 'Bu dars uchun video fayli topilmadi.' };
  return { source: 'Videoni ochib bo‘lmadi — qayta urinib ko‘ring.' };
}

export default function SecureVideoPlayer({
  videoId,
  lessonId,
  onProgress,
  onComplete,
}: SecureVideoPlayerProps) {
  const t = useT();
  const videoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const watermarkRef = useRef<HTMLDivElement>(null);
  const progressIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const watermarkIntervalRef = useRef<NodeJS.Timeout | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<PlayerError | null>(null);
  const [showSettings, setShowSettings] = useState(false);

  // Watermark state
  const [watermark, setWatermark] = useState<WatermarkConfig>({
    text: '',
    x: 10,
    y: 10,
    opacity: 0.3,
    fontSize: 14,
  });

  // Session token for authenticated playback
  const [sessionToken, setSessionToken] = useState<string | null>(null);
  const [signedUrl, setSignedUrl] = useState<string | null>(null);
  // Cleanup yopiqligi `sessionToken`ni hech qachon yangilanmagan holda oladi —
  // shuning uchun `end_session` uchun ref ishlatiladi.
  const sessionTokenRef = useRef<string | null>(null);

  /** Server tasdiqlagan «shu yergacha ko‘rdingiz» chegarasi (ref — timeupdate
   *  handleri har heartbeat’da qayta bog‘lanmasligi uchun). */
  const allowedRef = useRef(0);
  /** Oxirgi ko‘rilgan soniya — sessiya yopilganda ham hisobga olinadi. */
  const lastTimeRef = useRef(0);
  const [allowedSeconds, setAllowedSeconds] = useState(0);
  const [maxRate, setMaxRate] = useState(1.5);
  const [notice, setNotice] = useState<string | null>(null);

  // Video ichidagi savollar: pleyer shu soniyada to‘xtaydi.
  const [checkpoints, setCheckpoints] = useState<CheckpointQuestion[]>([]);
  const [active, setActive] = useState<CheckpointQuestion | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [verdict, setVerdict] = useState<CheckpointVerdict | null>(null);
  const [grading, setGrading] = useState(false);
  const shownRef = useRef<Set<string>>(new Set());
  const noticeTimerRef = useRef<NodeJS.Timeout | null>(null);
  /** Notoʻgʻri javobdan keyin qaytariladigan soniya (`null` — shart emas). */
  const pendingRewindRef = useRef<number | null>(null);

  const flash = useCallback((text: string) => {
    setNotice(text);
    if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = setTimeout(() => setNotice(null), 5000);
  }, []);

  useEffect(() => () => {
    if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
  }, []);

  // Initialize session and get signed URL
  useEffect(() => {
    let cancelled = false;

    const initSession = async () => {
      setIsLoading(true);
      setError(null);
      // Yangi sessiya/dars: oldingi holat aralashib qolmasin. Tozalash `await`dan
      // OLDIN bajariladi — savollar roʻyxati koʻpincha edge funksiyadan tezroq
      // keladi, keyin oʻchirib qoʻyilsa video ichidagi savol hech qachon
      // koʻrinmaydi.
      shownRef.current = new Set();
      setCheckpoints([]);
      setActive(null);
      setVerdict(null);
      setPicked(null);
      setNotice(null);

      const res = await callPlayback('init_session', { videoId, lessonId });
      if (cancelled) return;

      if (!res.ok || typeof res.data?.signedUrl !== 'string') {
        setError(playbackErrorText(res));
        setSessionToken(null);
        setSignedUrl(null);
        allowedRef.current = 0;
        setAllowedSeconds(0);
        setIsLoading(false);
        return;
      }

      const token = typeof res.data.sessionToken === 'string' ? res.data.sessionToken : null;
      sessionTokenRef.current = token;
      setSessionToken(token);
      setSignedUrl(res.data.signedUrl);
      if (typeof res.data.watermarkText === 'string') {
        setWatermark(prev => ({ ...prev, text: res.data!.watermarkText as string }));
      }
      if (typeof res.data.duration === 'number' && res.data.duration > 0) {
        setDuration(res.data.duration);
      }
      // Yurish chegarasi serverdan: brauzer sahifasini yangilash yoki
      // LocalStorage’ni tozalash uni orttirib yubora olmaydi.
      const frontier = typeof res.data.allowedSeconds === 'number' ? res.data.allowedSeconds : 0;
      allowedRef.current = frontier;
      setAllowedSeconds(frontier);
      if (typeof res.data.maxRate === 'number' && res.data.maxRate > 0) setMaxRate(res.data.maxRate);
      setIsLoading(false);
    };

    void initSession();

    return () => {
      cancelled = true;
      const token = sessionTokenRef.current;
      sessionTokenRef.current = null;
      if (token) {
        // Avval oxirgi soniyani yuboramiz, keyin sessiyani yopamiz: `end_session`
        // oldin tushsa heartbeat rad etiladi.
        void callPlayback('heartbeat', { sessionToken: token, currentTime: lastTimeRef.current })
          .then(() => callPlayback('end_session', { sessionToken: token }));
      }
    };
  }, [videoId, lessonId]);

  /**
   * Video ichidagi savollar (`quiz_questions.at_seconds`). Savol matni va
   * variantlar keladi, to‘g‘ri javob KELMAYDI — u `quiz_answer_keys`da,
   * baholash `grade_checkpoint()` ichida.
   */
  useEffect(() => {
    let alive = true;
    if (!isSupabaseConfigured) return;
    void (async () => {
      const { data, error } = await supabase.rpc('my_lesson_checkpoints', { p_lesson_id: lessonId });
      if (!alive || error) return;
      const rows = Array.isArray(data) ? (data as unknown as CheckpointQuestion[]) : [];
      setCheckpoints(rows.filter(r => typeof r.at_seconds === 'number' && r.question));
    })();
    return () => {
      alive = false;
    };
  }, [lessonId]);

  // Anti-piracy: Disable right-click
  useEffect(() => {
    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault();
    };

    const container = containerRef.current;
    container?.addEventListener('contextmenu', handleContextMenu);

    return () => {
      container?.removeEventListener('contextmenu', handleContextMenu);
    };
  }, []);

  // Anti-piracy: Disable keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Block developer tools shortcuts
      if (e.ctrlKey && e.shiftKey && (e.key === 'I' || e.key === 'J' || e.key === 'C')) {
        e.preventDefault();
      }
      if (e.key === 'F12') {
        e.preventDefault();
      }
      if (e.ctrlKey && (e.key === 's' || e.key === 'S')) {
        e.preventDefault();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Moving watermark
  useEffect(() => {
    if (!watermark.text) return;

    const moveWatermark = () => {
      const positions = [
        { x: 5, y: 5 },
        { x: 80, y: 5 },
        { x: 5, y: 80 },
        { x: 80, y: 80 },
        { x: 40, y: 40 },
        { x: 25, y: 60 },
        { x: 60, y: 25 },
        { x: 10, y: 50 },
        { x: 50, y: 10 },
      ];

      setWatermark(prev => {
        const randomPos = positions[Math.floor(Math.random() * positions.length)];
        return {
          ...prev,
          x: randomPos.x,
          y: randomPos.y,
          opacity: 0.15 + Math.random() * 0.2,
        };
      });
    };

    watermarkIntervalRef.current = setInterval(moveWatermark, 5000);

    return () => {
      if (watermarkIntervalRef.current) {
        clearInterval(watermarkIntervalRef.current);
      }
    };
  }, [watermark.text]);

  /**
   * Serverga bitta «ko‘rdim» xabari. Intervaldan tashqari video tugaganda va
   * pleyer yopilganda ham chaqiriladi — aks holda 10 sekundlik derazaga sig‘magan
   * oxirgi bo‘lak (qisqa videolar butunlay) hisobga olinmay qoladi.
   */
  const sendHeartbeat = useCallback(async () => {
    const video = videoRef.current;
    const token = sessionTokenRef.current;
    if (!video || !token) return;

    onProgress?.(video.currentTime);

    const res = await callPlayback('heartbeat', { sessionToken: token, currentTime: video.currentTime });
    const allowed = typeof res.data?.allowedSeconds === 'number' ? res.data.allowedSeconds : null;
    if (allowed !== null) {
      allowedRef.current = allowed;
      setAllowedSeconds(allowed);
    }
    if (typeof res.data?.maxRate === 'number' && res.data.maxRate > 0) setMaxRate(res.data.maxRate);
    if (res.data?.skipped === true) flash(t('Tez o‘tkazib yuborilgan qism hisobga olinmadi.'));
    if (res.data?.completed === true) onComplete?.();
  }, [onProgress, onComplete, flash, t]);

  // Progress tracking
  useEffect(() => {
    if (!isPlaying || !sessionToken) return;

    progressIntervalRef.current = setInterval(() => void sendHeartbeat(), 10000);

    return () => {
      if (progressIntervalRef.current) {
        clearInterval(progressIntervalRef.current);
      }
    };
  }, [isPlaying, sessionToken, sendHeartbeat]);

  // Control visibility
  useEffect(() => {
    let timeout: NodeJS.Timeout;

    const handleMouseMove = () => {
      setShowControls(true);
      clearTimeout(timeout);
      timeout = setTimeout(() => {
        if (isPlaying) {
          setShowControls(false);
        }
      }, 3000);
    };

    const container = containerRef.current;
    container?.addEventListener('mousemove', handleMouseMove);

    return () => {
      container?.removeEventListener('mousemove', handleMouseMove);
      clearTimeout(timeout);
    };
  }, [isPlaying]);

  const togglePlay = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;

    if (isPlaying) {
      video.pause();
    } else {
      video.play();
    }
  }, [isPlaying]);

  /**
   * Eng so‘nggi tasdiqlangan nuqta + bag‘ish. Chegara serverda hisoblanadi,
   * shuning uchun brauzerdagi istalgan sakrash shu sondan oshmaydi.
   */
  const watchCeiling = useCallback(() => {
    const ceiling = allowedRef.current + GRACE_SECONDS;
    return duration > 0 ? Math.min(ceiling, duration) : ceiling;
  }, [duration]);

  const handleTimeUpdate = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;

    if (video.currentTime > allowedRef.current + GRACE_SECONDS) {
      video.currentTime = Math.max(0, allowedRef.current);
      flash(t('Tez o‘tkazib yuborilgan qism hisobga olinmadi.'));
    }
    setCurrentTime(video.currentTime);
    lastTimeRef.current = video.currentTime;

    const due = checkpoints.find(c => !c.answered_correct && !shownRef.current.has(c.id) && video.currentTime >= c.at_seconds);
    if (due) {
      shownRef.current.add(due.id);
      video.pause();
      setActive(due);
      setPicked(null);
      setVerdict(null);
    }
  }, [checkpoints, flash, t]);

  const handleLoadedMetadata = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;

    setDuration(video.duration);
    setIsLoading(false);

    // Davom ettirish: ko‘rilgan joydan boshlaydi — lekin ko‘rilmagan qismga
    // sakrab bo‘lmaydi, shuning uchun chegara bundan yuqori bo‘la olmaydi.
    const resume = Math.min(allowedRef.current, Math.max(0, video.duration - 1));
    if (resume > 1 && video.currentTime < resume) {
      video.currentTime = resume;
      checkpoints.forEach(c => {
        if (c.at_seconds <= resume) shownRef.current.add(c.id);
      });
    }
  }, [checkpoints]);

  const handleEnded = useCallback(() => {
    setIsPlaying(false);
    const video = videoRef.current;
    const token = sessionTokenRef.current;
    // Intervaldan mustaqil: oxirgi bo‘lak shu yerdada hisoblanadi.
    if (video && token) {
      void callPlayback('heartbeat', { sessionToken: token, currentTime: video.currentTime })
        .finally(() => onComplete?.());
    } else {
      onComplete?.();
    }
  }, [onComplete]);

  const handleSeek = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const video = videoRef.current;
    const progressBar = e.currentTarget;
    if (!video || !progressBar || duration <= 0) return;

    const rect = progressBar.getBoundingClientRect();
    const pos = (e.clientX - rect.left) / rect.width;
    const target = pos * duration;
    const ceiling = watchCeiling();
    if (target > ceiling) {
      video.currentTime = ceiling;
      flash(t('Oxirigacha ko‘rilmagan qismga o‘tkazib bo‘lmaydi.'));
      return;
    }
    video.currentTime = target;
  }, [duration, watchCeiling, flash, t]);

  const handleVolumeChange = useCallback((value: number) => {
    const video = videoRef.current;
    if (!video) return;

    video.volume = value;
    setVolume(value);
    setIsMuted(value === 0);
  }, []);

  const toggleMute = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;

    if (isMuted) {
      video.volume = volume || 0.5;
      setIsMuted(false);
    } else {
      video.volume = 0;
      setIsMuted(true);
    }
  }, [isMuted, volume]);

  const changePlaybackRate = useCallback((rate: number) => {
    const video = videoRef.current;
    if (!video) return;

    const applied = Math.min(rate, maxRate);
    video.playbackRate = applied;
    setPlaybackRate(applied);
    setShowSettings(false);
  }, [maxRate]);

  const toggleFullscreen = useCallback(async () => {
    const container = containerRef.current;
    if (!container) return;

    try {
      if (!isFullscreen) {
        await container.requestFullscreen?.();
        setIsFullscreen(true);
      } else {
        await document.exitFullscreen?.();
        setIsFullscreen(false);
      }
    } catch (e) {
      console.error('Fullscreen error:', e);
    }
  }, [isFullscreen]);

  const skip = useCallback((seconds: number) => {
    const video = videoRef.current;
    if (!video) return;

    const target = Math.max(0, video.currentTime + seconds);
    const ceiling = watchCeiling();
    if (target > ceiling) {
      video.currentTime = ceiling;
      if (seconds > 0) flash(t('Oxirigacha ko‘rilmagan qismga o‘tkazib bo‘lmaydi.'));
      return;
    }
    video.currentTime = target;
  }, [watchCeiling, flash, t]);

  /** Javob SERVERDA baholanadi (`grade_checkpoint`) — toʻgʻri variant brauzerga tushmaydi. */
  const submitCheckpoint = useCallback(async () => {
    const video = videoRef.current;
    if (!active || !picked || grading || !isSupabaseConfigured) return;
    setGrading(true);
    const { data, error } = await supabase.rpc('grade_checkpoint', {
      p_question_id: active.id,
      p_answer: picked,
    });
    setGrading(false);
    if (error || !data) {
      flash(t('Javobni yubora olmadik — internetni tekshirib qayta urinib koʻring.'));
      return;
    }
    const result = data as unknown as CheckpointVerdict;
    setVerdict(result);
    // Bosqich yashil bo‘lsin — ro‘yxatni qayta o‘qishga hojat yo‘q.
    if (result.is_correct) {
      setCheckpoints(prev => prev.map(c => (c.id === active.id ? { ...c, answered_correct: true } : c)));
    }
    if (!result.is_correct && video) {
      pendingRewindRef.current = Math.max(0, active.at_seconds - REWIND_SECONDS);
    }
  }, [active, picked, grading, flash, t]);

  const closeCheckpoint = useCallback(() => {
    const video = videoRef.current;
    setActive(null);
    setPicked(null);
    setVerdict(null);
    if (!video) return;
    if (pendingRewindRef.current !== null) {
      video.currentTime = pendingRewindRef.current;
      pendingRewindRef.current = null;
      flash(t('Savolga notoʻgʻri javob berdingiz — qismni qayta koʻring.'));
    }
    void video.play();
  }, [flash, t]);

  /**
   * Klaviatura bilan ham sakrab boʻlmasin: yoʻnaltirgichlar bizning
   * cheklangan `skip()` orqali oʻtadi, Home/End oʻchirilgan.
   */
  const handleContainerKey = useCallback((e: React.KeyboardEvent<HTMLDivElement>) => {
    if (active) {
      if (e.key === 'Enter' && picked && !grading) void submitCheckpoint();
      if (e.key === 'Escape') e.preventDefault();
      return;
    }
    switch (e.key) {
      case ' ':
      case 'k':
        e.preventDefault();
        togglePlay();
        break;
      case 'ArrowRight':
      case 'l':
        e.preventDefault();
        skip(10);
        break;
      case 'ArrowLeft':
      case 'j':
        e.preventDefault();
        skip(-10);
        break;
      case 'ArrowUp':
        e.preventDefault();
        handleVolumeChange(Math.min(1, volume + 0.1));
        break;
      case 'ArrowDown':
        e.preventDefault();
        handleVolumeChange(Math.max(0, volume - 0.1));
        break;
      case 'm':
        e.preventDefault();
        toggleMute();
        break;
      case 'f':
        e.preventDefault();
        void toggleFullscreen();
        break;
      case 'Home':
      case 'End':
        e.preventDefault();
        break;
      default:
        break;
    }
  }, [active, picked, grading, submitCheckpoint, togglePlay, skip, volume, handleVolumeChange, toggleMute, toggleFullscreen]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const pct = (seconds: number) => (duration > 0 ? Math.max(0, Math.min(100, (seconds / duration) * 100)) : 0);

  if (error) {
    return (
      <div className="aspect-video bg-gray-900 flex items-center justify-center rounded-xl">
        <div className="text-center text-white p-8">
          <AlertTriangle className="mx-auto mb-4 text-red-400" size={48} />
          <p className="text-lg font-medium">{t(error.source)}</p>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      tabIndex={-1}
      onKeyDown={handleContainerKey}
      className={cn(
        "relative aspect-video bg-black rounded-xl overflow-hidden group",
        "select-none",
        isFullscreen && "fixed inset-0 z-50 rounded-none"
      )}
      style={{
        // Disable picture-in-picture button in controls
        disablePictureInPicture: true,
      } as React.CSSProperties}
    >
      {/* Video element */}
      <video
        ref={videoRef}
        src={signedUrl || undefined}
        className="w-full h-full"
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onTimeUpdate={handleTimeUpdate}
        onLoadedMetadata={handleLoadedMetadata}
        onEnded={handleEnded}
        onError={() => setError({ source: 'Videoni yuklashda xatolik' })}
        onWaiting={() => setIsLoading(true)}
        onCanPlay={() => setIsLoading(false)}
        playsInline
        disablePictureInPicture
        controlsList="nodownload nofullscreen"
      />

      {/* Watermark overlay (anti-piracy) */}
      {watermark.text && (
        <div
          ref={watermarkRef}
          className="absolute pointer-events-none text-white font-medium transition-all duration-1000"
          style={{
            left: `${watermark.x}%`,
            top: `${watermark.y}%`,
            opacity: watermark.opacity,
            fontSize: `${watermark.fontSize}px`,
            textShadow: '1px 1px 2px rgba(0,0,0,0.8)',
            transform: 'translate(-50%, -50%)',
          }}
        >
          {watermark.text}
        </div>
      )}

      {/* Loading overlay */}
      {isLoading && signedUrl && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/30">
          <Loader2 className="animate-spin text-white" size={48} />
        </div>
      )}

      {/* Controls overlay */}
      <div
        className={cn(
          "absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-black/80 via-transparent to-transparent transition-opacity duration-300",
          showControls ? "opacity-100" : "opacity-0"
        )}
      >
        {/* Center play/pause */}
        <div className="absolute inset-0 flex items-center justify-center">
          <button
            type="button"
            aria-label={isPlaying ? t('Pauza') : t('Ijro etish')}
            onClick={togglePlay}
            className="w-20 h-20 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center hover:bg-white/30 transition-all"
          >
            {isPlaying ? (
              <Pause className="text-white" size={32} />
            ) : (
              <Play className="text-white ml-1" size={32} />
            )}
          </button>
        </div>

        {/* Bottom controls */}
        <div className="p-4 space-y-3">
          {/* Ko'rilgan / ruxsat etilgan / yopiq qism */}
          <div
            onClick={handleSeek}
            className="relative h-1 rounded-full overflow-hidden bg-black/60 cursor-pointer hover:h-2 transition-all group/progress"
          >
            <div
              className="absolute inset-y-0 left-0 bg-white/30"
              style={{ width: `${pct(Math.min(duration, allowedSeconds + GRACE_SECONDS))}%` }}
            />
            <div
              className="absolute inset-y-0 left-0 bg-violet-500 group-hover/progress:bg-violet-400"
              style={{ width: `${pct(currentTime)}%` }}
            />
            {duration > 0 && checkpoints.map(c => (
              <span
                key={c.id}
                className="absolute top-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full ring-1 ring-black/40"
                style={{
                  left: `calc(${pct(c.at_seconds)}% - 3px)`,
                  background: c.answered_correct ? '#4ade80' : '#fbbf24',
                }}
              />
            ))}
          </div>

          {/* Controls row */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              {/* Skip back */}
              <button
                type="button"
                aria-label={t('10 soniya orqaga')}
                onClick={() => skip(-10)}
                className="p-2 text-white/90 hover:text-white transition-colors relative group"
              >
                <SkipBack size={20} />
                <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 text-[12.5px] opacity-0 group-hover:opacity-100 transition-opacity">{t('10s')}</span>
              </button>

              {/* Play/pause */}
              <button
                type="button"
                aria-label={isPlaying ? t('Pauza') : t('Ijro etish')}
                onClick={togglePlay}
                className="p-2 text-white hover:text-violet-400 transition-colors"
              >
                {isPlaying ? <Pause size={24} /> : <Play size={24} />}
              </button>

              {/* Skip forward */}
              <button
                type="button"
                aria-label={t('10 soniya oldinga')}
                onClick={() => skip(10)}
                className="p-2 text-white/90 hover:text-white transition-colors relative group"
              >
                <SkipForward size={20} />
                <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 text-[12.5px] opacity-0 group-hover:opacity-100 transition-opacity">{t('10s')}</span>
              </button>

              {/* Volume */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label={isMuted ? t('Ovozni yoqish') : t('Ovozni o‘chirish')}
                  onClick={toggleMute}
                  className="p-2 text-white/90 hover:text-white transition-colors"
                >
                  {isMuted ? <VolumeX size={20} /> : <Volume2 size={20} />}
                </button>
                <input
                  type="range"
                  aria-label={t('Ovoz balandligi')}
                  min="0"
                  max="1"
                  step="0.1"
                  value={isMuted ? 0 : volume}
                  onChange={(e) => handleVolumeChange(parseFloat(e.target.value))}
                  className="w-20 h-1 bg-white/30 rounded-full appearance-none cursor-pointer"
                />
              </div>

              {/* Time */}
              <span className="text-sm text-white/90">
                {formatTime(currentTime)} / {formatTime(duration)}
              </span>
            </div>

            <div className="flex items-center gap-2">
              {/* Settings */}
              <div className="relative">
                <button
                  type="button"
                  aria-label={t('Sozlamalar')}
                  onClick={() => setShowSettings(!showSettings)}
                  className="p-2 text-white/90 hover:text-white transition-colors"
                >
                  <Settings size={20} />
                </button>

                {showSettings && (
                  <div className="absolute bottom-full right-0 mb-2 bg-gray-900/95 backdrop-blur-sm rounded-xl p-3 min-w-[180px] border border-gray-700">
                    {/* Speed */}
                    <div>
                      <p className="text-xs text-gray-400 mb-2">{t('Tezlik')}</p>
                      <div className="grid grid-cols-4 gap-1">
                        {SPEED_OPTIONS.filter(rate => rate <= maxRate).map((rate) => (
                          <button
                            key={rate}
                            onClick={() => changePlaybackRate(rate)}
                            className={cn(
                              "px-2 py-1 rounded text-xs font-medium transition-all",
                              playbackRate === rate
                                ? "bg-violet-600 text-white"
                                : "bg-gray-800 text-gray-300 hover:bg-gray-700"
                            )}
                          >
                            {rate}x
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Fullscreen */}
              <button
                type="button"
                aria-label={isFullscreen ? t('To‘liq ekrandan chiqish') : t('To‘liq ekran')}
                onClick={toggleFullscreen}
                className="p-2 text-white/90 hover:text-white transition-colors"
              >
                {isFullscreen ? <Minimize size={20} /> : <Maximize size={20} />}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Chegara haqida qisqa xabar — ustiga bosish talab qilinmaydi */}
      {notice && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20 max-w-[90%] rounded-full bg-black/75 px-4 py-2 text-[13px] text-white/95 text-center pointer-events-none">
          {notice}
        </div>
      )}

      {/* Video ichidagi tekshiruv savoli — javob serverda baholanadi */}
      {active && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/85 p-4">
          <div className="w-full max-w-md rounded-2xl border border-white/10 bg-gray-900/95 p-5">
            <p className="mb-2 text-[12.5px] font-semibold uppercase tracking-wide text-violet-300">
              {t('Tekshiruv savoli')}
            </p>
            <p className="mb-4 text-[15px] font-semibold leading-snug text-white">{active.question}</p>

            {!verdict ? (
              <>
                <div className="space-y-2">
                  {active.options.map((option, i) => (
                    <button
                      key={`${option}-${i}`}
                      type="button"
                      onClick={() => setPicked(option)}
                      className={cn(
                        'w-full rounded-xl border px-3 py-2 text-left text-[14px] transition-colors',
                        picked === option
                          ? 'border-violet-400 bg-violet-600/25 text-white'
                          : 'border-white/15 bg-white/5 text-white/85 hover:border-white/30'
                      )}
                    >
                      {option}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  disabled={!picked || grading}
                  onClick={() => void submitCheckpoint()}
                  className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-2 text-[14px] font-semibold text-white transition-colors hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  {grading && <Loader2 size={16} className="animate-spin" />}
                  {t('Javobni yuborish')}
                </button>
              </>
            ) : (
              <>
                <div
                  className={cn(
                    'rounded-xl border px-3 py-2 text-[14px] font-semibold',
                    verdict.is_correct ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200' : 'border-red-400/40 bg-red-500/15 text-red-200'
                  )}
                >
                  {verdict.is_correct ? t('To‘g‘ri!') : t('Noto‘g‘ri.')}
                </div>
                {!verdict.is_correct && verdict.correct_answer && (
                  <p className="mt-3 text-[14px] text-white/90">
                    {t('To‘g‘ri javob')}: <span className="font-semibold">{verdict.correct_answer}</span>
                  </p>
                )}
                {verdict.explanation && (
                  <p className="mt-2 text-[13.5px] leading-relaxed text-white/70">{verdict.explanation}</p>
                )}
                <button
                  type="button"
                  onClick={closeCheckpoint}
                  className="mt-4 w-full rounded-xl bg-violet-600 px-4 py-2 text-[14px] font-semibold text-white transition-colors hover:bg-violet-500"
                >
                  {t('Davom etish')}
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

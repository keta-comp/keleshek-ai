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

  // Initialize session and get signed URL
  useEffect(() => {
    let cancelled = false;

    const initSession = async () => {
      setIsLoading(true);
      setError(null);

      const res = await callPlayback('init_session', { videoId, lessonId });
      if (cancelled) return;

      if (!res.ok || typeof res.data?.signedUrl !== 'string') {
        setError(playbackErrorText(res));
        setSessionToken(null);
        setSignedUrl(null);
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
      setIsLoading(false);
    };

    void initSession();

    return () => {
      cancelled = true;
      const token = sessionTokenRef.current;
      sessionTokenRef.current = null;
      if (token) void callPlayback('end_session', { sessionToken: token });
    };
  }, [videoId, lessonId]);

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

  // Progress tracking
  useEffect(() => {
    if (!isPlaying || !sessionToken) return;

    const trackProgress = () => {
      const video = videoRef.current;
      if (!video) return;

      onProgress?.(video.currentTime);

      void callPlayback('heartbeat', { sessionToken, currentTime: video.currentTime });
    };

    progressIntervalRef.current = setInterval(trackProgress, 10000);

    return () => {
      if (progressIntervalRef.current) {
        clearInterval(progressIntervalRef.current);
      }
    };
  }, [isPlaying, sessionToken, onProgress]);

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

  const handleTimeUpdate = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;

    setCurrentTime(video.currentTime);
  }, []);

  const handleLoadedMetadata = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;

    setDuration(video.duration);
    setIsLoading(false);
  }, []);

  const handleEnded = useCallback(() => {
    setIsPlaying(false);
    onComplete?.();
  }, [onComplete]);

  const handleSeek = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const video = videoRef.current;
    const progressBar = e.currentTarget;
    if (!video || !progressBar) return;

    const rect = progressBar.getBoundingClientRect();
    const pos = (e.clientX - rect.left) / rect.width;
    video.currentTime = pos * duration;
  }, [duration]);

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

    video.playbackRate = rate;
    setPlaybackRate(rate);
    setShowSettings(false);
  }, []);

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

    video.currentTime = Math.max(0, Math.min(duration, video.currentTime + seconds));
  }, [duration]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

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
          {/* Progress bar */}
          <div
            onClick={handleSeek}
            className="h-1 bg-white/30 rounded-full cursor-pointer hover:h-2 transition-all group/progress"
          >
            <div
              className="h-full bg-violet-500 rounded-full relative group-hover/progress:bg-violet-400"
              style={{ width: `${(currentTime / duration) * 100}%` }}
            >
              <div className="absolute right-0 top-1/2 -translate-y-1/2 w-3 h-3 bg-white rounded-full opacity-0 group-hover/progress:opacity-100 transition-opacity" />
            </div>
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
                        {[0.5, 0.75, 1, 1.25, 1.5, 1.75, 2].map((rate) => (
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
    </div>
  );
}

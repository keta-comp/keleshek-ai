import { useState, useCallback, useRef } from 'react';
import { Upload, X, Pause, Play, AlertCircle, CheckCircle2, Loader2, FileVideo } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { cn } from '../lib/utils';

interface VideoUploadProps {
  lessonId: string;
  onUploadComplete: (videoFileId: string) => void;
  onUploadError: (error: string) => void;
}

interface UploadProgress {
  uploadId: string;
  fileName: string;
  fileSize: number;
  uploadedBytes: number;
  uploadedChunks: number[];
  totalChunks: number;
  progress: number;
  status: 'uploading' | 'paused' | 'processing' | 'completed' | 'error';
  error?: string;
}

const CHUNK_SIZE = 10 * 1024 * 1024; // 10MB chunks
const MAX_FILE_SIZE = 50 * 1024 * 1024 * 1024; // 50GB max

export default function VideoUpload({ lessonId, onUploadComplete, onUploadError }: VideoUploadProps) {
  const [uploads, setUploads] = useState<Map<string, UploadProgress>>(new Map());
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const uploadControllersRef = useRef<Map<string, AbortController>>(new Map());

  const updateUpload = useCallback((uploadId: string, updates: Partial<UploadProgress>) => {
    setUploads(prev => {
      const newMap = new Map(prev);
      const existing = newMap.get(uploadId);
      if (existing) {
        newMap.set(uploadId, { ...existing, ...updates });
      }
      return newMap;
    });
  }, []);

  const uploadChunk = async (
    uploadId: string,
    file: File,
    chunkIndex: number,
    totalChunks: number,
    controller: AbortController
  ): Promise<boolean> => {
    const start = chunkIndex * CHUNK_SIZE;
    const end = Math.min(start + CHUNK_SIZE, file.size);
    const chunk = file.slice(start, end);

    const formData = new FormData();
    formData.append('chunk', chunk);
    formData.append('chunkIndex', chunkIndex.toString());
    formData.append('totalChunks', totalChunks.toString());
    formData.append('uploadId', uploadId);
    formData.append('fileName', file.name);

    try {
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/video-upload`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
          },
          body: formData,
          signal: controller.signal,
        }
      );

      if (!response.ok) {
        throw new Error('Chunk upload failed');
      }

      return true;
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        throw error;
      }
      throw new Error(`Chunk ${chunkIndex} failed: ${error}`);
    }
  };

  const uploadFile = async (file: File) => {
    if (file.size > MAX_FILE_SIZE) {
      onUploadError(`Fayl hajmi juda katta. Maksimal hajm: ${MAX_FILE_SIZE / 1024 / 1024 / 1024}GB`);
      return;
    }

    const totalChunks = Math.ceil(file.size / CHUNK_SIZE);
    const uploadId = crypto.randomUUID();

    // Create upload record
    const { data: uploadRecord, error: createError } = await supabase
      .from('video_uploads')
      .insert({
        id: uploadId,
        lesson_id: lessonId,
        filename: `${uploadId}_${file.name}`,
        original_name: file.name,
        file_size: file.size,
        mime_type: file.type,
        chunk_size: CHUNK_SIZE,
        total_chunks: totalChunks,
        status: 'uploading',
      })
      .select()
      .single();

    if (createError || !uploadRecord) {
      onUploadError('Upload yaratishda xatolik yuz berdi');
      return;
    }

    // Initialize upload progress
    const upload: UploadProgress = {
      uploadId,
      fileName: file.name,
      fileSize: file.size,
      uploadedBytes: 0,
      uploadedChunks: [],
      totalChunks,
      progress: 0,
      status: 'uploading',
    };

    setUploads(prev => new Map(prev).set(uploadId, upload));

    // Create abort controller
    const controller = new AbortController();
    uploadControllersRef.current.set(uploadId, controller);

    try {
      // Upload chunks sequentially with resume support
      for (let i = 0; i < totalChunks; i++) {
        // Check if already uploaded (resume support)
        if (upload.uploadedChunks.includes(i)) {
          continue;
        }

        // Check if upload was paused/cancelled
        if (controller.signal.aborted) {
          break;
        }

        await uploadChunk(uploadId, file, i, totalChunks, controller);

        // Update progress
        const uploadedBytes = Math.min((i + 1) * CHUNK_SIZE, file.size);
        const progress = (uploadedBytes / file.size) * 100;

        updateUpload(uploadId, {
          uploadedBytes,
          uploadedChunks: [...(upload.uploadedChunks || []), i],
          progress,
        });

        // Update database
        await supabase
          .from('video_uploads')
          .update({
            uploaded_chunks: [...(upload.uploadedChunks || []), i],
            upload_progress: progress,
          })
          .eq('id', uploadId);
      }

      // Mark as completed in database
      await supabase
        .from('video_uploads')
        .update({
          status: 'processing',
          upload_progress: 100,
          completed_at: new Date().toISOString(),
        })
        .eq('id', uploadId);

      updateUpload(uploadId, { status: 'processing', progress: 100 });

      // Trigger video processing (would call edge function)
      // For now, simulate completion
      setTimeout(() => {
        updateUpload(uploadId, { status: 'completed' });
        onUploadComplete(uploadId);
      }, 2000);

    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        updateUpload(uploadId, { status: 'paused' });
      } else {
        updateUpload(uploadId, { status: 'error', error: String(error) });
        onUploadError(String(error));
      }
    }
  };

  const handleFiles = useCallback((files: FileList | null) => {
    if (!files) return;
    Array.from(files).forEach(file => {
      if (file.type.startsWith('video/')) {
        uploadFile(file);
      }
    });
  }, [lessonId]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    handleFiles(e.dataTransfer.files);
  }, [handleFiles]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const pauseUpload = useCallback((uploadId: string) => {
    const controller = uploadControllersRef.current.get(uploadId);
    if (controller) {
      controller.abort();
    }
  }, []);

  const resumeUpload = useCallback(async (uploadId: string) => {
    const upload = uploads.get(uploadId);
    if (!upload) return;

    // Create new controller
    const controller = new AbortController();
    uploadControllersRef.current.set(uploadId, controller);

    updateUpload(uploadId, { status: 'uploading' });

    // Fetch upload state from database
    const { data: uploadRecord } = await supabase
      .from('video_uploads')
      .select('*')
      .eq('id', uploadId)
      .single();

    if (!uploadRecord) return;

    // Continue from where it left off
    // This is simplified - in production, you'd reconstruct the file state
  }, [uploads, updateUpload]);

  const cancelUpload = useCallback(async (uploadId: string) => {
    const controller = uploadControllersRef.current.get(uploadId);
    if (controller) {
      controller.abort();
    }

    await supabase
      .from('video_uploads')
      .update({ status: 'cancelled' })
      .eq('id', uploadId);

    setUploads(prev => {
      const newMap = new Map(prev);
      newMap.delete(uploadId);
      return newMap;
    });
  }, []);

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const formatDuration = (bytes: number, uploadedBytes: number) => {
    if (uploadedBytes === 0) return '';
    const remaining = bytes - uploadedBytes;
    // Assume average speed of 5MB/s
    const speed = 5 * 1024 * 1024;
    const seconds = remaining / speed;
    if (seconds < 60) return `${Math.round(seconds)} soniya`;
    if (seconds < 3600) return `${Math.round(seconds / 60)} daqiqa`;
    return `${Math.round(seconds / 3600)} soat`;
  };

  return (
    <div className="space-y-4">
      {/* Drop zone */}
      <div
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onClick={() => fileInputRef.current?.click()}
        className={cn(
          "relative border-2 border-dashed rounded-2xl p-12 text-center cursor-pointer transition-all",
          isDragging
            ? "border-violet-500 bg-violet-50"
            : "border-gray-200 hover:border-violet-300 hover:bg-gray-50"
        )}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="video/*"
          multiple
          onChange={(e) => handleFiles(e.target.files)}
          className="hidden"
        />

        <div className="flex flex-col items-center gap-4">
          <div className={cn(
            "w-16 h-16 rounded-2xl flex items-center justify-center transition-all",
            isDragging ? "bg-violet-100" : "bg-gray-100"
          )}>
            <Upload className={isDragging ? "text-violet-500" : "text-gray-400"} size={32} />
          </div>
          <div>
            <p className="text-lg font-semibold text-gray-900 mb-1">
              Videolarni bu yerga tashlang
            </p>
            <p className="text-sm text-gray-500">
              Yoki faylni tanlash uchun bosing
            </p>
          </div>
          <p className="text-xs text-gray-400">
            MP4, MOV, AVI, MKV • Maksimal 50GB
          </p>
        </div>
      </div>

      {/* Upload list */}
      {uploads.size > 0 && (
        <div className="space-y-3">
          {Array.from(uploads.values()).map((upload) => (
            <div
              key={upload.uploadId}
              className="bg-white border border-gray-200 rounded-xl p-4"
            >
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-xl bg-violet-50 flex items-center justify-center flex-shrink-0">
                  <FileVideo className="text-violet-500" size={24} />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-2">
                    <p className="font-medium text-gray-900 truncate">{upload.fileName}</p>
                    <span className="text-sm text-gray-500">
                      {formatBytes(upload.uploadedBytes)} / {formatBytes(upload.fileSize)}
                    </span>
                  </div>

                  {/* Progress bar */}
                  <div className="h-2 bg-gray-100 rounded-full overflow-hidden mb-2">
                    <div
                      className={cn(
                        "h-full rounded-full transition-all",
                        upload.status === 'completed' ? "bg-emerald-500" :
                        upload.status === 'error' ? "bg-red-500" :
                        upload.status === 'processing' ? "bg-amber-500" :
                        "bg-violet-500"
                      )}
                      style={{ width: `${upload.progress}%` }}
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      {upload.status === 'uploading' && (
                        <>
                          <Loader2 className="animate-spin text-violet-500" size={16} />
                          <span className="text-sm text-gray-600">
                            {Math.round(upload.progress)}%
                            {formatDuration(upload.fileSize, upload.uploadedBytes) && ` • ${formatDuration(upload.fileSize, upload.uploadedBytes)} qoldi`}
                          </span>
                        </>
                      )}
                      {upload.status === 'paused' && (
                        <span className="text-sm text-amber-600">To'xtatilgan</span>
                      )}
                      {upload.status === 'processing' && (
                        <>
                          <Loader2 className="animate-spin text-amber-500" size={16} />
                          <span className="text-sm text-gray-600">Jarayonlanmoqda...</span>
                        </>
                      )}
                      {upload.status === 'completed' && (
                        <>
                          <CheckCircle2 className="text-emerald-500" size={16} />
                          <span className="text-sm text-emerald-600">Yuklanib bo'ldi</span>
                        </>
                      )}
                      {upload.status === 'error' && (
                        <>
                          <AlertCircle className="text-red-500" size={16} />
                          <span className="text-sm text-red-600">{upload.error || 'Xatolik'}</span>
                        </>
                      )}
                    </div>

                    {/* Controls */}
                    <div className="flex items-center gap-2">
                      {upload.status === 'uploading' && (
                        <button
                          onClick={() => pauseUpload(upload.uploadId)}
                          className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                        >
                          <Pause size={16} />
                        </button>
                      )}
                      {upload.status === 'paused' && (
                        <button
                          onClick={() => resumeUpload(upload.uploadId)}
                          className="p-2 text-violet-500 hover:bg-violet-50 rounded-lg transition-colors"
                        >
                          <Play size={16} />
                        </button>
                      )}
                      {upload.status !== 'completed' && upload.status !== 'processing' && (
                        <button
                          onClick={() => cancelUpload(upload.uploadId)}
                          className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                        >
                          <X size={16} />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

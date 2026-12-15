import React, { useRef, useState } from 'react';
import {
  X,
  Camera,
  Image as ImageIcon,
  Video,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  UploadCloud,
  RotateCcw,
  Pencil,
} from 'lucide-react';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db, cloudinaryConfig, isCloudinaryConfigured } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { compressImage, validateVideoFile, getFileFingerprint } from '../utils/mediaUtils';

export function UploadModal({ isOpen, onClose, eventSettings, onEditUsername }) {
  const { user, displayName, hasChosenName, isBlocked } = useAuth();
  const cameraInputRef = useRef(null);
  const galleryPhotoInputRef = useRef(null);
  const videoInputRef = useRef(null);

  const [selectedFile, setSelectedFile] = useState(null);
  const [mediaType, setMediaType] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [caption, setCaption] = useState('');
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  if (!isOpen) return null;

  const resetForm = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(null);
    setMediaType(null);
    setPreviewUrl('');
    setCaption('');
    setProgress(0);
    setError('');
    setSuccess(false);
  };

  const handleClose = () => {
    if (uploading) return;
    resetForm();
    onClose();
  };

  const handleFileChange = async (e, type) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setError('');
    setSuccess(false);

    try {
      if (type === 'photo') {
        if (!file.type.startsWith('image/')) {
          throw new Error('Selecione um arquivo de imagem válido (JPG, PNG, WEBP).');
        }
        if (file.size > 20 * 1024 * 1024) {
          throw new Error('A foto deve ter no máximo 20MB.');
        }
        const compressed = await compressImage(file);
        setSelectedFile(compressed);
        setMediaType('photo');
        setPreviewUrl(URL.createObjectURL(compressed));
      } else {
        if (!file.type.startsWith('video/')) {
          throw new Error('Selecione um arquivo de vídeo válido (MP4, MOV, WEBM).');
        }
        const maxSizeMB = eventSettings?.maxVideoSizeMB || 50;
        const maxDurationSec = eventSettings?.maxVideoDurationSec || 45;
        await validateVideoFile(file, maxSizeMB, maxDurationSec);
        setSelectedFile(file);
        setMediaType('video');
        setPreviewUrl(URL.createObjectURL(file));
      }
    } catch (err) {
      setError(err.message || 'Erro ao carregar arquivo.');
    }
  };

  const uploadToCloudinary = (file, onProgress) => {
    return new Promise((resolve, reject) => {
      if (!isCloudinaryConfigured) {
        reject(new Error('Armazenamento gratuito (Cloudinary) ainda não configurado na Vercel.'));
        return;
      }

      const url = `https://api.cloudinary.com/v1_1/${cloudinaryConfig.cloudName}/auto/upload`;
      const xhr = new XMLHttpRequest();
      const formData = new FormData();

      formData.append('file', file);
      formData.append('upload_preset', cloudinaryConfig.uploadPreset);
      formData.append('folder', 'leticia-15-anos');

      xhr.open('POST', url, true);

      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable) {
          const pct = Math.round((event.loaded / event.total) * 90) + 5;
          onProgress(Math.min(pct, 95));
        }
      };

      xhr.onload = () => {
        try {
          const response = JSON.parse(xhr.responseText);
          if (xhr.status >= 200 && xhr.status < 300 && response.secure_url) {
            resolve(response);
          } else {
            reject(
              new Error(
                response?.error?.message ||
                  'Erro no envio. Verifique se o Upload Preset do Cloudinary está como Unsigned.'
              )
            );
          }
        } catch {
          reject(new Error('Resposta inválida do servidor de mídia.'));
        }
      };

      xhr.onerror = () => reject(new Error('Sem conexão com a internet durante o envio.'));
      xhr.send(formData);
    });
  };

  const handlePublish = async () => {
    if (!selectedFile || !user) return;
    if (!hasChosenName) {
      if (onEditUsername) onEditUsername();
      return;
    }
    if (isBlocked) {
      setError('Sua conta está temporariamente suspensa para novas publicações.');
      return;
    }
    if (eventSettings?.galleryEnabled === false) {
      setError('O envio de novas publicações está pausado pelos organizadores no momento.');
      return;
    }

    const fingerprint = getFileFingerprint(selectedFile);
    const recentUploads = JSON.parse(sessionStorage.getItem('leticia_recent_uploads') || '[]');
    if (recentUploads.includes(fingerprint)) {
      setError('Você já enviou este mesmo arquivo recentemente.');
      return;
    }

    setUploading(true);
    setError('');
    setProgress(5);

    try {
      const cloudRes = await uploadToCloudinary(selectedFile, setProgress);
      const initialStatus = eventSettings?.approvalRequired ? 'pending' : 'approved';

      await addDoc(collection(db, 'publications'), {
        userId: user.uid,
        userName: displayName,
        userEmail: user.email || '',
        mediaUrl: cloudRes.secure_url,
        cloudinaryPublicId: cloudRes.public_id || '',
        mediaType,
        fileSize: cloudRes.bytes || selectedFile.size,
        caption: caption.trim(),
        status: initialStatus,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      sessionStorage.setItem(
        'leticia_recent_uploads',
        JSON.stringify([...recentUploads.slice(-15), fingerprint])
      );

      setProgress(100);
      setSuccess(true);
    } catch (err) {
      console.error('Erro no upload:', err);
      setError(
        err?.message ||
          'Falha na conexão ao enviar. Seu arquivo continua selecionado — toque em "Confirmar e Publicar Agora".'
      );
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4 animate-fade-in">
      <div className="relative w-full max-w-lg bg-gradient-to-b from-[#250f45] to-[#150729] text-white rounded-t-3xl sm:rounded-3xl border border-amber-300/25 shadow-2xl overflow-hidden max-h-[94vh] overflow-y-auto">
        <div className="flex items-center justify-between px-5 sm:px-6 pt-5 pb-3 border-b border-white/10">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-amber-300" />
            <h2 className="font-serif text-base sm:text-lg font-bold text-amber-200">
              Compartilhar Lembrança
            </h2>
          </div>
          <button
            onClick={handleClose}
            disabled={uploading}
            className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition disabled:opacity-40"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-5">
          <input
            ref={cameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={(e) => handleFileChange(e, 'photo')}
            className="hidden"
          />
          <input
            ref={galleryPhotoInputRef}
            type="file"
            accept="image/*"
            onChange={(e) => handleFileChange(e, 'photo')}
            className="hidden"
          />
          <input
            ref={videoInputRef}
            type="file"
            accept="video/mp4,video/quicktime,video/webm,video/*"
            onChange={(e) => handleFileChange(e, 'video')}
            className="hidden"
          />

          {/* Identificação do nome escolhido pelo usuário */}
          <div className="flex items-center justify-between gap-2 px-4 py-2.5 rounded-2xl bg-white/10 border border-amber-300/25 text-xs sm:text-sm">
            <span className="truncate text-purple-100">
              Postando como: <strong className="text-amber-300">{displayName}</strong>
            </span>
            {onEditUsername && !uploading && (
              <button
                type="button"
                onClick={onEditUsername}
                className="px-2.5 py-1 rounded-full bg-white/15 hover:bg-white/25 text-amber-200 text-xs font-semibold flex items-center gap-1 shrink-0 transition"
              >
                <Pencil className="w-3 h-3" />
                Alterar
              </button>
            )}
          </div>

          {error && (
            <div className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-red-500/20 border border-red-400/40 text-red-100 text-sm">
              <AlertCircle className="w-5 h-5 shrink-0 text-red-300 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {success ? (
            <div className="text-center py-6 space-y-4">
              <div className="w-16 h-16 rounded-full bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-9 h-9 text-emerald-300" />
              </div>
              <h3 className="font-serif text-xl font-bold text-amber-200">
                Sua lembrança foi enviada!
              </h3>
              <p className="text-sm text-purple-100/90 max-w-sm mx-auto">
                {eventSettings?.approvalRequired
                  ? 'Obrigado por fazer parte desse momento especial! Sua publicação aparecerá na galeria e no telão assim que for liberada.'
                  : 'Obrigado por fazer parte desse momento especial! Sua lembrança já está na galeria coletiva e aparecerá no telão da festa.'}
              </p>
              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <button
                  type="button"
                  onClick={resetForm}
                  className="flex-1 py-3.5 px-5 rounded-full bg-purple-600 hover:bg-purple-500 text-white font-semibold transition"
                >
                  Enviar outra foto/vídeo
                </button>
                <button
                  type="button"
                  onClick={handleClose}
                  className="flex-1 py-3.5 px-5 rounded-full bg-amber-400 text-purple-950 font-bold hover:brightness-105 transition"
                >
                  Ver na Galeria
                </button>
              </div>
            </div>
          ) : !selectedFile ? (
            <div className="space-y-3">
              <button
                type="button"
                onClick={() => cameraInputRef.current?.click()}
                className="w-full p-4 rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 text-purple-950 font-bold flex items-center justify-center gap-3 shadow-lg shadow-amber-500/20 active:scale-[0.99] transition"
              >
                <Camera className="w-6 h-6" />
                <span className="text-base">Tirar Foto Agora (Câmera)</span>
              </button>

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => galleryPhotoInputRef.current?.click()}
                  className="p-4 rounded-2xl bg-purple-600/40 hover:bg-purple-600/60 border border-purple-400/30 flex flex-col items-center justify-center gap-2 transition active:scale-[0.98]"
                >
                  <ImageIcon className="w-7 h-7 text-pink-300" />
                  <span className="text-sm font-semibold">Foto da Galeria</span>
                </button>

                <button
                  type="button"
                  onClick={() => videoInputRef.current?.click()}
                  className="p-4 rounded-2xl bg-purple-600/40 hover:bg-purple-600/60 border border-purple-400/30 flex flex-col items-center justify-center gap-2 transition active:scale-[0.98]"
                >
                  <Video className="w-7 h-7 text-amber-300" />
                  <span className="text-sm font-semibold">Vídeo da Galeria</span>
                </button>
              </div>

              <p className="text-[11px] text-center text-purple-300/75 pt-1">
                Formatos aceitos: JPG, PNG, WEBP, MP4 e MOV • Vídeos até{' '}
                {eventSettings?.maxVideoDurationSec || 45}s ({eventSettings?.maxVideoSizeMB || 50}MB).
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="relative flex justify-center">
                {mediaType === 'photo' ? (
                  <img
                    src={previewUrl}
                    alt="Prévia"
                    className="block max-w-full max-h-72 w-auto h-auto object-contain rounded-2xl border-2 border-amber-300/30 shadow-lg"
                  />
                ) : (
                  <video
                    src={previewUrl}
                    controls
                    playsInline
                    className="block max-w-full max-h-72 w-auto h-auto object-contain rounded-2xl border-2 border-amber-300/30 shadow-lg"
                  />
                )}
                {!uploading && (
                  <button
                    type="button"
                    onClick={resetForm}
                    className="absolute top-2.5 right-2.5 px-3 py-1.5 rounded-full bg-purple-950/85 text-white text-xs font-medium flex items-center gap-1.5 hover:bg-purple-900 border border-white/15"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Trocar
                  </button>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-purple-200 mb-1.5">
                  Legenda ou recado para a Letícia (opcional)
                </label>
                <input
                  type="text"
                  maxLength={140}
                  disabled={uploading}
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  placeholder="Ex: Parabéns Letícia! Noite inesquecível ✨"
                  className="w-full px-4 py-3 rounded-2xl bg-white/10 border border-white/20 text-white placeholder-purple-300/60 focus:outline-none focus:border-amber-300"
                />
              </div>

              {uploading && (
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs text-amber-200 font-medium">
                    <span>Enviando para o telão...</span>
                    <span>{progress}%</span>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-white/15 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-amber-400 to-pink-400 transition-all duration-300"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                </div>
              )}

              <button
                type="button"
                disabled={uploading}
                onClick={handlePublish}
                className="w-full py-3.5 rounded-full bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 text-purple-950 font-bold flex items-center justify-center gap-2 shadow-lg shadow-amber-500/25 hover:brightness-105 active:scale-[0.99] transition disabled:opacity-60"
              >
                <UploadCloud className="w-5 h-5" />
                <span>{uploading ? 'Publicando...' : 'Confirmar e Publicar Agora'}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

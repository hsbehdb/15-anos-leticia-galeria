import React, { useEffect, useState } from 'react';
import {
  Plus,
  Tv,
  LogOut,
  Shield,
  Sparkles,
  ChevronDown,
  ChevronUp,
  X,
  Share2,
  Trash2,
  KeyRound,
  AlertTriangle,
  CheckCircle2,
  Pencil,
  Camera,
  Film,
  Instagram,
  UserCheck,
} from 'lucide-react';
import {
  collection,
  query,
  orderBy,
  limit,
  onSnapshot,
  doc,
  deleteDoc,
  getCountFromServer,
} from 'firebase/firestore';
import { db, isFirebaseConfigured, isCloudinaryConfigured } from './firebase';
import { AuthProvider, useAuth } from './context/AuthContext';
import { EnchantedBackground, EventTitleLogo } from './components/EnchantedArtwork';
import { MediaThumb } from './components/MediaThumb';
import { AuthModal } from './components/AuthModal';
import { UploadModal } from './components/UploadModal';
import { UsernameModal } from './components/UsernameModal';
import { TelaoMode } from './components/TelaoMode';
import { AdminPanel } from './components/AdminPanel';
import {
  getDisplayImageUrl,
  getOptimizedVideoUrl,
  normalizeInstagramHandle,
} from './utils/mediaUtils';

const INITIAL_PAGE_SIZE = 36;
const TELAO_LIMIT = 120;
const ADMIN_INITIAL_LIMIT = 100;

function MainPlatform() {
  const {
    user,
    loading,
    isAdmin,
    hasChosenName,
    needsUsername,
    displayName,
    loginWithEmail,
    loginWithGoogle,
    logout,
    elevateToAdminWithCode,
  } = useAuth();

  const [publications, setPublications] = useState([]);
  const [totalPubCount, setTotalPubCount] = useState(null);
  const [displayLimit, setDisplayLimit] = useState(INITIAL_PAGE_SIZE);
  const [adminLoadAll, setAdminLoadAll] = useState(false);
  const [loadingAllPubs, setLoadingAllPubs] = useState(false);

  const [usersList, setUsersList] = useState([]);
  const [adminLogs, setAdminLogs] = useState([]);
  const [eventSettings, setEventSettings] = useState({
    eventName: 'Meus 15 Anos — Letícia',
    galleryEnabled: true,
    approvalRequired: false,
    slideshowInterval: 6,
    slideshowMode: 'alternating',
    instagramProfile: 'leticia15anos',
    maxVideoSizeMB: 25,
    maxVideoDurationSec: 20,
  });

  const [mediaFilter, setMediaFilter] = useState('all');
  const [viewMode, setViewMode] = useState(() =>
    window.location.hash === '#telao' ? 'telao' : 'gallery'
  );

  const [quickEmail, setQuickEmail] = useState('');
  const [quickPassword, setQuickPassword] = useState('');
  const [quickError, setQuickError] = useState('');
  const [quickBusy, setQuickBusy] = useState(false);

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState('login');
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [editUsernameOpen, setEditUsernameOpen] = useState(false);
  const [lightboxItem, setLightboxItem] = useState(null);
  const [lightboxRawVideo, setLightboxRawVideo] = useState(false);
  const [showMobileSteps, setShowMobileSteps] = useState(false);
  const [showDesktopSteps, setShowDesktopSteps] = useState(false);
  const [showAdminCodeModal, setShowAdminCodeModal] = useState(false);
  const [adminCodeInput, setAdminCodeInput] = useState('');
  const [toastMsg, setToastMsg] = useState('');

  const notify = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 3500);
  };

  // Calcula limite ativo conforme tela: mantém baixo na galeria para economizar leituras no Firestore
  const activeQueryLimit =
    viewMode === 'telao'
      ? Math.max(displayLimit, TELAO_LIMIT)
      : viewMode === 'admin'
      ? adminLoadAll
        ? 2500
        : Math.max(displayLimit, ADMIN_INITIAL_LIMIT)
      : displayLimit;

  useEffect(() => {
    setLightboxRawVideo(false);
  }, [lightboxItem?.id]);

  // Busca contagem total aproximada com custo baixíssimo (~1-2 leituras via aggregation query)
  useEffect(() => {
    if (!isFirebaseConfigured || !db) return;
    getCountFromServer(collection(db, 'publications'))
      .then((snap) => setTotalPubCount(snap.data().count))
      .catch(() => {});
  }, [publications.length]);

  useEffect(() => {
    if (!isFirebaseConfigured || !db) return;

    const qPubs = query(
      collection(db, 'publications'),
      orderBy('createdAt', 'desc'),
      limit(activeQueryLimit)
    );
    const unsubPubs = onSnapshot(qPubs, (snap) => {
      setPublications(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      setLoadingAllPubs(false);
    });

    const unsubSettings = onSnapshot(doc(db, 'event_settings', 'main'), (snap) => {
      if (snap.exists()) {
        setEventSettings((prev) => ({ ...prev, ...snap.data() }));
      }
    });

    return () => {
      unsubPubs();
      unsubSettings();
    };
  }, [activeQueryLimit]);

  useEffect(() => {
    if (!isFirebaseConfigured || !db || !isAdmin || viewMode !== 'admin') return;

    const unsubUsers = onSnapshot(collection(db, 'users'), (snap) => {
      setUsersList(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });

    const qLogs = query(collection(db, 'admin_logs'), orderBy('createdAt', 'desc'), limit(50));
    const unsubLogs = onSnapshot(qLogs, (snap) => {
      setAdminLogs(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });

    return () => {
      unsubUsers();
      unsubLogs();
    };
  }, [isAdmin, viewMode]);

  if (!isFirebaseConfigured || !isCloudinaryConfigured) {
    return (
      <div className="min-h-screen bg-[#17092b] text-white flex items-center justify-center p-6">
        <div className="max-w-lg w-full bg-white/10 backdrop-blur-md border border-amber-300/30 rounded-3xl p-8 space-y-5 text-center">
          <AlertTriangle className="w-12 h-12 text-amber-300 mx-auto" />
          <EventTitleLogo compact />
          <h2 className="text-xl font-bold text-amber-200">
            Falta apenas conectar as chaves gratuitas na Vercel!
          </h2>
          <div className="text-left space-y-2.5 bg-black/30 p-4 rounded-2xl text-sm">
            <p className="flex items-center gap-2">
              {isFirebaseConfigured ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
              ) : (
                <AlertTriangle className="w-5 h-5 text-amber-300 shrink-0" />
              )}
              <span>
                <strong>Firebase (Login + Banco):</strong>{' '}
                {isFirebaseConfigured ? 'Conectado!' : 'Faltam variáveis VITE_FIREBASE_*'}
              </span>
            </p>
            <p className="flex items-center gap-2">
              {isCloudinaryConfigured ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
              ) : (
                <AlertTriangle className="w-5 h-5 text-amber-300 shrink-0" />
              )}
              <span>
                <strong>Cloudinary (Fotos/Vídeos):</strong>{' '}
                {isCloudinaryConfigured ? 'Conectado!' : 'Faltam variáveis VITE_CLOUDINARY_*'}
              </span>
            </p>
          </div>
        </div>
      </div>
    );
  }

  const handleQuickLogin = async (e) => {
    e.preventDefault();
    setQuickError('');
    if (!quickEmail.trim() || !quickPassword) {
      setAuthModalMode('login');
      setAuthModalOpen(true);
      return;
    }
    try {
      setQuickBusy(true);
      await loginWithEmail(quickEmail, quickPassword, true);
      setQuickEmail('');
      setQuickPassword('');
    } catch {
      setQuickError('E-mail ou senha inválidos. Clique em "Criar conta" se for seu primeiro acesso.');
    } finally {
      setQuickBusy(false);
    }
  };

  const handleOpenUpload = () => {
    if (!user) {
      setAuthModalMode('login');
      setAuthModalOpen(true);
      return;
    }
    if (!hasChosenName) {
      setEditUsernameOpen(true);
      return;
    }
    setUploadModalOpen(true);
  };

  const handleDeletePublication = async (pub) => {
    const canDelete = isAdmin || (user && pub.userId === user.uid);
    if (!canDelete) return;
    if (!window.confirm('Deseja realmente excluir esta lembrança?')) return;

    try {
      await deleteDoc(doc(db, 'publications', pub.id));
      notify('Publicação removida.');
    } catch {
      notify('Não foi possível excluir agora.');
    }
  };

  const handleShareInstagram = async (pub) => {
    const igHandle = normalizeInstagramHandle(eventSettings?.instagramProfile);
    const shareText = `${pub.caption ? pub.caption + ' — ' : ''}Registro por ${pub.userName} nos 15 Anos da Letícia! ✨ #15AnosDaLeticia @${igHandle}`;

    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(shareText);
      }

      if (navigator.share && navigator.canShare) {
        const shareSourceUrl =
          pub.mediaType === 'photo'
            ? getDisplayImageUrl(pub.mediaUrl)
            : getOptimizedVideoUrl(pub.mediaUrl, 720);
        const response = await fetch(shareSourceUrl);
        const blob = await response.blob();
        const ext = pub.mediaType === 'video' ? 'mp4' : 'jpg';
        const file = new File([blob], `leticia-15-anos.${ext}`, { type: blob.type });

        if (navigator.canShare({ files: [file] })) {
          await navigator.share({
            files: [file],
            title: 'Meus 15 Anos — Letícia',
            text: shareText,
          });
          return;
        }
      }

      const a = document.createElement('a');
      a.href = pub.mediaType === 'photo' ? getDisplayImageUrl(pub.mediaUrl) : pub.mediaUrl;
      a.download = `leticia-15-${pub.userName || 'lembranca'}`;
      a.target = '_blank';
      a.click();

      notify(`Mídia baixada e legenda copiada! Abrindo @${igHandle}...`);
      window.open(`https://www.instagram.com/${igHandle}/`, '_blank');
    } catch {
      notify('Legenda copiada! Baixe a foto e publique no Instagram.');
    }
  };

  const handleActivateAdminCode = async (e) => {
    e.preventDefault();
    try {
      await elevateToAdminWithCode(adminCodeInput);
      setShowAdminCodeModal(false);
      setAdminCodeInput('');
      notify('Acesso Administrativo ativado!');
    } catch (err) {
      alert(err.message);
    }
  };

  if (viewMode === 'telao') {
    return (
      <TelaoMode
        publications={publications}
        eventSettings={eventSettings}
        onExit={() => {
          window.location.hash = '';
          setViewMode('gallery');
        }}
      />
    );
  }

  const hasMorePubs =
    typeof totalPubCount === 'number'
      ? totalPubCount > publications.length
      : publications.length >= activeQueryLimit;

  if (viewMode === 'admin' && isAdmin) {
    return (
      <AdminPanel
        publications={publications}
        totalPubCount={totalPubCount}
        hasMorePubs={hasMorePubs}
        loadingAllPubs={loadingAllPubs}
        onLoadAllPubs={() => {
          setLoadingAllPubs(true);
          setAdminLoadAll(true);
        }}
        usersList={usersList}
        adminLogs={adminLogs}
        eventSettings={eventSettings}
        onClose={() => setViewMode('gallery')}
        onOpenTelao={() => setViewMode('telao')}
        onShareInstagram={handleShareInstagram}
      />
    );
  }

  const galleryItems = publications.filter((item) => {
    if (!isAdmin && item.status !== 'approved') return false;
    if (isAdmin && item.status === 'hidden') return false;
    if (mediaFilter === 'photo' && item.mediaType !== 'photo') return false;
    if (mediaFilter === 'video' && item.mediaType !== 'video') return false;
    return true;
  });

  const activeLightboxVideoUrl =
    lightboxItem?.mediaType === 'video'
      ? lightboxRawVideo
        ? lightboxItem.mediaUrl
        : getOptimizedVideoUrl(lightboxItem.mediaUrl, 720)
      : '';

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-gradient-to-br from-[#fcf9ff] via-[#f6efff] to-[#fef8f2] text-slate-900 overflow-x-hidden">
      {/* CABEÇALHO MOBILE COMPACTO E ENCANTADO (< 1024px) */}
      <header className="lg:hidden relative text-white overflow-hidden shadow-[0_12px_35px_rgba(33,13,61,0.35)] rounded-b-[32px]">
        <EnchantedBackground customCover={eventSettings?.eventCover} />

        <div className="relative z-10 px-4 pt-5 pb-5 space-y-4">
          {!loading && !user ? (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2.5">
                <button
                  onClick={() => {
                    setAuthModalMode('login');
                    setAuthModalOpen(true);
                  }}
                  className="flex-1 py-2.5 px-4 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/25 text-white font-semibold text-xs sm:text-sm btn-magic-shimmer"
                >
                  Entrar
                </button>
                <button
                  onClick={() => {
                    setAuthModalMode('register');
                    setAuthModalOpen(true);
                  }}
                  className="flex-1 py-2.5 px-4 rounded-full btn-royal-gold font-bold text-xs sm:text-sm shadow-lg"
                >
                  Criar Conta
                </button>
              </div>
              <button
                onClick={loginWithGoogle}
                className="w-full py-2.5 px-4 rounded-full bg-white/95 hover:bg-white text-slate-900 font-semibold text-xs flex items-center justify-center gap-2 shadow-md btn-magic-shimmer"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                <span>Entrar rapidamente com Google</span>
              </button>
            </div>
          ) : (
            user && (
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEditUsernameOpen(true)}
                    title="Toque para colocar ou alterar seu nome completo"
                    className="flex-1 py-2.5 px-4 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-md border border-amber-300/35 text-amber-100 font-semibold text-xs sm:text-sm truncate flex items-center justify-center gap-2 shadow transition"
                  >
                    <UserCheck className="w-4 h-4 text-amber-300 shrink-0" />
                    <span className="truncate">{displayName}</span>
                    <Pencil className="w-3.5 h-3.5 text-amber-300/85 shrink-0" />
                  </button>
                  <button
                    onClick={logout}
                    className="p-2.5 rounded-full bg-white/15 hover:bg-red-500/30 border border-white/20 text-white shrink-0 transition"
                    title="Sair"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                </div>

                {isAdmin && (
                  <button
                    onClick={() => setViewMode('admin')}
                    className="w-full py-2.5 px-4 rounded-full btn-royal-gold font-bold text-xs sm:text-sm shadow flex items-center justify-center gap-1.5"
                  >
                    <Shield className="w-4 h-4" />
                    Painel Administrativo
                  </button>
                )}
              </div>
            )
          )}

          <div className="py-1">
            <EventTitleLogo />
          </div>

          <div className="flex items-center justify-center gap-3">
            <button
              onClick={() => setMediaFilter(mediaFilter === 'photo' ? 'all' : 'photo')}
              className={`flex-1 max-w-[145px] py-2.5 px-4 rounded-full font-semibold text-xs sm:text-sm flex items-center justify-center gap-1.5 btn-magic-shimmer ${
                mediaFilter === 'photo'
                  ? 'btn-royal-gold font-bold shadow-lg'
                  : 'bg-purple-500/35 hover:bg-purple-500/50 text-white border border-purple-300/35 backdrop-blur-md'
              }`}
            >
              <Camera className="w-3.5 h-3.5" />
              <span>Fotos</span>
            </button>
            <button
              onClick={() => setMediaFilter(mediaFilter === 'video' ? 'all' : 'video')}
              className={`flex-1 max-w-[145px] py-2.5 px-4 rounded-full font-semibold text-xs sm:text-sm flex items-center justify-center gap-1.5 btn-magic-shimmer ${
                mediaFilter === 'video'
                  ? 'btn-royal-gold font-bold shadow-lg'
                  : 'bg-purple-500/35 hover:bg-purple-500/50 text-white border border-purple-300/35 backdrop-blur-md'
              }`}
            >
              <Film className="w-3.5 h-3.5" />
              <span>Vídeos</span>
            </button>
          </div>

          <div>
            <button
              onClick={() => setShowMobileSteps(!showMobileSteps)}
              className="w-full py-1.5 px-3 rounded-full bg-white/10 hover:bg-white/15 border border-white/15 text-amber-200 text-[11px] font-medium flex items-center justify-center gap-1.5 transition"
            >
              <span>Como participar (4 passos)</span>
              {showMobileSteps ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </button>
            {showMobileSteps && (
              <div className="mt-2 p-3.5 rounded-2xl bg-black/35 backdrop-blur-md border border-amber-300/25 text-xs text-purple-100 space-y-1 animate-fade-in">
                <p>1. Entre e coloque seu nome completo.</p>
                <p>2. Tire uma foto ou escolha uma imagem da galeria.</p>
                <p>3. Publique sua lembrança no botão + abaixo.</p>
                <p>4. Veja sua foto aparecer na galeria coletiva e no telão!</p>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* PAINEL ESQUERDO DESKTOP (lg+) */}
      <aside className="hidden lg:flex lg:w-[350px] xl:w-[390px] lg:h-screen lg:sticky lg:top-0 relative text-white flex-col justify-between p-6 overflow-y-auto shrink-0 shadow-[10px_0_40px_rgba(33,13,61,0.22)]">
        <EnchantedBackground customCover={eventSettings?.eventCover} />

        <div className="relative z-10 space-y-3">
          {!loading && !user ? (
            <form onSubmit={handleQuickLogin} className="space-y-2.5">
              <input
                type="email"
                value={quickEmail}
                onChange={(e) => setQuickEmail(e.target.value)}
                placeholder="Seu e-mail"
                className="w-full py-2.5 px-5 rounded-full bg-white/15 backdrop-blur-md border border-white/25 text-white placeholder-purple-200/75 text-center font-medium shadow-inner focus:outline-none focus:border-amber-300 focus:ring-2 focus:ring-amber-300/40 transition"
              />
              <input
                type="password"
                value={quickPassword}
                onChange={(e) => setQuickPassword(e.target.value)}
                placeholder="Sua senha"
                className="w-full py-2.5 px-5 rounded-full bg-white/15 backdrop-blur-md border border-white/25 text-white placeholder-purple-200/75 text-center font-medium shadow-inner focus:outline-none focus:border-amber-300 focus:ring-2 focus:ring-amber-300/40 transition"
              />
              {quickError && (
                <p className="text-[11px] text-amber-200 bg-red-900/65 border border-red-400/30 px-3 py-1.5 rounded-xl text-center">
                  {quickError}
                </p>
              )}
              <button
                type="submit"
                disabled={quickBusy}
                className="w-full py-2.5 rounded-full btn-royal-gold font-bold text-xs uppercase tracking-wider shadow-lg"
              >
                {quickBusy ? 'Entrando...' : 'Entrar'}
              </button>
              <div className="flex items-center justify-between gap-2 pt-0.5">
                <button
                  type="button"
                  onClick={loginWithGoogle}
                  className="flex-1 py-2 px-3 rounded-full bg-white/95 hover:bg-white text-slate-900 text-xs font-semibold shadow btn-magic-shimmer"
                >
                  Entrar com Google
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthModalMode('register');
                    setAuthModalOpen(true);
                  }}
                  className="py-2 px-3.5 rounded-full bg-white/10 hover:bg-white/20 border border-amber-300/35 text-amber-200 font-semibold text-xs transition"
                >
                  Criar conta
                </button>
              </div>
            </form>
          ) : (
            <div className="space-y-2.5">
              <div className="relative flex items-center">
                <button
                  type="button"
                  onClick={() => setEditUsernameOpen(true)}
                  title="Clique para colocar ou alterar seu nome completo"
                  className="w-full py-2.5 pl-4 pr-12 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-md border border-amber-300/35 text-amber-100 text-center font-semibold text-sm shadow truncate cursor-pointer flex items-center justify-center gap-2 transition"
                >
                  <UserCheck className="w-4 h-4 text-amber-300 shrink-0" />
                  <span className="truncate">{displayName}</span>
                  <Pencil className="w-3.5 h-3.5 text-amber-300/80 shrink-0" />
                </button>
                <button
                  onClick={logout}
                  title="Sair da conta"
                  className="absolute right-1.5 p-2 rounded-full bg-white/10 hover:bg-red-500/35 text-white transition"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>

              {isAdmin && (
                <button
                  onClick={() => setViewMode('admin')}
                  className="w-full py-2.5 px-5 rounded-full btn-royal-gold font-bold text-sm shadow-lg flex items-center justify-center gap-2"
                >
                  <Shield className="w-4 h-4" />
                  Painel Administrativo
                </button>
              )}

              <div className="grid grid-cols-2 gap-2.5 pt-0.5">
                <button
                  onClick={() => setMediaFilter(mediaFilter === 'photo' ? 'all' : 'photo')}
                  className={`py-2.5 px-4 rounded-full text-center font-semibold text-sm flex items-center justify-center gap-1.5 btn-magic-shimmer ${
                    mediaFilter === 'photo'
                      ? 'btn-royal-gold font-bold shadow-lg'
                      : 'bg-purple-500/35 hover:bg-purple-500/50 text-white border border-purple-300/35 backdrop-blur-md'
                  }`}
                >
                  <Camera className="w-4 h-4" />
                  <span>Fotos</span>
                </button>
                <button
                  onClick={() => setMediaFilter(mediaFilter === 'video' ? 'all' : 'video')}
                  className={`py-2.5 px-4 rounded-full text-center font-semibold text-sm flex items-center justify-center gap-1.5 btn-magic-shimmer ${
                    mediaFilter === 'video'
                      ? 'btn-royal-gold font-bold shadow-lg'
                      : 'bg-purple-500/35 hover:bg-purple-500/50 text-white border border-purple-300/35 backdrop-blur-md'
                  }`}
                >
                  <Film className="w-4 h-4" />
                  <span>Vídeos</span>
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="relative z-10 my-auto py-8 space-y-6 text-center">
          <EventTitleLogo />

          <div>
            <button
              type="button"
              onClick={() => setShowDesktopSteps(!showDesktopSteps)}
              className="mx-auto px-4 py-1.5 rounded-full bg-white/10 hover:bg-white/20 border border-amber-300/25 text-amber-200 text-xs font-medium inline-flex items-center gap-1.5 transition"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Como participar</span>
              {showDesktopSteps ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </button>
            {showDesktopSteps && (
              <div className="mt-2.5 bg-black/30 backdrop-blur-md border border-amber-300/25 rounded-2xl p-3.5 text-left text-xs text-purple-100/95 space-y-1 animate-fade-in">
                <p>1. Entre e coloque seu nome completo.</p>
                <p>2. Tire uma foto ou escolha uma imagem da galeria.</p>
                <p>3. Publique sua lembrança no botão + abaixo.</p>
                <p>4. Veja sua foto aparecer na galeria coletiva e no telão!</p>
              </div>
            )}
          </div>
        </div>

        <div className="relative z-10 flex flex-col items-center gap-2 pt-2">
          <button
            onClick={handleOpenUpload}
            title="Publicar foto ou vídeo"
            className="w-16 h-16 rounded-full btn-royal-gold flex items-center justify-center animate-pulse-glow"
          >
            <Plus className="w-8 h-8 stroke-[2.75]" />
          </button>
          <span className="text-xs text-amber-200/95 font-semibold tracking-wide">
            {user ? 'Publicar foto ou vídeo' : 'Entre para publicar'}
          </span>
        </div>
      </aside>

      {/* GALERIA COLETIVA PEROLADA EM TEMPO REAL */}
      <main className="flex-1 min-h-screen flex flex-col min-w-0">
        <div className="sticky top-0 z-20 bg-white/75 backdrop-blur-xl border-b border-purple-200/50 px-3.5 sm:px-8 py-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="inline-block w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse shrink-0 shadow-[0_0_8px_#10b981]" />
            <span className="text-xs sm:text-sm font-bold text-purple-950 truncate">
              {mediaFilter === 'all' &&
                `Galeria ao Vivo (${
                  typeof totalPubCount === 'number' ? totalPubCount : galleryItems.length
                })`}
              {mediaFilter === 'photo' && `Fotos carregadas (${galleryItems.length})`}
              {mediaFilter === 'video' && `Vídeos carregados (${galleryItems.length})`}
            </span>
            {mediaFilter !== 'all' && (
              <button
                onClick={() => setMediaFilter('all')}
                className="text-xs text-purple-700 font-bold hover:underline ml-1 shrink-0"
              >
                Ver tudo
              </button>
            )}
          </div>

          <button
            onClick={() => setViewMode('telao')}
            className="px-4 py-2 rounded-full bg-gradient-to-r from-[#28104a] to-[#461c80] hover:from-[#341561] hover:to-[#56239c] text-amber-300 border border-amber-300/35 text-xs font-bold flex items-center gap-1.5 shadow-md btn-magic-shimmer shrink-0"
          >
            <Tv className="w-3.5 h-3.5" />
            Modo Telão
          </button>
        </div>

        <div className="flex-1 p-3.5 sm:p-8 pb-28 lg:pb-10 space-y-6">
          {galleryItems.length === 0 ? (
            <div className="max-w-md mx-auto text-center py-16 px-6 bg-white/80 backdrop-blur-md rounded-[32px] border border-purple-200/60 shadow-xl space-y-4 animate-fade-in">
              <div className="w-16 h-16 rounded-full bg-gradient-to-tr from-purple-100 via-pink-100 to-amber-100 text-purple-700 flex items-center justify-center mx-auto animate-float-slow shadow-inner">
                <Sparkles className="w-8 h-8 text-amber-500" />
              </div>
              <h2 className="font-serif text-xl font-bold text-purple-950">
                {hasMorePubs && mediaFilter !== 'all'
                  ? 'Nenhum item nos registros mais recentes'
                  : 'A galeria mágica está pronta!'}
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                {hasMorePubs && mediaFilter !== 'all'
                  ? 'Toque no botão abaixo para carregar publicações mais antigas.'
                  : `Ainda não há ${
                      mediaFilter === 'video' ? 'vídeos' : 'publicações'
                    } nesta seção. Seja o primeiro convidado a registrar um momento especial da Letícia!`}
              </p>
              {hasMorePubs && mediaFilter !== 'all' ? (
                <button
                  onClick={() => setDisplayLimit((prev) => prev + INITIAL_PAGE_SIZE)}
                  className="px-7 py-3.5 rounded-full btn-royal-gold font-bold text-sm shadow-lg"
                >
                  Carregar mais antigas (+{INITIAL_PAGE_SIZE})
                </button>
              ) : (
                <button
                  onClick={handleOpenUpload}
                  className="px-7 py-3.5 rounded-full btn-royal-gold font-bold text-sm shadow-lg"
                >
                  + Publicar Primeira Lembrança
                </button>
              )}
            </div>
          ) : (
            <>
              <div className="columns-2 sm:columns-2 md:columns-3 xl:columns-4 gap-3.5 sm:gap-6 space-y-3.5 sm:space-y-6 max-w-6xl mx-auto">
                {galleryItems.map((item) => {
                  const isOwner = user && item.userId === user.uid;
                  return (
                    <article
                      key={item.id}
                      className="break-inside-avoid flex flex-col gap-2.5 animate-fade-in group"
                    >
                      <div
                        onClick={() => setLightboxItem(item)}
                        className="relative rounded-[22px] sm:rounded-[28px] overflow-hidden bg-white shadow-[0_10px_28px_-10px_rgba(88,28,135,0.2)] group-hover:shadow-[0_18px_38px_-10px_rgba(168,85,247,0.34)] border-2 border-white group-hover:border-amber-300/80 cursor-pointer transition-all duration-300"
                      >
                        <MediaThumb
                          item={item}
                          className="w-full h-auto block group-hover:scale-[1.03] transition duration-500"
                        />

                        {!isAdmin && isOwner && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeletePublication(item);
                            }}
                            title="Excluir minha foto"
                            className="absolute top-2.5 right-2.5 w-7 h-7 rounded-full bg-purple-950/75 hover:bg-rose-600 text-white flex items-center justify-center shadow backdrop-blur-sm transition"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        )}
                      </div>

                      {isAdmin ? (
                        <div className="space-y-1.5">
                          <p className="text-[11px] font-bold text-purple-950/85 text-center truncate px-2">
                            ✦ {item.userName || 'Convidado'}
                          </p>
                          <div className="grid grid-cols-2 gap-1.5 sm:gap-2">
                            <button
                              type="button"
                              onClick={() => handleShareInstagram(item)}
                              className="py-2 px-2.5 rounded-full bg-gradient-to-r from-purple-600 via-pink-600 to-amber-500 text-white font-bold text-xs flex items-center justify-center gap-1 shadow-sm btn-magic-shimmer"
                            >
                              <Instagram className="w-3.5 h-3.5" />
                              <span>Postar</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeletePublication(item)}
                              className="py-2 px-2.5 rounded-full bg-rose-100 hover:bg-rose-600 text-rose-700 hover:text-white font-bold text-xs flex items-center justify-center gap-1 transition"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Excluir</span>
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="py-2 px-3.5 rounded-2xl bg-white/90 backdrop-blur-sm border border-purple-200/75 shadow-sm text-center">
                          <p className="text-purple-950 text-xs sm:text-sm font-bold leading-tight truncate">
                            ✦ {item.userName || 'Convidado'}
                          </p>
                          {item.caption && (
                            <p className="text-[11px] text-slate-600 mt-0.5 line-clamp-2 leading-snug">
                              “{item.caption}”
                            </p>
                          )}
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>

              {hasMorePubs && (
                <div className="text-center pt-4">
                  <button
                    type="button"
                    onClick={() => setDisplayLimit((prev) => prev + INITIAL_PAGE_SIZE)}
                    className="px-7 py-3 rounded-full bg-purple-950 hover:bg-purple-900 text-amber-300 border border-amber-300/35 font-bold text-xs sm:text-sm shadow-lg btn-magic-shimmer"
                  >
                    Carregar mais lembranças (+{INITIAL_PAGE_SIZE})
                  </button>
                  {typeof totalPubCount === 'number' && (
                    <p className="text-[11px] text-purple-900/65 mt-2">
                      Mostrando {publications.length} de {totalPubCount} registros
                    </p>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </main>

      {/* BARRA INFERIOR MOBILE (< 1024px) */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-[#1c0b36]/95 backdrop-blur-xl border-t border-amber-300/25 px-3 pt-2 safe-pb flex items-center justify-around text-white shadow-[0_-8px_30px_rgba(20,8,38,0.45)]">
        <button
          onClick={() => setMediaFilter('all')}
          className={`flex flex-col items-center gap-0.5 text-[11px] font-semibold min-w-[58px] transition ${
            mediaFilter === 'all' ? 'text-amber-300 scale-105' : 'text-purple-200'
          }`}
        >
          <Sparkles className="w-5 h-5" />
          <span>Galeria</span>
        </button>

        <button
          onClick={handleOpenUpload}
          className="-mt-7 w-14 h-14 rounded-full btn-royal-gold flex items-center justify-center border-4 border-[#1c0b36] animate-pulse-glow shrink-0"
          aria-label="Publicar foto ou vídeo"
        >
          <Plus className="w-7 h-7 stroke-[2.75]" />
        </button>

        {isAdmin ? (
          <button
            onClick={() => setViewMode('admin')}
            className="flex flex-col items-center gap-0.5 text-[11px] font-semibold text-amber-300 min-w-[58px]"
          >
            <Shield className="w-5 h-5" />
            <span>Painel ADM</span>
          </button>
        ) : (
          <button
            onClick={() => setViewMode('telao')}
            className="flex flex-col items-center gap-0.5 text-[11px] font-semibold text-purple-200 hover:text-amber-300 min-w-[58px] transition"
          >
            <Tv className="w-5 h-5" />
            <span>Telão</span>
          </button>
        )}
      </nav>

      {toastMsg && (
        <div className="fixed top-4 right-4 left-4 sm:left-auto sm:right-5 z-50 bg-purple-950 text-amber-200 border border-amber-400/45 px-5 py-3 rounded-full shadow-2xl text-xs sm:text-sm font-semibold text-center animate-fade-in">
          ✦ {toastMsg}
        </div>
      )}

      {/* Lightbox ampliado com vídeo otimizado 720p e foto 1600px */}
      {lightboxItem && (
        <div
          onClick={() => setLightboxItem(null)}
          className="fixed inset-0 z-50 bg-[#140826]/92 backdrop-blur-md flex flex-col items-center justify-center p-4 animate-scale-in"
        >
          <button
            onClick={() => setLightboxItem(null)}
            className="absolute top-4 right-4 p-2.5 rounded-full bg-white/15 hover:bg-white/25 text-white transition"
          >
            <X className="w-6 h-6" />
          </button>

          <div
            onClick={(e) => e.stopPropagation()}
            className="max-w-4xl w-full flex flex-col items-center gap-4"
          >
            {lightboxItem.mediaType === 'video' ? (
              <video
                src={activeLightboxVideoUrl}
                controls
                autoPlay
                playsInline
                onError={() => {
                  if (!lightboxRawVideo) setLightboxRawVideo(true);
                }}
                className="block max-w-[92vw] max-h-[72vh] w-auto h-auto object-contain rounded-2xl border-2 border-amber-300/45 shadow-2xl"
              />
            ) : (
              <img
                src={getDisplayImageUrl(lightboxItem.mediaUrl)}
                alt={lightboxItem.userName}
                className="block max-w-[92vw] max-h-[72vh] w-auto h-auto object-contain rounded-2xl border-2 border-amber-300/45 shadow-2xl"
              />
            )}

            <div className="text-center text-white space-y-1.5 max-w-lg px-2">
              <p className="font-serif text-base sm:text-lg font-bold text-amber-300">
                ✦ {lightboxItem.userName} ✦
              </p>
              {lightboxItem.caption && (
                <p className="text-xs sm:text-sm text-purple-100">“{lightboxItem.caption}”</p>
              )}
              {isAdmin && (
                <div className="flex flex-wrap justify-center gap-2.5 pt-2">
                  <button
                    onClick={() => handleShareInstagram(lightboxItem)}
                    className="px-4 py-2 rounded-full bg-gradient-to-r from-purple-600 via-pink-600 to-amber-500 text-white text-xs font-bold flex items-center gap-1.5 btn-magic-shimmer"
                  >
                    <Share2 className="w-3.5 h-3.5" /> Compartilhar no Instagram
                  </button>
                  <button
                    onClick={() => {
                      const target = lightboxItem;
                      setLightboxItem(null);
                      handleDeletePublication(target);
                    }}
                    className="px-4 py-2 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center gap-1.5 transition"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Excluir
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {showAdminCodeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 animate-fade-in">
          <form
            onSubmit={handleActivateAdminCode}
            className="bg-[#210d3d] text-white border border-amber-300/35 rounded-3xl p-6 max-w-sm w-full space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-amber-300 flex items-center gap-2">
                <KeyRound className="w-4 h-4" /> Acesso de Organizador
              </h3>
              <button
                type="button"
                onClick={() => setShowAdminCodeModal(false)}
                className="p-1 text-purple-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-purple-200">
              Se você faz parte da equipe organizadora da festa, insira o código mestre para liberar o Painel ADM:
            </p>
            <input
              type="password"
              value={adminCodeInput}
              onChange={(e) => setAdminCodeInput(e.target.value)}
              placeholder="Código de organizador"
              className="w-full px-4 py-2.5 rounded-full bg-white/10 border border-white/20 text-white"
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-full btn-royal-gold font-bold text-sm"
            >
              Ativar Painel ADM
            </button>
          </form>
        </div>
      )}

      <UsernameModal
        isOpen={needsUsername || editUsernameOpen}
        required={needsUsername}
        onClose={() => setEditUsernameOpen(false)}
        onOpenAdminCode={() => setShowAdminCodeModal(true)}
      />

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        initialMode={authModalMode}
        initialEmail={quickEmail}
        initialPassword={quickPassword}
      />

      <UploadModal
        isOpen={uploadModalOpen}
        onClose={() => setUploadModalOpen(false)}
        eventSettings={eventSettings}
        onEditUsername={() => setEditUsernameOpen(true)}
      />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <MainPlatform />
    </AuthProvider>
  );
}

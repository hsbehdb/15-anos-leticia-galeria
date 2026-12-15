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
  Play,
  Share2,
  Trash2,
  KeyRound,
  AlertTriangle,
  CheckCircle2,
  Pencil,
} from 'lucide-react';
import {
  collection,
  query,
  orderBy,
  onSnapshot,
  doc,
  deleteDoc,
} from 'firebase/firestore';
import { db, isFirebaseConfigured, isCloudinaryConfigured } from './firebase';
import { AuthProvider, useAuth } from './context/AuthContext';
import { EnchantedBackground, EventTitleLogo } from './components/EnchantedArtwork';
import { AuthModal } from './components/AuthModal';
import { UploadModal } from './components/UploadModal';
import { UsernameModal } from './components/UsernameModal';
import { TelaoMode } from './components/TelaoMode';
import { AdminPanel } from './components/AdminPanel';
import { getThumbnailUrl, getDisplayImageUrl, normalizeInstagramHandle } from './utils/mediaUtils';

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
  const [usersList, setUsersList] = useState([]);
  const [adminLogs, setAdminLogs] = useState([]);
  const [eventSettings, setEventSettings] = useState({
    eventName: 'Meus 15 Anos — Letícia',
    galleryEnabled: true,
    approvalRequired: false,
    slideshowInterval: 6,
    slideshowMode: 'alternating',
    instagramProfile: 'leticia15anos',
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
  const [showMobileSteps, setShowMobileSteps] = useState(false);
  const [showAdminCodeModal, setShowAdminCodeModal] = useState(false);
  const [adminCodeInput, setAdminCodeInput] = useState('');
  const [toastMsg, setToastMsg] = useState('');

  const notify = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 3500);
  };

  useEffect(() => {
    if (!isFirebaseConfigured || !db) return;

    const qPubs = query(collection(db, 'publications'), orderBy('createdAt', 'desc'));
    const unsubPubs = onSnapshot(qPubs, (snap) => {
      setPublications(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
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
  }, []);

  useEffect(() => {
    if (!isFirebaseConfigured || !db || !isAdmin) return;

    const unsubUsers = onSnapshot(collection(db, 'users'), (snap) => {
      setUsersList(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });

    const qLogs = query(collection(db, 'admin_logs'), orderBy('createdAt', 'desc'));
    const unsubLogs = onSnapshot(qLogs, (snap) => {
      setAdminLogs(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });

    return () => {
      unsubUsers();
      unsubLogs();
    };
  }, [isAdmin]);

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
                <strong>Cloudinary (Fotos/Vídeos 100% Grátis):</strong>{' '}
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
      setQuickError('E-mail ou senha inválidos. Clique em "criar conta" se for seu primeiro acesso.');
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
          pub.mediaType === 'photo' ? getDisplayImageUrl(pub.mediaUrl) : pub.mediaUrl;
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

  if (viewMode === 'admin' && isAdmin) {
    return (
      <AdminPanel
        publications={publications}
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

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-white text-slate-900 overflow-x-hidden">
      {/* CABEÇALHO MOBILE COMPACTO E RESPONSIVO (< 1024px) */}
      <header className="lg:hidden relative text-white overflow-hidden shadow-xl">
        <EnchantedBackground customCover={eventSettings?.eventCover} />

        <div className="relative z-10 px-4 pt-4 pb-4 space-y-3">
          {!loading && !user ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <button
                  onClick={() => {
                    setAuthModalMode('login');
                    setAuthModalOpen(true);
                  }}
                  className="flex-1 py-2.5 px-3 rounded-full bg-[#d8dde8] text-slate-900 font-bold text-xs sm:text-sm shadow active:scale-[0.98] transition"
                >
                  Entrar
                </button>
                <button
                  onClick={() => {
                    setAuthModalMode('register');
                    setAuthModalOpen(true);
                  }}
                  className="flex-1 py-2.5 px-3 rounded-full bg-amber-400 text-purple-950 font-bold text-xs sm:text-sm shadow active:scale-[0.98] transition"
                >
                  Criar Conta
                </button>
              </div>
              <button
                onClick={loginWithGoogle}
                className="w-full py-2 px-4 rounded-full bg-white/95 text-slate-900 font-semibold text-xs flex items-center justify-center gap-2 shadow active:scale-[0.99] transition"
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
                    title="Toque para escolher ou alterar seu nome de usuário"
                    className="flex-1 py-2 px-4 rounded-full bg-[#d8dde8]/95 hover:bg-white text-slate-900 font-semibold text-xs sm:text-sm truncate flex items-center justify-center gap-1.5 shadow transition"
                  >
                    <span className="truncate">nome: {displayName}</span>
                    <Pencil className="w-3.5 h-3.5 text-purple-700 shrink-0" />
                  </button>
                  <button
                    onClick={logout}
                    className="p-2.5 rounded-full bg-white/15 hover:bg-white/25 text-white shrink-0"
                    title="Sair"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                </div>

                {isAdmin && (
                  <button
                    onClick={() => setViewMode('admin')}
                    className="w-full py-2 px-4 rounded-full bg-[#d8dde8] text-slate-900 font-bold text-xs sm:text-sm shadow flex items-center justify-center gap-1.5"
                  >
                    <Shield className="w-4 h-4 text-purple-800" />
                    painel adm
                  </button>
                )}
              </div>
            )
          )}

          <div className="pt-0.5">
            <EventTitleLogo />
            <p className="text-center text-[11px] sm:text-xs text-purple-100/95 italic leading-relaxed mt-2 px-1">
              “Prepare-se para entrar em um mundo de magia! Compartilhe os momentos especiais desta noite e faça parte das lembranças inesquecíveis dos 15 anos da Letícia.”
            </p>
          </div>

          <div className="flex items-center justify-center gap-3 pt-0.5">
            <button
              onClick={() => setMediaFilter(mediaFilter === 'photo' ? 'all' : 'photo')}
              className={`flex-1 max-w-[140px] py-2 rounded-full font-semibold text-xs sm:text-sm transition shadow ${
                mediaFilter === 'photo'
                  ? 'bg-amber-400 text-purple-950 font-bold ring-2 ring-white'
                  : 'bg-[#b35ce6] text-slate-950 hover:bg-[#c06ff0]'
              }`}
            >
              fotos
            </button>
            <button
              onClick={() => setMediaFilter(mediaFilter === 'video' ? 'all' : 'video')}
              className={`flex-1 max-w-[140px] py-2 rounded-full font-semibold text-xs sm:text-sm transition shadow ${
                mediaFilter === 'video'
                  ? 'bg-amber-400 text-purple-950 font-bold ring-2 ring-white'
                  : 'bg-[#b35ce6] text-slate-950 hover:bg-[#c06ff0]'
              }`}
            >
              videos
            </button>
          </div>

          <div>
            <button
              onClick={() => setShowMobileSteps(!showMobileSteps)}
              className="w-full py-1.5 px-3 rounded-full bg-white/10 text-amber-200 text-[11px] font-medium flex items-center justify-center gap-1.5"
            >
              <span>Como participar (4 passos)</span>
              {showMobileSteps ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </button>
            {showMobileSteps && (
              <div className="mt-2 p-3 rounded-2xl bg-black/35 border border-white/15 text-xs text-purple-100 space-y-1">
                <p>1. Entre e escolha seu nome de usuário.</p>
                <p>2. Tire uma foto ou escolha uma imagem da galeria.</p>
                <p>3. Publique sua lembrança no botão + abaixo.</p>
                <p>4. Veja sua foto aparecer na galeria coletiva e no telão!</p>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* PAINEL ESQUERDO DESKTOP (lg+) */}
      <aside className="hidden lg:flex lg:w-[340px] xl:w-[380px] lg:h-screen lg:sticky lg:top-0 relative text-white flex-col justify-between p-6 overflow-y-auto shrink-0 shadow-2xl">
        <EnchantedBackground customCover={eventSettings?.eventCover} />

        <div className="relative z-10 space-y-3">
          {!loading && !user ? (
            <form onSubmit={handleQuickLogin} className="space-y-2.5">
              <input
                type="email"
                value={quickEmail}
                onChange={(e) => setQuickEmail(e.target.value)}
                placeholder="login"
                className="w-full py-2.5 px-5 rounded-full bg-[#d8dde8]/95 text-slate-900 placeholder-slate-700 text-center font-medium shadow focus:outline-none focus:ring-2 focus:ring-amber-300"
              />
              <input
                type="password"
                value={quickPassword}
                onChange={(e) => setQuickPassword(e.target.value)}
                placeholder="senha"
                className="w-full py-2.5 px-5 rounded-full bg-[#d8dde8]/95 text-slate-900 placeholder-slate-700 text-center font-medium shadow focus:outline-none focus:ring-2 focus:ring-amber-300"
              />
              {quickError && (
                <p className="text-[11px] text-amber-200 bg-red-900/60 px-3 py-1.5 rounded-xl text-center">
                  {quickError}
                </p>
              )}
              <div className="flex items-center justify-between gap-2 pt-0.5">
                <button
                  type="button"
                  onClick={loginWithGoogle}
                  className="py-2 px-4 rounded-full bg-[#d8dde8]/95 hover:bg-white text-slate-900 text-xs font-semibold shadow transition"
                >
                  entrar com google
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthModalMode('register');
                    setAuthModalOpen(true);
                  }}
                  className="py-2 px-3 text-white hover:text-amber-300 font-semibold text-base transition"
                >
                  criar conta
                </button>
              </div>
              <button
                type="submit"
                disabled={quickBusy}
                className="w-full py-2 rounded-full bg-amber-400/90 hover:bg-amber-400 text-purple-950 font-bold text-xs uppercase tracking-wider shadow transition"
              >
                {quickBusy ? 'Entrando...' : 'Entrar'}
              </button>
            </form>
          ) : (
            <div className="space-y-2.5">
              <div className="relative flex items-center">
                <button
                  type="button"
                  onClick={() => setEditUsernameOpen(true)}
                  title="Clique para escolher ou alterar seu nome de usuário"
                  className="w-full py-2.5 pl-5 pr-16 rounded-full bg-[#d8dde8]/95 hover:bg-white text-slate-900 text-center font-medium text-base shadow truncate cursor-pointer flex items-center justify-center gap-1.5 transition"
                >
                  <span className="truncate">nome: {displayName}</span>
                  <Pencil className="w-3.5 h-3.5 text-purple-700 shrink-0" />
                </button>
                <button
                  onClick={logout}
                  title="Sair da conta"
                  className="absolute right-2 p-1.5 rounded-full bg-slate-800/15 hover:bg-slate-800/30 text-slate-800 transition"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>

              {isAdmin && (
                <button
                  onClick={() => setViewMode('admin')}
                  className="w-full py-2.5 px-5 rounded-full bg-[#d8dde8]/95 hover:bg-white text-slate-900 text-center font-medium text-base shadow transition"
                >
                  painel adm
                </button>
              )}

              <div className="grid grid-cols-2 gap-2.5 pt-0.5">
                <button
                  onClick={() => setMediaFilter(mediaFilter === 'photo' ? 'all' : 'photo')}
                  className={`py-2 px-4 rounded-full text-center font-medium text-base shadow transition ${
                    mediaFilter === 'photo'
                      ? 'bg-amber-400 text-purple-950 font-bold ring-2 ring-white'
                      : 'bg-[#b35ce6] hover:bg-[#c370f3] text-slate-950'
                  }`}
                >
                  fotos
                </button>
                <button
                  onClick={() => setMediaFilter(mediaFilter === 'video' ? 'all' : 'video')}
                  className={`py-2 px-4 rounded-full text-center font-medium text-base shadow transition ${
                    mediaFilter === 'video'
                      ? 'bg-amber-400 text-purple-950 font-bold ring-2 ring-white'
                      : 'bg-[#b35ce6] hover:bg-[#c370f3] text-slate-950'
                  }`}
                >
                  videos
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="relative z-10 my-auto py-6 space-y-4 text-center">
          <EventTitleLogo />
          <p className="font-serif italic text-sm text-purple-50/95 leading-relaxed drop-shadow px-1">
            Prepare-se para entrar em um mundo de magia! Venha viver comigo essa noite especial, onde sonhos se encontram, luzes brilham e momentos transformam em lembranças inesquecíveis. Sua presença tornará esse conto de fadas ainda mais especial!
          </p>

          <div className="bg-black/25 backdrop-blur-sm border border-white/15 rounded-2xl p-3 text-left text-[11px] text-purple-100/90 space-y-1">
            <p className="font-bold text-amber-300 uppercase tracking-wider text-[10px]">
              ✦ Como participar:
            </p>
            <p>1. Entre e escolha seu nome de usuário.</p>
            <p>2. Tire uma foto ou escolha uma imagem da galeria.</p>
            <p>3. Publique sua lembrança.</p>
            <p>4. Veja sua foto aparecer na galeria coletiva da festa!</p>
          </div>
        </div>

        <div className="relative z-10 flex flex-col items-center gap-2 pt-2">
          <button
            onClick={handleOpenUpload}
            title="Publicar foto ou vídeo"
            className="w-14 h-14 rounded-full bg-[#d8dde8]/95 hover:bg-white text-slate-900 flex items-center justify-center shadow-2xl hover:scale-105 active:scale-95 transition"
          >
            <Plus className="w-7 h-7 stroke-[2.5]" />
          </button>
          <span className="text-[11px] text-amber-200/90 font-medium">
            {user ? 'Publicar foto ou vídeo' : 'Entre para publicar'}
          </span>
        </div>
      </aside>

      {/* GALERIA COLETIVA EM TEMPO REAL */}
      <main className="flex-1 bg-white min-h-screen flex flex-col min-w-0">
        <div className="sticky top-0 z-20 bg-white/95 backdrop-blur-md border-b border-slate-100 px-3.5 sm:px-8 py-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="inline-block w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse shrink-0" />
            <span className="text-xs sm:text-sm font-semibold text-slate-700 truncate">
              {mediaFilter === 'all' && `Galeria ao Vivo (${galleryItems.length})`}
              {mediaFilter === 'photo' && `Fotos da Festa (${galleryItems.length})`}
              {mediaFilter === 'video' && `Vídeos da Festa (${galleryItems.length})`}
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
            className="px-3.5 sm:px-4 py-2 rounded-full bg-purple-950 hover:bg-purple-900 text-amber-300 text-xs font-bold flex items-center gap-1.5 shadow-sm shrink-0 transition"
          >
            <Tv className="w-3.5 h-3.5" />
            Modo Telão
          </button>
        </div>

        <div className="flex-1 p-3.5 sm:p-8 pb-28 lg:pb-10">
          {galleryItems.length === 0 ? (
            <div className="max-w-md mx-auto text-center py-14 px-4 space-y-4">
              <div className="w-16 h-16 rounded-full bg-purple-100 text-purple-700 flex items-center justify-center mx-auto">
                <Sparkles className="w-8 h-8" />
              </div>
              <h2 className="font-serif text-xl font-bold text-purple-950">
                A galeria mágica está pronta!
              </h2>
              <p className="text-sm text-slate-600">
                Ainda não há {mediaFilter === 'video' ? 'vídeos' : 'publicações'} nesta seção. Seja o primeiro convidado a registrar um momento especial da Letícia!
              </p>
              <button
                onClick={handleOpenUpload}
                className="px-6 py-3 rounded-full bg-gradient-to-r from-purple-700 to-pink-600 text-white font-bold text-sm shadow-lg hover:brightness-105 transition"
              >
                + Publicar Primeira Lembrança
              </button>
            </div>
          ) : (
            <div className="columns-2 sm:columns-2 md:columns-3 xl:columns-4 gap-3.5 sm:gap-6 space-y-3.5 sm:space-y-6 max-w-6xl mx-auto">
              {galleryItems.map((item) => {
                const isOwner = user && item.userId === user.uid;
                return (
                  <article
                    key={item.id}
                    className="break-inside-avoid flex flex-col gap-2 animate-fade-in"
                  >
                    <div
                      onClick={() => setLightboxItem(item)}
                      className="relative rounded-[20px] sm:rounded-[26px] overflow-hidden shadow-md border border-purple-100/80 cursor-pointer group"
                    >
                      {item.mediaType === 'video' ? (
                        <>
                          <video
                            src={item.mediaUrl}
                            muted
                            playsInline
                            preload="metadata"
                            className="w-full h-auto block group-hover:scale-[1.03] transition duration-500"
                          />
                          <div className="absolute inset-0 bg-purple-950/15 flex items-center justify-center pointer-events-none">
                            <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-white/95 text-purple-950 flex items-center justify-center shadow-lg">
                              <Play className="w-5 h-5 fill-current ml-0.5" />
                            </div>
                          </div>
                        </>
                      ) : (
                        <img
                          src={getThumbnailUrl(item.mediaUrl, 'photo')}
                          alt={item.caption || item.userName}
                          loading="lazy"
                          className="w-full h-auto block group-hover:scale-[1.03] transition duration-500"
                        />
                      )}

                      {!isAdmin && isOwner && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeletePublication(item);
                          }}
                          title="Excluir minha foto"
                          className="absolute top-2.5 right-2.5 w-7 h-7 rounded-full bg-neutral-800/80 hover:bg-red-600 text-white flex items-center justify-center shadow transition"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      )}
                    </div>

                    {isAdmin ? (
                      <div className="grid grid-cols-2 gap-1.5 sm:gap-2">
                        <button
                          type="button"
                          onClick={() => handleShareInstagram(item)}
                          className="py-2 px-2.5 sm:px-3 rounded-full bg-[#d8dde8] hover:bg-slate-300 text-slate-900 font-medium text-xs sm:text-sm text-center transition"
                        >
                          postar
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeletePublication(item)}
                          className="py-2 px-2.5 sm:px-3 rounded-full bg-[#f03e3e] hover:bg-red-600 text-slate-950 font-medium text-xs sm:text-sm text-center transition"
                        >
                          excluir
                        </button>
                      </div>
                    ) : (
                      <div className="py-1.5 sm:py-2 px-3 sm:px-4 rounded-full bg-[#d8dde8] text-slate-900 text-center text-xs sm:text-sm font-medium leading-tight truncate">
                        {item.userName || 'Convidado'}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </main>

      {/* BARRA INFERIOR MOBILE (< 1024px) */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-[#1c0b36]/95 backdrop-blur-md border-t border-amber-300/20 px-3 pt-2 safe-pb flex items-center justify-around text-white">
        <button
          onClick={() => setMediaFilter('all')}
          className={`flex flex-col items-center gap-0.5 text-[11px] font-medium min-w-[56px] ${
            mediaFilter === 'all' ? 'text-amber-300' : 'text-purple-200'
          }`}
        >
          <Sparkles className="w-5 h-5" />
          <span>Galeria</span>
        </button>

        <button
          onClick={handleOpenUpload}
          className="-mt-7 w-14 h-14 rounded-full bg-gradient-to-tr from-amber-400 via-yellow-300 to-amber-500 text-purple-950 flex items-center justify-center shadow-xl border-4 border-[#1c0b36] active:scale-95 transition shrink-0"
          aria-label="Publicar foto ou vídeo"
        >
          <Plus className="w-7 h-7 stroke-[2.75]" />
        </button>

        {isAdmin ? (
          <button
            onClick={() => setViewMode('admin')}
            className="flex flex-col items-center gap-0.5 text-[11px] font-medium text-amber-300 min-w-[56px]"
          >
            <Shield className="w-5 h-5" />
            <span>Painel ADM</span>
          </button>
        ) : (
          <button
            onClick={() => setViewMode('telao')}
            className="flex flex-col items-center gap-0.5 text-[11px] font-medium text-purple-200 hover:text-amber-300 min-w-[56px]"
          >
            <Tv className="w-5 h-5" />
            <span>Telão</span>
          </button>
        )}
      </nav>

      {toastMsg && (
        <div className="fixed top-4 right-4 left-4 sm:left-auto sm:right-5 z-50 bg-purple-950 text-amber-200 border border-amber-400/40 px-5 py-3 rounded-full shadow-2xl text-xs sm:text-sm font-semibold text-center animate-fade-in">
          ✦ {toastMsg}
        </div>
      )}

      {/* Lightbox ampliado compatível com iPhone (HEIC -> WebP/JPG) e sem borda preta */}
      {lightboxItem && (
        <div
          onClick={() => setLightboxItem(null)}
          className="fixed inset-0 z-50 bg-[#140826]/92 backdrop-blur-md flex flex-col items-center justify-center p-4 animate-fade-in"
        >
          <button
            onClick={() => setLightboxItem(null)}
            className="absolute top-4 right-4 p-2.5 rounded-full bg-white/15 hover:bg-white/25 text-white"
          >
            <X className="w-6 h-6" />
          </button>

          <div
            onClick={(e) => e.stopPropagation()}
            className="max-w-4xl w-full flex flex-col items-center gap-4"
          >
            {lightboxItem.mediaType === 'video' ? (
              <video
                src={lightboxItem.mediaUrl}
                controls
                autoPlay
                playsInline
                className="block max-w-[92vw] max-h-[72vh] w-auto h-auto object-contain rounded-2xl border-2 border-amber-300/35 shadow-2xl"
              />
            ) : (
              <img
                src={getDisplayImageUrl(lightboxItem.mediaUrl)}
                alt={lightboxItem.userName}
                className="block max-w-[92vw] max-h-[72vh] w-auto h-auto object-contain rounded-2xl border-2 border-amber-300/35 shadow-2xl"
              />
            )}

            <div className="text-center text-white space-y-1 max-w-lg px-2">
              <p className="font-serif text-base sm:text-lg font-bold text-amber-300">
                {lightboxItem.userName}
              </p>
              {lightboxItem.caption && (
                <p className="text-xs sm:text-sm text-purple-100">{lightboxItem.caption}</p>
              )}
              {isAdmin && (
                <div className="flex flex-wrap justify-center gap-2.5 pt-2">
                  <button
                    onClick={() => handleShareInstagram(lightboxItem)}
                    className="px-4 py-2 rounded-full bg-pink-600 text-white text-xs font-bold flex items-center gap-1.5"
                  >
                    <Share2 className="w-3.5 h-3.5" /> Compartilhar no Instagram
                  </button>
                  <button
                    onClick={() => {
                      const target = lightboxItem;
                      setLightboxItem(null);
                      handleDeletePublication(target);
                    }}
                    className="px-4 py-2 rounded-full bg-red-600 text-white text-xs font-bold flex items-center gap-1.5"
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <form
            onSubmit={handleActivateAdminCode}
            className="bg-[#210d3d] text-white border border-amber-300/30 rounded-3xl p-6 max-w-sm w-full space-y-4"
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
              className="w-full py-2.5 rounded-full bg-amber-400 text-purple-950 font-bold text-sm"
            >
              Ativar Painel ADM
            </button>
          </form>
        </div>
      )}

      {/* Modal automático ou manual para o convidado escolher seu nome de usuário */}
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

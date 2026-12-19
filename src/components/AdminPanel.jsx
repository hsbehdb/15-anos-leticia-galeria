import React, { useEffect, useState } from 'react';
import {
  LayoutDashboard,
  Images,
  Users,
  Tv,
  Instagram,
  QrCode,
  Download,
  Trash2,
  Eye,
  EyeOff,
  Search,
  Share2,
  ShieldBan,
  ShieldCheck,
  Printer,
  ArrowLeft,
  Save,
  Play,
  Pause,
  Archive,
  Clock,
  AlertTriangle,
  Database,
} from 'lucide-react';
import {
  doc,
  updateDoc,
  deleteDoc,
  addDoc,
  collection,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import QRCode from 'qrcode';
import JSZip from 'jszip';
import { db } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { formatBytes, normalizeInstagramHandle } from '../utils/mediaUtils';
import { MediaThumb } from './MediaThumb';

export function AdminPanel({
  publications,
  totalPubCount,
  hasMorePubs,
  onLoadAllPubs,
  loadingAllPubs,
  usersList,
  adminLogs,
  eventSettings,
  onClose,
  onOpenTelao,
  onShareInstagram,
}) {
  const { user, displayName } = useAuth();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [mediaFilter, setMediaFilter] = useState('all');
  const [userFilterId, setUserFilterId] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [userSearch, setUserSearch] = useState('');
  const [confirmDeletePub, setConfirmDeletePub] = useState(null);
  const [busyAction, setBusyAction] = useState(false);
  const [exportProgress, setExportProgress] = useState('');
  const [toast, setToast] = useState('');

  const [qrPngUrl, setQrPngUrl] = useState('');
  const [siteUrl, setSiteUrl] = useState(() => window.location.origin);

  const [settingsForm, setSettingsForm] = useState({
    eventName: eventSettings?.eventName || 'Meus 15 Anos — Letícia',
    eventDate: eventSettings?.eventDate || '2027-02-06',
    eventEndDate: eventSettings?.eventEndDate || '2027-02-07',
    galleryEnabled: eventSettings?.galleryEnabled ?? true,
    approvalRequired: eventSettings?.approvalRequired ?? false,
    keepGalleryPostEvent: eventSettings?.keepGalleryPostEvent ?? true,
    slideshowPaused: eventSettings?.slideshowPaused ?? false,
    slideshowInterval: eventSettings?.slideshowInterval || 6,
    slideshowMode: eventSettings?.slideshowMode || 'alternating',
    instagramProfile: eventSettings?.instagramProfile || 'leticia15anos',
    maxVideoSizeMB: eventSettings?.maxVideoSizeMB || 25,
    maxVideoDurationSec: eventSettings?.maxVideoDurationSec || 20,
  });

  useEffect(() => {
    if (eventSettings) {
      setSettingsForm((prev) => ({ ...prev, ...eventSettings }));
    }
  }, [eventSettings]);

  useEffect(() => {
    QRCode.toDataURL(siteUrl || window.location.origin, {
      width: 600,
      margin: 2,
      color: { dark: '#210d3d', light: '#ffffff' },
    })
      .then(setQrPngUrl)
      .catch(() => {});
  }, [siteUrl]);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const logAdminAction = async (action, publicationId = '') => {
    try {
      await addDoc(collection(db, 'admin_logs'), {
        adminId: user?.uid || '',
        adminName: displayName,
        action,
        publicationId,
        createdAt: serverTimestamp(),
      });
    } catch {
      // Silencioso
    }
  };

  const allPhotos = publications.filter((p) => p.mediaType === 'photo');
  const allVideos = publications.filter((p) => p.mediaType === 'video');
  const totalPhotos = allPhotos.length;
  const totalVideos = allVideos.length;
  const totalBytes = publications.reduce((acc, p) => acc + (p.fileSize || 0), 0);
  const cleanIgHandle = normalizeInstagramHandle(settingsForm.instagramProfile);

  const filteredPubs = publications.filter((p) => {
    if (mediaFilter === 'photo' && p.mediaType !== 'photo') return false;
    if (mediaFilter === 'video' && p.mediaType !== 'video') return false;
    if (mediaFilter === 'pending' && p.status !== 'pending') return false;
    if (mediaFilter === 'hidden' && p.status !== 'hidden') return false;
    if (userFilterId && p.userId !== userFilterId) return false;
    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      const matchName = (p.userName || '').toLowerCase().includes(q);
      const matchCap = (p.caption || '').toLowerCase().includes(q);
      if (!matchName && !matchCap) return false;
    }
    return true;
  });

  const handleTogglePubStatus = async (pub, newStatus) => {
    try {
      setBusyAction(true);
      await updateDoc(doc(db, 'publications', pub.id), {
        status: newStatus,
        updatedAt: serverTimestamp(),
      });
      await logAdminAction(`Alterou status para ${newStatus}`, pub.id);
      showToast(
        newStatus === 'approved'
          ? 'Publicação aprovada e visível!'
          : 'Publicação ocultada da galeria.'
      );
    } catch {
      showToast('Erro ao atualizar publicação.');
    } finally {
      setBusyAction(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmDeletePub) return;
    try {
      setBusyAction(true);
      await deleteDoc(doc(db, 'publications', confirmDeletePub.id));
      await logAdminAction(
        `Excluiu ${confirmDeletePub.mediaType} de ${confirmDeletePub.userName}`,
        confirmDeletePub.id
      );
      showToast('Publicação removida da galeria e do telão!');
      setConfirmDeletePub(null);
    } catch {
      showToast('Erro ao excluir publicação.');
    } finally {
      setBusyAction(false);
    }
  };

  const handleToggleBlockUser = async (guest) => {
    const nextStatus = guest.status === 'blocked' ? 'active' : 'blocked';
    try {
      await updateDoc(doc(db, 'users', guest.id), { status: nextStatus });
      await logAdminAction(
        `${nextStatus === 'blocked' ? 'Bloqueou' : 'Desbloqueou'} usuário ${guest.nome || guest.email}`
      );
      showToast(nextStatus === 'blocked' ? 'Conta bloqueada.' : 'Conta reativada.');
    } catch {
      showToast('Erro ao atualizar usuário.');
    }
  };

  const handleRemoveUser = async (guest) => {
    if (!window.confirm(`Remover o cadastro de ${guest.nome || guest.email}?`)) return;
    try {
      await deleteDoc(doc(db, 'users', guest.id));
      await logAdminAction(`Removeu usuário ${guest.nome || guest.email}`);
      showToast('Usuário removido.');
    } catch {
      showToast('Erro ao remover usuário.');
    }
  };

  const handleSaveSettings = async (e) => {
    if (e) e.preventDefault();
    try {
      setBusyAction(true);
      const sanitizedPayload = {
        ...settingsForm,
        instagramProfile: normalizeInstagramHandle(settingsForm.instagramProfile),
        maxVideoSizeMB: Math.max(5, Math.min(100, Number(settingsForm.maxVideoSizeMB) || 25)),
        maxVideoDurationSec: Math.max(5, Math.min(60, Number(settingsForm.maxVideoDurationSec) || 20)),
      };
      setSettingsForm(sanitizedPayload);
      await setDoc(doc(db, 'event_settings', 'main'), sanitizedPayload, { merge: true });
      await logAdminAction('Atualizou configurações do evento/telão');
      showToast('Configurações salvas e aplicadas em tempo real!');
    } catch {
      showToast('Erro ao salvar configurações.');
    } finally {
      setBusyAction(false);
    }
  };

  const handleQuickTelaoToggle = async (patch) => {
    const updated = { ...settingsForm, ...patch };
    setSettingsForm(updated);
    try {
      await setDoc(doc(db, 'event_settings', 'main'), patch, { merge: true });
      showToast('Telão atualizado ao vivo!');
    } catch {
      showToast('Erro ao atualizar telão.');
    }
  };

  /**
   * Exporta em lotes para não estourar a memória RAM do navegador com 1.000 fotos / 200 vídeos.
   */
  const handleDownloadZipBatch = async (subset, label, startIdx = 0, endIdx = subset.length) => {
    const slice = subset.slice(startIdx, endIdx);
    if (slice.length === 0) {
      showToast('Nenhuma publicação disponível neste lote.');
      return;
    }

    try {
      setBusyAction(true);
      const zip = new JSZip();

      for (let i = 0; i < slice.length; i++) {
        const item = slice[i];
        setExportProgress(`Baixando ${i + 1} de ${slice.length}...`);
        try {
          const resp = await fetch(item.mediaUrl);
          const blob = await resp.blob();
          const ext = item.mediaType === 'video' ? 'mp4' : 'jpg';
          const safeAuthor = (item.userName || 'convidado').replace(/[^a-zA-Z0-9_-]/g, '_');
          const fileNum = String(startIdx + i + 1).padStart(4, '0');
          zip.file(`${fileNum}_${safeAuthor}.${ext}`, blob);
        } catch {
          // Pula item caso ocorra falha pontual
        }
      }

      setExportProgress('Compactando arquivo ZIP...');
      const content = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(content);
      const a = document.createElement('a');
      a.href = url;
      a.download = `15-anos-leticia-${label}-${startIdx + 1}-a-${startIdx + slice.length}.zip`;
      a.click();
      URL.revokeObjectURL(url);
      showToast(`Lote ${label} baixado (${slice.length} arquivos)!`);
    } catch {
      showToast('Erro ao gerar ZIP. Tente um lote menor.');
    } finally {
      setBusyAction(false);
      setExportProgress('');
    }
  };

  const buildBatches = (items, size) => {
    const batches = [];
    for (let i = 0; i < items.length; i += size) {
      batches.push({ start: i, end: Math.min(i + size, items.length) });
    }
    return batches;
  };

  const photoBatches = buildBatches(allPhotos, 100);
  const videoBatches = buildBatches(allVideos, 20);

  const handlePrintTableCard = () => {
    const win = window.open('', '_blank');
    if (!win) return;
    win.document.write(`
      <html>
        <head>
          <title>Arte de Mesa - 15 Anos Letícia</title>
          <style>
            @import url('https://fonts.googleapis.com/css2?family=Cinzel+Decorative:wght@700&family=Plus+Jakarta+Sans:wght@400;600;700&display=swap');
            body {
              margin: 0; padding: 24px; background: #f3e8ff;
              font-family: 'Plus Jakarta Sans', sans-serif;
              display: flex; justify-content: center;
            }
            .card {
              width: 148mm; min-height: 205mm;
              background: linear-gradient(180deg, #210d3d 0%, #3b176e 50%, #1b0a33 100%);
              color: #fff; border-radius: 24px; padding: 28px 24px;
              box-sizing: border-box; text-align: center;
              border: 4px solid #eab308;
              box-shadow: 0 12px 30px rgba(0,0,0,0.25);
            }
            h1 {
              font-family: 'Cinzel Decorative', serif;
              color: #fde047; font-size: 26px; margin: 4px 0 12px;
            }
            .subtitle {
              letter-spacing: 3px; font-size: 11px; color: #f3e8ff; text-transform: uppercase;
            }
            .headline {
              font-size: 18px; font-weight: 800; color: #fde047; margin: 12px 0 6px;
            }
            .qr-box {
              background: #fff; padding: 14px; border-radius: 20px;
              display: inline-block; margin: 16px 0; border: 3px solid #facc15;
            }
            .qr-box img { width: 190px; height: 190px; display: block; }
            .steps {
              text-align: left; background: rgba(255,255,255,0.1);
              border-radius: 16px; padding: 16px 20px; font-size: 14px; line-height: 1.7;
              margin: 12px 0 16px;
            }
            .footer { font-style: italic; color: #fef08a; font-size: 14px; font-weight: 600; }
            @media print {
              body { background: #fff; padding: 0; }
              .card { box-shadow: none; }
            }
          </style>
        </head>
        <body>
          <div class="card">
            <div class="subtitle">✦ MEUS 15 ANOS ✦</div>
            <h1>LETÍCIA</h1>
            <div class="headline">VIVA, REGISTRE E COMPARTILHE!</div>
            <div>Faça parte das lembranças dos 15 anos da Letícia.</div>
            <div class="qr-box">
              <img src="${qrPngUrl}" alt="QR Code" />
            </div>
            <div class="steps">
              <strong>1.</strong> Escaneie o QR Code.<br/>
              <strong>2.</strong> Entre ou crie sua conta.<br/>
              <strong>3.</strong> Tire fotos e compartilhe seus momentos.<br/>
              <strong>4.</strong> Veja suas fotos no telão da festa!
            </div>
            <div class="footer">Vamos construir juntos as lembranças dessa noite mágica!</div>
          </div>
          <script>window.onload = () => window.print();</script>
        </body>
      </html>
    `);
    win.document.close();
  };

  const tabs = [
    { id: 'dashboard', label: 'Visão Geral', icon: LayoutDashboard },
    { id: 'media', label: 'Publicações', icon: Images },
    { id: 'users', label: 'Convidados', icon: Users },
    { id: 'telao', label: 'Telão & Evento', icon: Tv },
    { id: 'instagram', label: 'Instagram', icon: Instagram },
    { id: 'qrcode', label: 'QR Code Mesas', icon: QrCode },
    { id: 'export', label: 'Exportar ZIP', icon: Archive },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#fcf9ff] via-[#f5edff] to-[#fef7f0] text-slate-900 overflow-x-hidden">
      <header className="sticky top-0 z-30 bg-gradient-to-r from-[#210d3d] via-[#351661] to-[#210d3d] text-white px-4 sm:px-8 py-4 shadow-lg">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              onClick={onClose}
              className="px-3.5 sm:px-4 py-2 rounded-full bg-white/15 hover:bg-white/25 text-white text-xs sm:text-sm font-semibold flex items-center gap-1.5 transition"
            >
              <ArrowLeft className="w-4 h-4" />
              Galeria
            </button>
            <div>
              <h1 className="font-serif text-base sm:text-xl font-bold text-amber-300">
                Painel ADM — Letícia 15 Anos
              </h1>
              <p className="text-[11px] sm:text-xs text-purple-200 truncate max-w-[200px] sm:max-w-none">
                Organizador: <strong>{displayName}</strong>
              </p>
            </div>
          </div>

          <button
            onClick={onOpenTelao}
            className="px-4 py-2 rounded-full btn-royal-gold font-bold text-xs sm:text-sm flex items-center gap-1.5 shadow"
          >
            <Tv className="w-4 h-4" />
            Modo Telão
          </button>
        </div>

        <div className="max-w-7xl mx-auto flex gap-2 overflow-x-auto pt-4 pb-1 no-scrollbar">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-3.5 sm:px-4 py-2 rounded-full text-xs sm:text-sm font-semibold flex items-center gap-2 whitespace-nowrap transition ${
                  active
                    ? 'bg-amber-400 text-purple-950 shadow'
                    : 'bg-white/10 text-purple-100 hover:bg-white/20'
                }`}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </header>

      {toast && (
        <div className="fixed bottom-6 right-4 left-4 sm:left-auto sm:right-6 z-50 bg-purple-950 text-amber-200 border border-amber-400/40 px-5 py-3 rounded-full shadow-2xl text-xs sm:text-sm font-semibold text-center animate-fade-in">
          ✦ {toast}
        </div>
      )}

      <main className="max-w-7xl mx-auto p-4 sm:p-8 space-y-6">
        {hasMorePubs && (
          <div className="bg-amber-50 border border-amber-300/60 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm text-amber-950">
            <div className="flex items-center gap-2">
              <Database className="w-4 h-4 text-amber-600 shrink-0" />
              <span>
                Para economizar leituras no banco, o painel carregou as <strong>{publications.length}</strong> mais recentes
                {typeof totalPubCount === 'number' && totalPubCount > publications.length
                  ? ` de ${totalPubCount} no total`
                  : ''}.
              </span>
            </div>
            <button
              type="button"
              disabled={loadingAllPubs}
              onClick={onLoadAllPubs}
              className="px-4 py-2 rounded-full bg-amber-400 hover:bg-amber-500 text-purple-950 font-bold text-xs transition shrink-0 disabled:opacity-60"
            >
              {loadingAllPubs ? 'Carregando...' : 'Carregar todas as publicações'}
            </button>
          </div>
        )}

        {activeTab === 'dashboard' && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
              <div className="bg-white/90 backdrop-blur-sm p-4 sm:p-5 rounded-3xl shadow-sm border border-purple-100">
                <p className="text-[11px] font-semibold text-purple-600 uppercase">Convidados</p>
                <p className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">{usersList.length}</p>
              </div>
              <div className="bg-white/90 backdrop-blur-sm p-4 sm:p-5 rounded-3xl shadow-sm border border-purple-100">
                <p className="text-[11px] font-semibold text-pink-600 uppercase">Fotos (carregadas)</p>
                <p className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">{totalPhotos}</p>
              </div>
              <div className="bg-white/90 backdrop-blur-sm p-4 sm:p-5 rounded-3xl shadow-sm border border-purple-100">
                <p className="text-[11px] font-semibold text-amber-600 uppercase">Vídeos (carregados)</p>
                <p className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">{totalVideos}</p>
              </div>
              <div className="bg-white/90 backdrop-blur-sm p-4 sm:p-5 rounded-3xl shadow-sm border border-purple-100">
                <p className="text-[11px] font-semibold text-indigo-600 uppercase">Total Registros</p>
                <p className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">
                  {typeof totalPubCount === 'number' ? totalPubCount : publications.length}
                </p>
              </div>
              <div className="bg-white/90 backdrop-blur-sm p-4 sm:p-5 rounded-3xl shadow-sm border border-purple-100 col-span-2 lg:col-span-1">
                <p className="text-[11px] font-semibold text-emerald-600 uppercase">Armazenamento*</p>
                <p className="text-2xl font-extrabold text-slate-900 mt-1">{formatBytes(totalBytes)}</p>
              </div>
            </div>

            <div className="bg-white/90 backdrop-blur-sm p-5 sm:p-6 rounded-3xl shadow-sm border border-purple-100 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-bold text-base sm:text-lg text-purple-950">Controle Rápido da Festa</h2>
                <p className="text-xs sm:text-sm text-slate-500">
                  Alterações refletem instantaneamente na TV/Telão e nos celulares dos convidados.
                </p>
              </div>
              <div className="flex flex-wrap gap-3 w-full sm:w-auto">
                <button
                  onClick={() =>
                    handleQuickTelaoToggle({ slideshowPaused: !settingsForm.slideshowPaused })
                  }
                  className={`flex-1 sm:flex-initial justify-center px-5 py-2.5 rounded-full font-bold text-xs sm:text-sm flex items-center gap-2 transition ${
                    settingsForm.slideshowPaused
                      ? 'bg-emerald-600 text-white'
                      : 'bg-amber-100 text-amber-900 hover:bg-amber-200'
                  }`}
                >
                  {settingsForm.slideshowPaused ? (
                    <>
                      <Play className="w-4 h-4" /> Retomar Telão
                    </>
                  ) : (
                    <>
                      <Pause className="w-4 h-4" /> Pausar Telão
                    </>
                  )}
                </button>
                <button
                  onClick={() => setActiveTab('export')}
                  className="flex-1 sm:flex-initial justify-center px-5 py-2.5 rounded-full bg-purple-700 hover:bg-purple-800 text-white font-bold text-xs sm:text-sm flex items-center gap-2 btn-magic-shimmer"
                >
                  <Archive className="w-4 h-4" /> Ir para Exportação ZIP
                </button>
              </div>
            </div>

            <div className="bg-white/90 backdrop-blur-sm p-5 sm:p-6 rounded-3xl shadow-sm border border-purple-100">
              <h3 className="font-bold text-base text-purple-950 mb-4">
                Últimas Publicações Recebidas
              </h3>
              {publications.length === 0 ? (
                <p className="text-sm text-slate-500">Nenhuma publicação enviada ainda.</p>
              ) : (
                <div className="columns-2 sm:columns-3 md:columns-5 gap-3 space-y-3">
                  {publications.slice(0, 10).map((item) => (
                    <div key={item.id} className="break-inside-avoid rounded-2xl overflow-hidden relative shadow-sm border border-purple-100">
                      <MediaThumb item={item} playButtonSize="sm" />
                      <span className="block px-2.5 py-1.5 bg-purple-950/90 text-white text-[11px] truncate text-center font-medium">
                        {item.userName}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'media' && (
          <div className="space-y-4">
            <div className="bg-white/90 backdrop-blur-sm p-4 rounded-3xl shadow-sm border border-purple-100 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-2">
                {[
                  { id: 'all', label: `Todas (${publications.length})` },
                  { id: 'photo', label: `Fotos (${totalPhotos})` },
                  { id: 'video', label: `Vídeos (${totalVideos})` },
                  {
                    id: 'pending',
                    label: `Pendentes (${publications.filter((p) => p.status === 'pending').length})`,
                  },
                  {
                    id: 'hidden',
                    label: `Ocultas (${publications.filter((p) => p.status === 'hidden').length})`,
                  },
                ].map((f) => (
                  <button
                    key={f.id}
                    onClick={() => setMediaFilter(f.id)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition ${
                      mediaFilter === f.id
                        ? 'bg-purple-700 text-white'
                        : 'bg-purple-50 text-purple-900 hover:bg-purple-100'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                {userFilterId && (
                  <button
                    onClick={() => setUserFilterId('')}
                    className="px-3 py-1.5 rounded-full bg-amber-100 text-amber-900 text-xs font-semibold"
                  >
                    Filtro de usuário ativo ✕
                  </button>
                )}
                <div className="relative flex-1 sm:w-64">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Buscar por convidado ou legenda..."
                    className="w-full pl-10 pr-4 py-2 rounded-full bg-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400"
                  />
                </div>
              </div>
            </div>

            <div className="columns-1 sm:columns-2 lg:columns-3 gap-5 space-y-5">
              {filteredPubs.map((pub) => (
                <div
                  key={pub.id}
                  className="break-inside-avoid bg-white/95 rounded-3xl p-4 shadow-sm border border-purple-100 flex flex-col gap-3"
                >
                  <div className="relative rounded-2xl overflow-hidden">
                    <MediaThumb item={pub} className="w-full h-auto block rounded-2xl" />
                    <span
                      className={`absolute top-2.5 left-2.5 px-3 py-1 rounded-full text-[11px] font-bold uppercase shadow ${
                        pub.status === 'approved'
                          ? 'bg-emerald-500 text-white'
                          : pub.status === 'pending'
                          ? 'bg-amber-400 text-purple-950'
                          : 'bg-slate-700 text-white'
                      }`}
                    >
                      {pub.status === 'approved'
                        ? 'Visível'
                        : pub.status === 'pending'
                        ? 'Aguardando'
                        : 'Oculta'}
                    </span>
                  </div>

                  <div>
                    <p className="font-bold text-slate-900">{pub.userName}</p>
                    {pub.caption && <p className="text-xs text-slate-600 mt-0.5">{pub.caption}</p>}
                    <p className="text-[11px] text-slate-400 mt-1 flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {pub.createdAt?.toDate
                        ? pub.createdAt.toDate().toLocaleString('pt-BR')
                        : 'Agora mesmo'}
                      {pub.fileSize ? ` • ${formatBytes(pub.fileSize)}` : ''}
                    </p>
                  </div>

                  <div className="grid grid-cols-3 gap-2 pt-1">
                    <button
                      onClick={() => onShareInstagram(pub)}
                      className="py-2 px-3 rounded-full bg-gradient-to-r from-purple-600 to-pink-600 text-white text-xs font-bold flex items-center justify-center gap-1 transition hover:brightness-110"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                      Instagram
                    </button>

                    {pub.status !== 'approved' ? (
                      <button
                        onClick={() => handleTogglePubStatus(pub, 'approved')}
                        className="py-2 px-3 rounded-full bg-emerald-100 hover:bg-emerald-200 text-emerald-900 text-xs font-bold flex items-center justify-center gap-1 transition"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        Exibir
                      </button>
                    ) : (
                      <button
                        onClick={() => handleTogglePubStatus(pub, 'hidden')}
                        className="py-2 px-3 rounded-full bg-amber-100 hover:bg-amber-200 text-amber-900 text-xs font-bold flex items-center justify-center gap-1 transition"
                      >
                        <EyeOff className="w-3.5 h-3.5" />
                        Ocultar
                      </button>
                    )}

                    <button
                      onClick={() => setConfirmDeletePub(pub)}
                      className="py-2 px-3 rounded-full bg-rose-100 hover:bg-rose-600 text-rose-700 hover:text-white text-xs font-bold flex items-center justify-center gap-1 transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Excluir
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'users' && (
          <div className="bg-white/95 p-5 sm:p-6 rounded-3xl shadow-sm border border-purple-100 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-bold text-lg text-purple-950">
                Convidados Cadastrados ({usersList.length})
              </h2>
              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder="Pesquisar convidado pelo nome..."
                  className="w-full pl-10 pr-4 py-2 rounded-full bg-slate-100 text-sm focus:outline-none"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm min-w-[620px]">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 text-xs uppercase">
                    <th className="py-3 px-3">Nome Completo</th>
                    <th className="py-3 px-3">E-mail</th>
                    <th className="py-3 px-3">Perfil</th>
                    <th className="py-3 px-3">Publicações (carregadas)</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-3 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {usersList
                    .filter((u) =>
                      (u.nome || u.email || '').toLowerCase().includes(userSearch.toLowerCase())
                    )
                    .map((guest) => {
                      const guestPosts = publications.filter((p) => p.userId === guest.id);
                      return (
                        <tr key={guest.id} className="hover:bg-purple-50/40">
                          <td className="py-3 px-3 font-semibold text-slate-900">
                            {guest.nome || <span className="text-slate-400 italic">Ainda não informou</span>}
                          </td>
                          <td className="py-3 px-3 text-slate-600">{guest.email}</td>
                          <td className="py-3 px-3">
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                                guest.role === 'admin'
                                  ? 'bg-amber-100 text-amber-900'
                                  : 'bg-purple-100 text-purple-800'
                              }`}
                            >
                              {guest.role === 'admin' ? 'Administrador' : 'Convidado'}
                            </span>
                          </td>
                          <td className="py-3 px-3">
                            <button
                              onClick={() => {
                                setUserFilterId(guest.id);
                                setActiveTab('media');
                              }}
                              className="text-purple-700 font-bold hover:underline"
                            >
                              {guestPosts.length} registros
                            </button>
                          </td>
                          <td className="py-3 px-3">
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                                guest.status === 'blocked'
                                  ? 'bg-red-100 text-red-700'
                                  : 'bg-emerald-100 text-emerald-800'
                              }`}
                            >
                              {guest.status === 'blocked' ? 'Bloqueado' : 'Ativo'}
                            </span>
                          </td>
                          <td className="py-3 px-3 text-right space-x-2">
                            {guest.role !== 'admin' && (
                              <>
                                <button
                                  onClick={() => handleToggleBlockUser(guest)}
                                  className="px-3 py-1 rounded-full bg-amber-100 hover:bg-amber-200 text-amber-900 text-xs font-bold inline-flex items-center gap-1"
                                >
                                  {guest.status === 'blocked' ? (
                                    <>
                                      <ShieldCheck className="w-3.5 h-3.5" /> Desbloquear
                                    </>
                                  ) : (
                                    <>
                                      <ShieldBan className="w-3.5 h-3.5" /> Bloquear
                                    </>
                                  )}
                                </button>
                                <button
                                  onClick={() => handleRemoveUser(guest)}
                                  className="px-3 py-1 rounded-full bg-red-100 hover:bg-red-200 text-red-700 text-xs font-bold"
                                >
                                  Remover
                                </button>
                              </>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'telao' && (
          <form
            onSubmit={handleSaveSettings}
            className="bg-white/95 p-5 sm:p-6 rounded-3xl shadow-sm border border-purple-100 space-y-6 max-w-3xl"
          >
            <h2 className="font-bold text-lg text-purple-950">
              Configurações do Telão, Limites de Vídeo e Instagram
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  Modo de Exibição no Telão
                </label>
                <select
                  value={settingsForm.slideshowMode}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, slideshowMode: e.target.value })
                  }
                  className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 bg-slate-50"
                >
                  <option value="alternating">Alternando Fotos e Vídeos (Recomendado)</option>
                  <option value="fullscreen">Apresentação em Tela Cheia</option>
                  <option value="mosaic">Mural em Mosaico (Econômico — capas dos vídeos)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  Tempo de Transição entre Fotos (segundos)
                </label>
                <input
                  type="number"
                  min={3}
                  max={60}
                  value={settingsForm.slideshowInterval}
                  onChange={(e) =>
                    setSettingsForm({
                      ...settingsForm,
                      slideshowInterval: Number(e.target.value),
                    })
                  }
                  className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 bg-slate-50"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  Duração Máxima de Vídeo (segundos)
                </label>
                <input
                  type="number"
                  min={5}
                  max={60}
                  value={settingsForm.maxVideoDurationSec}
                  onChange={(e) =>
                    setSettingsForm({
                      ...settingsForm,
                      maxVideoDurationSec: Number(e.target.value),
                    })
                  }
                  className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 bg-slate-50"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  Tamanho Máximo de Vídeo (MB)
                </label>
                <input
                  type="number"
                  min={5}
                  max={100}
                  value={settingsForm.maxVideoSizeMB}
                  onChange={(e) =>
                    setSettingsForm({
                      ...settingsForm,
                      maxVideoSizeMB: Number(e.target.value),
                    })
                  }
                  className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 bg-slate-50"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  Perfil Oficial do Instagram (ex: @leticia15anos)
                </label>
                <input
                  type="text"
                  value={settingsForm.instagramProfile}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, instagramProfile: e.target.value })
                  }
                  placeholder="@perfil_da_festa"
                  className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 bg-slate-50"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  Data de Encerramento para Novos Envios
                </label>
                <input
                  type="date"
                  value={settingsForm.eventEndDate}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, eventEndDate: e.target.value })
                  }
                  className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 bg-slate-50"
                />
              </div>
            </div>

            <div className="space-y-3 pt-2 border-t border-slate-100">
              <label className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-purple-50/70 cursor-pointer">
                <div>
                  <p className="font-bold text-sm text-purple-950">
                    Permitir novas publicações dos convidados
                  </p>
                  <p className="text-xs text-slate-500">
                    Desative após o fim da festa para encerrar novos envios.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={settingsForm.galleryEnabled}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, galleryEnabled: e.target.checked })
                  }
                  className="w-5 h-5 accent-purple-700 shrink-0"
                />
              </label>

              <label className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-purple-50/70 cursor-pointer">
                <div>
                  <p className="font-bold text-sm text-purple-950">
                    Exigir aprovação prévia antes de ir para o telão
                  </p>
                  <p className="text-xs text-slate-500">
                    Se desativado, as fotos aparecem instantaneamente no telão em tempo real.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={settingsForm.approvalRequired}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, approvalRequired: e.target.checked })
                  }
                  className="w-5 h-5 accent-purple-700 shrink-0"
                />
              </label>

              <label className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-purple-50/70 cursor-pointer">
                <div>
                  <p className="font-bold text-sm text-purple-950">
                    Manter galeria disponível para visualização após o aniversário
                  </p>
                  <p className="text-xs text-slate-500">
                    Permite que os convidados revejam as recordações depois da festa.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={settingsForm.keepGalleryPostEvent}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, keepGalleryPostEvent: e.target.checked })
                  }
                  className="w-5 h-5 accent-purple-700 shrink-0"
                />
              </label>
            </div>

            <button
              type="submit"
              disabled={busyAction}
              className="w-full sm:w-auto justify-center px-6 py-3 rounded-full bg-purple-700 hover:bg-purple-800 text-white font-bold text-sm flex items-center gap-2 btn-magic-shimmer shadow"
            >
              <Save className="w-4 h-4" />
              Salvar Configurações em Tempo Real
            </button>
          </form>
        )}

        {activeTab === 'instagram' && (
          <div className="bg-white/95 p-5 sm:p-6 rounded-3xl shadow-sm border border-purple-100 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-bold text-lg text-purple-950">
                  Compartilhar Registros no Instagram Oficial
                </h2>
                <p className="text-sm text-slate-600">
                  Perfil atual: <strong>@{cleanIgHandle}</strong> (você pode alterar o @ na aba <strong>Telão & Evento</strong>).
                </p>
              </div>
              <a
                href={`https://www.instagram.com/${cleanIgHandle}/`}
                target="_blank"
                rel="noreferrer"
                className="px-4 py-2.5 rounded-full bg-gradient-to-r from-purple-600 via-pink-600 to-amber-500 text-white font-bold text-xs flex items-center gap-2 btn-magic-shimmer shadow"
              >
                <Instagram className="w-4 h-4" />
                Abrir @{cleanIgHandle}
              </a>
            </div>

            <div className="columns-2 sm:columns-3 md:columns-4 gap-4 space-y-4">
              {publications.map((pub) => (
                <div
                  key={pub.id}
                  className="break-inside-avoid rounded-2xl border border-purple-100 overflow-hidden bg-white shadow-sm flex flex-col"
                >
                  <MediaThumb item={pub} playButtonSize="sm" />
                  <div className="p-3 space-y-2">
                    <p className="text-xs font-bold text-slate-800 truncate">{pub.userName}</p>
                    <button
                      onClick={() => onShareInstagram(pub)}
                      className="w-full py-2 px-3 rounded-full bg-gradient-to-r from-pink-600 to-purple-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 hover:brightness-110 transition"
                    >
                      <Instagram className="w-3.5 h-3.5" />
                      Compartilhar
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'qrcode' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
            <div className="bg-white/95 p-5 sm:p-6 rounded-3xl shadow-sm border border-purple-100 space-y-4">
              <h2 className="font-bold text-lg text-purple-950">
                Gerador de QR Code & Arte para as Mesas
              </h2>
              <p className="text-sm text-slate-600">
                O QR Code aponta diretamente para o endereço online da festa. Confira o link abaixo antes de baixar ou imprimir.
              </p>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  Link Oficial da Plataforma
                </label>
                <input
                  type="url"
                  value={siteUrl}
                  onChange={(e) => setSiteUrl(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 bg-slate-50 text-sm"
                />
              </div>

              <div className="flex flex-wrap gap-3 pt-2">
                {qrPngUrl && (
                  <a
                    href={qrPngUrl}
                    download="qrcode-15-anos-leticia.png"
                    className="w-full sm:w-auto justify-center px-5 py-3 rounded-full bg-purple-700 hover:bg-purple-800 text-white font-bold text-sm flex items-center gap-2 btn-magic-shimmer"
                  >
                    <Download className="w-4 h-4" />
                    Baixar QR Code (PNG)
                  </a>
                )}
                <button
                  type="button"
                  onClick={handlePrintTableCard}
                  className="w-full sm:w-auto justify-center px-5 py-3 rounded-full btn-royal-gold font-bold text-sm flex items-center gap-2"
                >
                  <Printer className="w-4 h-4" />
                  Imprimir / Salvar Arte de Mesa (PDF)
                </button>
              </div>
            </div>

            <div className="rounded-3xl p-6 text-center text-white bg-gradient-to-b from-[#210d3d] via-[#351661] to-[#17092b] border-4 border-amber-400 shadow-xl max-w-md mx-auto w-full">
              <p className="text-[11px] tracking-[0.25em] text-purple-200 uppercase">
                ✦ MEUS 15 ANOS ✦
              </p>
              <h3 className="font-serif text-3xl font-black gold-foil-text mt-1">LETÍCIA</h3>
              <p className="font-extrabold text-amber-300 text-base mt-3">
                VIVA, REGISTRE E COMPARTILHE!
              </p>
              <p className="text-xs text-purple-100 mt-1">
                Faça parte das lembranças dos 15 anos da Letícia.
              </p>

              {qrPngUrl && (
                <div className="bg-white p-3 rounded-2xl inline-block my-4 border-2 border-amber-400 shadow-lg">
                  <img src={qrPngUrl} alt="QR Code Mesa" className="w-44 h-44" />
                </div>
              )}

              <div className="text-left bg-white/10 rounded-2xl p-4 text-xs space-y-1.5 text-purple-50">
                <p>
                  <strong>1.</strong> Escaneie o QR Code.
                </p>
                <p>
                  <strong>2.</strong> Entre ou crie sua conta.
                </p>
                <p>
                  <strong>3.</strong> Tire fotos e compartilhe seus momentos.
                </p>
                <p>
                  <strong>4.</strong> Veja suas fotos no telão da festa!
                </p>
              </div>
              <p className="text-xs italic text-amber-200 font-semibold mt-4">
                Vamos construir juntos as lembranças dessa noite mágica!
              </p>
            </div>
          </div>
        )}

        {activeTab === 'export' && (
          <div className="space-y-6">
            <div className="bg-amber-50 border border-amber-300/70 p-4 rounded-2xl flex items-start gap-3 text-xs sm:text-sm text-amber-950">
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-bold">Faça o backup completo apenas após o fim da festa</p>
                <p>
                  Baixar centenas de arquivos consome largura de banda do Cloudinary. Para não travar a memória do navegador, a exportação agora é dividida em <strong>lotes de até 100 fotos</strong> e <strong>20 vídeos</strong> por ZIP.
                </p>
              </div>
            </div>

            {exportProgress && (
              <div className="bg-purple-950 text-amber-200 px-5 py-3 rounded-2xl text-sm font-semibold animate-pulse">
                {exportProgress}
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white/95 p-5 sm:p-6 rounded-3xl shadow-sm border border-purple-100 space-y-4">
                <h2 className="font-bold text-lg text-purple-950">
                  Fotos em Lotes ({totalPhotos} carregadas)
                </h2>
                <p className="text-xs text-slate-500">
                  Cada ZIP reúne até 100 fotos originais para manter o download leve e estável.
                </p>
                {photoBatches.length === 0 ? (
                  <p className="text-sm text-slate-500">Nenhuma foto carregada.</p>
                ) : (
                  <div className="flex flex-wrap gap-2.5">
                    {photoBatches.map((b, idx) => (
                      <button
                        key={idx}
                        disabled={busyAction}
                        onClick={() => handleDownloadZipBatch(allPhotos, 'fotos', b.start, b.end)}
                        className="px-4 py-2.5 rounded-full bg-pink-600 hover:bg-pink-700 text-white font-bold text-xs flex items-center gap-1.5 transition disabled:opacity-60"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Fotos {b.start + 1} a {b.end}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="bg-white/95 p-5 sm:p-6 rounded-3xl shadow-sm border border-purple-100 space-y-4">
                <h2 className="font-bold text-lg text-purple-950">
                  Vídeos em Lotes ({totalVideos} carregados)
                </h2>
                <p className="text-xs text-slate-500">
                  Cada ZIP reúne até 20 vídeos por vez para evitar travamento de memória no computador.
                </p>
                {videoBatches.length === 0 ? (
                  <p className="text-sm text-slate-500">Nenhum vídeo carregado.</p>
                ) : (
                  <div className="flex flex-wrap gap-2.5">
                    {videoBatches.map((b, idx) => (
                      <button
                        key={idx}
                        disabled={busyAction}
                        onClick={() => handleDownloadZipBatch(allVideos, 'videos', b.start, b.end)}
                        className="px-4 py-2.5 rounded-full bg-purple-700 hover:bg-purple-800 text-white font-bold text-xs flex items-center gap-1.5 transition disabled:opacity-60"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Vídeos {b.start + 1} a {b.end}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="bg-white/95 p-5 sm:p-6 rounded-3xl shadow-sm border border-purple-100">
              <h3 className="font-bold text-base text-purple-950 mb-3">
                Histórico de Ações Administrativas
              </h3>
              {adminLogs.length === 0 ? (
                <p className="text-sm text-slate-500">Nenhuma ação administrativa registrada ainda.</p>
              ) : (
                <ul className="divide-y divide-slate-100 text-sm">
                  {adminLogs.slice(0, 20).map((log) => (
                    <li key={log.id} className="py-2.5 flex flex-wrap justify-between gap-2">
                      <span>
                        <strong className="text-purple-900">{log.adminName || 'Admin'}:</strong>{' '}
                        {log.action}
                      </span>
                      <span className="text-xs text-slate-400 shrink-0">
                        {log.createdAt?.toDate
                          ? log.createdAt.toDate().toLocaleString('pt-BR')
                          : ''}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </main>

      {confirmDeletePub && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-fade-in">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full space-y-4 shadow-2xl">
            <h3 className="font-bold text-lg text-slate-900">Excluir publicação?</h3>
            <p className="text-sm text-slate-600">
              Tem certeza que deseja excluir este registro de{' '}
              <strong>{confirmDeletePub.userName}</strong>? Ele será removido imediatamente da galeria e do telão.
            </p>
            <div className="flex gap-3 pt-2">
              <button
                onClick={() => setConfirmDeletePub(null)}
                disabled={busyAction}
                className="flex-1 py-2.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-sm"
              >
                Cancelar
              </button>
              <button
                onClick={handleConfirmDelete}
                disabled={busyAction}
                className="flex-1 py-2.5 rounded-full bg-red-600 hover:bg-red-700 text-white font-bold text-sm"
              >
                {busyAction ? 'Excluindo...' : 'Sim, Excluir'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

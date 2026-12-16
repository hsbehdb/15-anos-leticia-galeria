import React, { useEffect, useState } from 'react';
import { UserCheck, Sparkles, X, KeyRound, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function UsernameModal({ isOpen, onClose, required = false, onOpenAdminCode }) {
  const { profile, hasChosenName, isAdmin, saveChosenUsername } = useAuth();
  const [nameInput, setNameInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setNameInput(hasChosenName && profile?.nome ? profile.nome : '');
      setError('');
    }
  }, [isOpen, hasChosenName, profile]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      setBusy(true);
      await saveChosenUsername(nameInput);
      onClose();
    } catch (err) {
      setError(err.message || 'Não foi possível salvar seu nome completo.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-md p-0 sm:p-4 animate-fade-in">
      <div className="relative w-full max-w-md bg-gradient-to-b from-[#29104d] to-[#140726] text-white rounded-t-3xl sm:rounded-3xl border border-amber-300/35 shadow-[0_20px_60px_rgba(0,0,0,0.65)] overflow-hidden">
        <div className="flex items-center justify-between px-5 sm:px-6 pt-5 pb-3 border-b border-white/10">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-amber-300 animate-pulse" />
            <h2 className="font-serif text-base sm:text-lg font-bold text-amber-200">
              {required ? 'Coloque seu nome completo' : 'Alterar seu nome completo'}
            </h2>
          </div>
          {!required && (
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition"
              aria-label="Fechar"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-4">
          <div className="p-3.5 rounded-2xl bg-gradient-to-r from-amber-400/20 via-purple-500/20 to-pink-500/20 border border-amber-300/35 space-y-1">
            <p className="text-sm sm:text-base font-bold text-amber-300">
              Coloque seu nome completo
            </p>
            <p className="text-xs sm:text-sm text-purple-100/95 leading-relaxed">
              Digite abaixo seu nome e sobrenome para identificar as fotos e vídeos que você publicar na galeria e no telão dos 15 anos da Letícia.
            </p>
          </div>

          {error && (
            <div className="flex items-start gap-2.5 p-3 rounded-2xl bg-red-500/20 border border-red-400/40 text-red-100 text-xs sm:text-sm">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-300 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="block text-xs sm:text-sm font-bold text-amber-200 mb-1.5">
              Coloque seu nome completo *
            </label>
            <div className="relative">
              <UserCheck className="w-4 h-4 text-amber-300 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                required
                autoFocus
                maxLength={50}
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                placeholder="Coloque seu nome completo (Ex: Mariana Silva)"
                className="w-full pl-11 pr-4 py-3.5 rounded-full bg-white/10 border border-amber-300/45 text-white placeholder-purple-300/65 focus:outline-none focus:ring-2 focus:ring-amber-300/50 focus:border-amber-300 transition"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={busy}
            className="w-full py-3.5 rounded-full btn-royal-gold font-bold shadow-lg disabled:opacity-60"
          >
            {busy ? 'Salvando...' : 'Salvar meu nome completo'}
          </button>

          {!isAdmin && onOpenAdminCode && (
            <div className="pt-2 border-t border-white/10 text-center">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenAdminCode();
                }}
                className="inline-flex items-center gap-1.5 text-[11px] text-purple-300/80 hover:text-amber-300 transition"
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>Sou organizador(a) — inserir código ADM</span>
              </button>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}

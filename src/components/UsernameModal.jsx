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
      // Só preenche se o usuário já escolheu um nome anteriormente (modo edição);
      // se for primeiro acesso, começa vazio para não puxar nada do e-mail.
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
      setError(err.message || 'Não foi possível salvar seu nome.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4 animate-fade-in">
      <div className="relative w-full max-w-md bg-gradient-to-b from-[#250f45] to-[#150729] text-white rounded-t-3xl sm:rounded-3xl border border-amber-300/30 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 sm:px-6 pt-5 pb-3 border-b border-white/10">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-amber-300" />
            <h2 className="font-serif text-base sm:text-lg font-bold text-amber-200">
              {required ? 'Escolha seu Nome de Usuário' : 'Alterar Nome de Usuário'}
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
          <p className="text-xs sm:text-sm text-purple-100/90 leading-relaxed">
            Digite o <strong className="text-amber-300">nome ou apelido</strong> que vai aparecer abaixo das suas fotos e vídeos na galeria e no telão da festa:
          </p>

          {error && (
            <div className="flex items-start gap-2.5 p-3 rounded-2xl bg-red-500/20 border border-red-400/40 text-red-100 text-xs sm:text-sm">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-300 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-purple-200 mb-1.5">
              Seu nome para as postagens
            </label>
            <div className="relative">
              <UserCheck className="w-4 h-4 text-amber-300 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                required
                autoFocus
                maxLength={40}
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                placeholder="Ex: Mariana Silva, Tia Neide, Lucas..."
                className="w-full pl-11 pr-4 py-3.5 rounded-full bg-white/10 border border-amber-300/35 text-white placeholder-purple-300/60 focus:outline-none focus:border-amber-300"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={busy}
            className="w-full py-3.5 rounded-full bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 text-purple-950 font-bold shadow-lg shadow-amber-500/25 hover:brightness-105 active:scale-[0.99] transition disabled:opacity-60"
          >
            {busy ? 'Salvando...' : 'Confirmar Nome de Usuário'}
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

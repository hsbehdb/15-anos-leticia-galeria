import React, { useState } from 'react';
import { X, Mail, Lock, User, Sparkles, CheckCircle2, AlertCircle, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function AuthModal({ isOpen, onClose, initialMode = 'login', initialEmail = '', initialPassword = '' }) {
  const { loginWithEmail, registerWithEmail, loginWithGoogle, resetPassword } = useAuth();
  const [mode, setMode] = useState(initialMode);
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState(initialPassword);
  const [confirmPassword, setConfirmPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [lgpdAccepted, setLgpdAccepted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  React.useEffect(() => {
    if (isOpen) {
      setMode(initialMode);
      if (initialEmail) setEmail(initialEmail);
      if (initialPassword) setPassword(initialPassword);
      setError('');
      setInfo('');
    }
  }, [isOpen, initialMode, initialEmail, initialPassword]);

  if (!isOpen) return null;

  const translateFirebaseError = (err) => {
    const code = err?.code || '';
    if (code.includes('user-not-found') || code.includes('invalid-credential')) {
      return 'E-mail ou senha incorretos. Verifique ou crie sua conta.';
    }
    if (code.includes('wrong-password')) return 'Senha incorreta.';
    if (code.includes('email-already-in-use')) return 'Este e-mail já está cadastrado. Tente entrar.';
    if (code.includes('weak-password')) return 'A senha deve ter pelo menos 6 caracteres.';
    if (code.includes('invalid-email')) return 'Digite um endereço de e-mail válido.';
    if (code.includes('popup-closed-by-user')) return 'Login com Google cancelado.';
    return err?.message || 'Ocorreu um erro. Tente novamente.';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');

    try {
      setBusy(true);
      if (mode === 'login') {
        await loginWithEmail(email, password, remember);
        onClose();
      } else if (mode === 'register') {
        if (nome.trim().length < 3) {
          throw new Error('Por favor, coloque seu nome completo.');
        }
        if (password !== confirmPassword) {
          throw new Error('As senhas não coincidem.');
        }
        if (!lgpdAccepted) {
          throw new Error('Aceite os termos de uso e autorização de exibição das imagens na festa.');
        }
        await registerWithEmail({ nome, email, password });
        onClose();
      } else if (mode === 'reset') {
        if (!email.trim()) {
          throw new Error('Informe seu e-mail para receber o link de recuperação.');
        }
        await resetPassword(email);
        setInfo('Enviamos um link de redefinição de senha para o seu e-mail!');
      }
    } catch (err) {
      setError(translateFirebaseError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleGoogle = async () => {
    setError('');
    try {
      setBusy(true);
      await loginWithGoogle();
      onClose();
    } catch (err) {
      setError(translateFirebaseError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-0 sm:p-4 animate-fade-in">
      <div className="relative w-full max-w-md bg-gradient-to-b from-[#240f42] to-[#160829] text-white rounded-t-3xl sm:rounded-3xl border border-amber-300/25 shadow-2xl overflow-hidden max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between px-5 sm:px-6 pt-5 pb-3 border-b border-white/10">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-amber-300" />
            <h2 className="font-serif text-base sm:text-lg font-bold text-amber-200">
              {mode === 'login' && 'Entrar na Festa'}
              {mode === 'register' && 'Criar Conta de Convidado'}
              {mode === 'reset' && 'Recuperar Senha'}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition"
            aria-label="Fechar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-4">
          {error && (
            <div className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-red-500/20 border border-red-400/40 text-red-100 text-sm">
              <AlertCircle className="w-5 h-5 shrink-0 text-red-300 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {info && (
            <div className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-100 text-sm">
              <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-300 mt-0.5" />
              <span>{info}</span>
            </div>
          )}

          {mode !== 'reset' && (
            <>
              <button
                type="button"
                onClick={handleGoogle}
                disabled={busy}
                className="w-full py-3.5 px-4 rounded-full bg-white text-slate-900 font-semibold flex items-center justify-center gap-3 shadow-lg hover:bg-amber-50 active:scale-[0.99] transition disabled:opacity-60"
              >
                <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                  />
                </svg>
                <span>Entrar rapidamente com Google</span>
              </button>

              <div className="relative flex items-center justify-center">
                <div className="border-t border-white/15 w-full" />
                <span className="bg-[#1d0b36] px-3 text-xs uppercase tracking-wider text-purple-200/70">
                  ou com e-mail
                </span>
                <div className="border-t border-white/15 w-full" />
              </div>
            </>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {mode === 'register' && (
              <div>
                <label className="block text-xs font-bold text-amber-200 mb-1">
                  Coloque seu nome completo (aparecerá nas suas fotos)
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-purple-300 absolute left-4 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    maxLength={50}
                    value={nome}
                    onChange={(e) => setNome(e.target.value)}
                    placeholder="Coloque seu nome completo (Ex: Mariana Silva)"
                    className="w-full pl-11 pr-4 py-3 rounded-full bg-white/10 border border-white/20 text-white placeholder-purple-300/60 focus:outline-none focus:border-amber-300"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-purple-200 mb-1">E-mail</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-purple-300 absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="seuemail@exemplo.com"
                  className="w-full pl-11 pr-4 py-3 rounded-full bg-white/10 border border-white/20 text-white placeholder-purple-300/60 focus:outline-none focus:border-amber-300"
                />
              </div>
            </div>

            {mode !== 'reset' && (
              <div>
                <label className="block text-xs font-medium text-purple-200 mb-1">Senha</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-purple-300 absolute left-4 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Mínimo 6 caracteres"
                    className="w-full pl-11 pr-4 py-3 rounded-full bg-white/10 border border-white/20 text-white placeholder-purple-300/60 focus:outline-none focus:border-amber-300"
                  />
                </div>
              </div>
            )}

            {mode === 'register' && (
              <>
                <div>
                  <label className="block text-xs font-medium text-purple-200 mb-1">
                    Confirmar senha
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-purple-300 absolute left-4 top-1/2 -translate-y-1/2" />
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Repita sua senha"
                      className="w-full pl-11 pr-4 py-3 rounded-full bg-white/10 border border-white/20 text-white placeholder-purple-300/60 focus:outline-none focus:border-amber-300"
                    />
                  </div>
                </div>

                <label className="flex items-start gap-2.5 text-xs text-purple-100/90 bg-white/5 p-3 rounded-2xl border border-white/10 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={lgpdAccepted}
                    onChange={(e) => setLgpdAccepted(e.target.checked)}
                    className="mt-0.5 rounded accent-amber-400 w-4 h-4 shrink-0"
                  />
                  <span>
                    Concordo com os Termos de Uso e autorizo o compartilhamento e exibição das minhas fotos e vídeos no telão e galeria oficial dos 15 anos da Letícia (LGPD).
                  </span>
                </label>
              </>
            )}

            {mode === 'login' && (
              <div className="flex items-center justify-between text-xs text-purple-200 pt-1">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={remember}
                    onChange={(e) => setRemember(e.target.checked)}
                    className="rounded accent-amber-400"
                  />
                  <span>Permanecer conectado</span>
                </label>
                <button
                  type="button"
                  onClick={() => setMode('reset')}
                  className="text-amber-300 hover:underline font-medium"
                >
                  Esqueci a senha
                </button>
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full py-3.5 rounded-full bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 text-purple-950 font-bold shadow-lg shadow-amber-500/25 hover:brightness-105 active:scale-[0.99] transition disabled:opacity-60"
            >
              {busy
                ? 'Aguarde...'
                : mode === 'login'
                ? 'Entrar e Compartilhar'
                : mode === 'register'
                ? 'Concluir Cadastro'
                : 'Enviar Link de Recuperação'}
            </button>
          </form>

          <div className="text-center text-sm text-purple-200 pt-2 border-t border-white/10">
            {mode === 'login' ? (
              <p>
                Primeira vez aqui?{' '}
                <button
                  type="button"
                  onClick={() => setMode('register')}
                  className="text-amber-300 font-bold hover:underline"
                >
                  Criar conta gratuita
                </button>
              </p>
            ) : (
              <p>
                Já possui uma conta?{' '}
                <button
                  type="button"
                  onClick={() => setMode('login')}
                  className="text-amber-300 font-bold hover:underline"
                >
                  Fazer login
                </button>
              </p>
            )}
          </div>

          <div className="flex items-center justify-center gap-1.5 text-[11px] text-purple-300/70">
            <ShieldCheck className="w-3.5 h-3.5 text-amber-300/80" />
            <span>Ambiente privado exclusivo para convidados do evento</span>
          </div>
        </div>
      </div>
    </div>
  );
}

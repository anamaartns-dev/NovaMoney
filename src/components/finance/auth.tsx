import { useEffect, useState, type FormEvent } from 'react';
import { Link } from '@tanstack/react-router';
import type { User } from '@supabase/supabase-js';
import { Eye, EyeOff } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { supabase } from '@/integrations/supabase/client';

export function useFinanceAuth() {
    const [user, setUser] = useState<User | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let active = true;
        supabase.auth.getSession().then(({ data }) => {
            if (!active) return;
            setUser(data.session?.user ?? null);
            setLoading(false);
        });
        const { data } = supabase.auth.onAuthStateChange((_event, session) => {
            setUser(session?.user ?? null);
            setLoading(false);
        });
        return () => {
            active = false;
            data.subscription.unsubscribe();
        };
    }, []);

    return { user, loading };
}

export function AccountDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
    const { user } = useFinanceAuth();
    const [mode, setMode] = useState<'login' | 'signup'>('login');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [busy, setBusy] = useState(false);
    const [message, setMessage] = useState('');

    async function submit(e: FormEvent) {
        e.preventDefault();
        setBusy(true);
        setMessage('');
        const cleanEmail = email.trim();
        const res =
            mode === 'login'
                ? await supabase.auth.signInWithPassword({ email: cleanEmail, password })
                : await supabase.auth.signUp({ email: cleanEmail, password });
        setBusy(false);
        if (res.error) {
            setMessage(res.error.message);
            return;
        }
        if (mode === 'signup' && !res.data.session) {
            setMessage('Conta criada! Verifique seu e-mail para confirmar.');
            return;
        }
        setMessage('');
        onClose();
    }

    return (
        <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
            <DialogContent>
                {user ? (
                    <>
                        <DialogTitle>Sua conta</DialogTitle>
                        <DialogDescription>Conectado como {user.email}.</DialogDescription>
                        <button
                            className="primary-button"
                            onClick={async () => {
                                await supabase.auth.signOut();
                                onClose();
                            }}
                        >
                            Sair da conta
                        </button>
                    </>
                ) : (
                    <>
                        <DialogTitle>{mode === 'login' ? 'Entrar na Nova Money' : 'Criar conta'}</DialogTitle>
                        <DialogDescription>
                            Use seu e-mail e senha para acessar suas finanças de forma segura.
                        </DialogDescription>
                        <form className="transaction-form" onSubmit={submit}>
                            <label>
                                E-mail
                                <input
                                    type="email"
                                    required
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    placeholder="voce@email.com"
                                />
                            </label>

                            <label>
                                Senha
                                <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                                    <input
                                        type={showPassword ? 'text' : 'password'}
                                        required
                                        minLength={6}
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        placeholder="Mínimo 6 caracteres"
                                        style={{ width: '100%', paddingRight: '42px' }}
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword((v) => !v)}
                                        aria-label={showPassword ? 'Ocultar senha' : 'Ver senha'}
                                        title={showPassword ? 'Ocultar senha' : 'Ver senha'}
                                        style={{
                                            position: 'absolute',
                                            right: '10px',
                                            background: 'transparent',
                                            border: 'none',
                                            cursor: 'pointer',
                                            display: 'flex',
                                            alignItems: 'center',
                                            color: 'inherit',
                                            opacity: 0.7,
                                        }}
                                    >
                                        {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                                    </button>
                                </div>
                            </label>

                            <button className="primary-button" type="submit" disabled={busy}>
                                {busy ? 'Aguarde…' : mode === 'login' ? 'Entrar' : 'Criar conta'}
                            </button>
                        </form>

                        {message && (
                            <p role="status" className="info-box" style={{ marginTop: '10px' }}>
                                {message}
                            </p>
                        )}

                        <button
                            type="button"
                            className="text-link"
                            style={{ marginTop: '8px' }}
                            onClick={() => {
                                setMessage('');
                                setMode(mode === 'login' ? 'signup' : 'login');
                            }}
                        >
                            {mode === 'login' ? 'Não tem conta? Criar agora' : 'Já tem conta? Entrar'}
                        </button>
                    </>
                )}
            </DialogContent>
        </Dialog>
    );
}

export function PasswordReset() {
    const [recovery, setRecovery] = useState(false);
    const [message, setMessage] = useState('');
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        let active = true;
        if (window.location.hash.includes('type=recovery')) {
            setRecovery(true);
        }
        const {
            data: { subscription },
        } = supabase.auth.onAuthStateChange((event) => {
            if (active && event === 'PASSWORD_RECOVERY') {
                setRecovery(true);
            }
        });
        return () => {
            active = false;
            subscription.unsubscribe();
        };
    }, []);

    return (
        <div className="reset-shell">
            <div className="panel settings-panel">
                <h1>Nova senha</h1>
                <p>Nova Money — seu dinheiro, com mais propósito.</p>
                {recovery ? (
                    <form
                        className="transaction-form"
                        onSubmit={async (e) => {
                            e.preventDefault();
                            setBusy(true);
                            const d = new FormData(e.currentTarget);
                            const password = String(d.get('password'));
                            if (password !== d.get('confirmation')) {
                                setMessage('As senhas precisam ser iguais.');
                                setBusy(false);
                                return;
                            }
                            try {
                                const { error } = await supabase.auth.updateUser({ password });
                                setMessage(
                                    error
                                        ? 'Não foi possível atualizar a senha. Solicite um novo link.'
                                        : 'Senha atualizada com sucesso.',
                                );
                            } catch {
                                setMessage('Não foi possível conectar. Tente novamente.');
                            } finally {
                                setBusy(false);
                            }
                        }}
                    >
                        <label>
                            Nova senha
                            <input name="password" type="password" minLength={8} required autoComplete="new-password" />
                        </label>
                        <label>
                            Confirme a nova senha
                            <input
                                name="confirmation"
                                type="password"
                                minLength={8}
                                required
                                autoComplete="new-password"
                            />
                        </label>
                        <button className="primary-button" disabled={busy}>
                            Salvar nova senha
                        </button>
                    </form>
                ) : (
                    <div className="info-box">
                        Abra o link de recuperação recebido por e-mail. Se ele expirou, solicite outro na opção
                        “Esqueci minha senha”.
                    </div>
                )}
                {message && (
                    <p role="status" className="info-box">
                        {message}
                    </p>
                )}
                <Link to="/" className="text-link">
                    Voltar para a Nova Money
                </Link>
            </div>
        </div>
    );
}

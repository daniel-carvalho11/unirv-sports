'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AthleticFromApi, ApiError, getAthletics, loginRequest, registerRequest, UserRoleType } from '@/lib/api';
import { LOGIN_ENABLED } from '@/lib/launch';

interface AuthModalProps {
  isOpen: boolean;
  type: 'login' | 'register';
  onClose: () => void;
  onSwitchType: (type: 'login' | 'register') => void;
}

type Field = 'name' | 'email' | 'password' | 'athleticsId';
type FieldErrors = Partial<Record<Field, string>>;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Mesmas regras do DTO da API, checadas antes de enviar para o usuário ver o erro na hora, ao lado do campo
// (pesquisa: "mensagem de erro do cadastro não dizia qual campo estava errado")
function validate(
  type: 'login' | 'register',
  values: { name: string; email: string; password: string; role: UserRoleType; athleticsId: number | null },
) {
  const errors: FieldErrors = {};
  if (type === 'register' && !values.name.trim()) errors.name = 'Informe seu nome completo.';
  if (type === 'register' && values.name.trim().length > 100) errors.name = 'O nome deve ter no máximo 100 caracteres.';
  if (!values.email.trim()) errors.email = 'Informe seu e-mail.';
  else if (!EMAIL_PATTERN.test(values.email.trim())) errors.email = 'E-mail inválido. Use o formato nome@dominio.com.';
  if (!values.password) errors.password = 'Informe sua senha.';
  else if (type === 'register' && values.password.length < 8)
    errors.password = `A senha precisa ter pelo menos 8 caracteres (faltam ${8 - values.password.length}).`;
  if (type === 'register' && values.role === 'ATHLETE' && !values.athleticsId) errors.athleticsId = 'Escolha a sua atlética.';
  return errors;
}

const inputBase = 'w-full text-base sm:text-sm rounded-xl border bg-slate-800 text-white py-3 px-4 outline-none transition-colors';

function inputClass(hasError: boolean) {
  return `${inputBase} ${hasError ? 'border-red-400 focus:border-red-300' : 'border-slate-700 focus:border-unirv-green'}`;
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="mt-1.5 text-sm font-semibold text-red-300">
      {message}
    </p>
  );
}

export function AuthModal({ isOpen, type, onClose, onSwitchType }: AuthModalProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState<UserRoleType>('VISITOR');
  const [athletics, setAthletics] = useState<AthleticFromApi[]>([]);
  const [athleticsId, setAthleticsId] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [registered, setRegistered] = useState(false);
  const [justRegistered, setJustRegistered] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  const router = useRouter();

  // IDs das atléticas vêm do banco: uma lista fixa no front fica dessincronizada do seed
  useEffect(() => {
    if (!isOpen || type !== 'register' || athletics.length > 0) return;
    getAthletics()
      .then((data) => {
        setAthletics(data);
        setAthleticsId((current) => current ?? data[0]?.id ?? null);
      })
      .catch(() => setError('Não foi possível carregar a lista de atléticas. Verifique sua conexão e tente de novo.'));
  }, [isOpen, type, athletics.length]);

  // Trocar entre login/cadastro limpa os erros da outra tela
  const [shownType, setShownType] = useState(type);
  if (shownType !== type) {
    setShownType(type);
    setError(null);
    setFieldErrors({});
  }

  if (!isOpen) return null;

  // Diretoria e mesário não se cadastram por aqui: o ADMIN promove o usuário depois
  const showAthleticSelect = role === 'ATHLETE';

  // Corrigiu o campo: some o erro dele
  const clearFieldError = (field: Field) => setFieldErrors((prev) => ({ ...prev, [field]: undefined }));

  const focusFirstError = (errors: FieldErrors) => {
    const first = (['name', 'email', 'password', 'athleticsId'] as Field[]).find((f) => errors[f]);
    if (first) formRef.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setJustRegistered(false);

    const errors = validate(type, { name, email, password, role, athleticsId });
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      setError('Corrija os campos destacados em vermelho.');
      focusFirstError(errors);
      return;
    }

    setLoading(true);
    try {
      if (type === 'login') {
        // A função loginRequest já trata o armazenamento seguro do token e do usuário completo (com a atlética) no localStorage
        await loginRequest(email, password);
        onClose();
        router.push('/dashboard');
      } else {
        await registerRequest({
          name,
          email,
          password,
          role,
          ...(showAthleticSelect && athleticsId && { athleticsId }),
        });
        if (LOGIN_ENABLED) {
          setPassword('');
          setJustRegistered(true);
          onSwitchType('login');
        } else {
          setRegistered(true);
        }
      }
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        const serverFields = err.fields as FieldErrors;
        if (Object.keys(serverFields).length > 0) {
          setFieldErrors(serverFields);
          setError('Corrija os campos destacados em vermelho.');
          focusFirstError(serverFields);
        } else if (err.status === 401) {
          setError('E-mail ou senha incorretos. Confira os dados e tente de novo.');
        } else {
          setError(err.message);
        }
      } else {
        setError('Não foi possível conectar ao servidor. Verifique sua internet e tente novamente.');
      }
    } finally {
      setLoading(false);
    }
  };

  const describedBy = (field: Field, hint?: string) =>
    [fieldErrors[field] ? `${field}-error` : null, hint].filter(Boolean).join(' ') || undefined;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-title"
    >
      <div className="relative w-full max-w-md max-h-[92vh] overflow-y-auto bg-slate-900 rounded-3xl border border-slate-800 p-6 sm:p-8 shadow-2xl">
        <button
          onClick={onClose}
          type="button"
          aria-label="Fechar"
          className="absolute top-4 right-4 w-9 h-9 rounded-full text-slate-300 hover:text-white hover:bg-slate-800 transition-colors"
        >
          ✕
        </button>

        {registered ? (
          <div className="text-center py-4">
            <h3 id="auth-title" className="text-2xl font-black text-white mb-2">
              Cadastro realizado!
            </h3>
            <p className="text-base text-slate-300 mb-6">
              Sua conta foi criada. O acesso à plataforma será liberado no lançamento oficial. Fique de olho no contador!
            </p>
            <button
              type="button"
              onClick={() => {
                setRegistered(false);
                onClose();
              }}
              className="w-full py-3.5 bg-unirv-green hover:bg-unirv-mid-green text-slate-950 font-bold text-sm uppercase tracking-wider rounded-xl"
            >
              Fechar
            </button>
          </div>
        ) : (
          <>
            <h3 id="auth-title" className="text-2xl font-black text-white mb-1">
              {type === 'login' ? 'Entrar na plataforma' : 'Criar nova conta'}
            </h3>
            <p className="text-sm text-slate-300 mb-5">
              {type === 'login'
                ? 'Use o e-mail e a senha do seu cadastro.'
                : 'Leva menos de um minuto. Todos os campos são obrigatórios.'}
            </p>

            {justRegistered && type === 'login' && (
              <div
                role="status"
                className="mb-4 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-sm font-semibold"
              >
                Conta criada com sucesso! Agora digite sua senha para entrar.
              </div>
            )}

            {error && (
              <div role="alert" className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-sm font-semibold">
                {error}
              </div>
            )}

            <form ref={formRef} onSubmit={handleSubmit} className="space-y-4" noValidate>
              {type === 'register' && (
                <>
                  <div>
                    <label htmlFor="name" className="block text-xs font-bold text-slate-200 uppercase mb-1">
                      Nome completo
                    </label>
                    <input
                      id="name"
                      name="name"
                      type="text"
                      autoComplete="name"
                      value={name}
                      onChange={(e) => {
                        setName(e.target.value);
                        clearFieldError('name');
                      }}
                      placeholder="Seu nome completo"
                      aria-invalid={!!fieldErrors.name}
                      aria-describedby={describedBy('name')}
                      className={inputClass(!!fieldErrors.name)}
                    />
                    <FieldError id="name-error" message={fieldErrors.name} />
                  </div>

                  <div>
                    <label htmlFor="role" className="block text-xs font-bold text-slate-200 uppercase mb-1">
                      Tipo de perfil
                    </label>
                    <select id="role" value={role} onChange={(e) => setRole(e.target.value as UserRoleType)} className={inputClass(false)}>
                      <option value="VISITOR">Aluno / Torcedor (acompanhar jogos)</option>
                      <option value="ATHLETE">Atleta Universitário (se inscrever em modalidades)</option>
                    </select>
                  </div>

                  {showAthleticSelect && (
                    <div>
                      <label htmlFor="athleticsId" className="block text-xs font-bold text-slate-200 uppercase mb-1">
                        Sua atlética
                      </label>
                      <select
                        id="athleticsId"
                        name="athleticsId"
                        value={athleticsId ?? ''}
                        onChange={(e) => {
                          setAthleticsId(Number(e.target.value));
                          clearFieldError('athleticsId');
                        }}
                        aria-invalid={!!fieldErrors.athleticsId}
                        aria-describedby={describedBy('athleticsId')}
                        className={inputClass(!!fieldErrors.athleticsId)}
                      >
                        {athletics.map((ath) => (
                          <option key={ath.id} value={ath.id}>
                            {ath.name} ({ath.degreeProgram})
                          </option>
                        ))}
                      </select>
                      <FieldError id="athleticsId-error" message={fieldErrors.athleticsId} />
                    </div>
                  )}
                </>
              )}

              <div>
                <label htmlFor="email" className="block text-xs font-bold text-slate-200 uppercase mb-1">
                  E-mail
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    clearFieldError('email');
                  }}
                  placeholder="seuemail@unirv.edu.br"
                  aria-invalid={!!fieldErrors.email}
                  aria-describedby={describedBy('email')}
                  className={inputClass(!!fieldErrors.email)}
                />
                <FieldError id="email-error" message={fieldErrors.email} />
              </div>

              <div>
                <label htmlFor="password" className="block text-xs font-bold text-slate-200 uppercase mb-1">
                  Senha
                </label>
                <div className="relative">
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={type === 'login' ? 'current-password' : 'new-password'}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      clearFieldError('password');
                    }}
                    placeholder="••••••••"
                    aria-invalid={!!fieldErrors.password}
                    aria-describedby={describedBy('password', type === 'register' ? 'password-hint' : undefined)}
                    className={`${inputClass(!!fieldErrors.password)} pr-20`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 px-2 py-1 text-xs font-bold text-slate-300 hover:text-white"
                  >
                    {showPassword ? 'Ocultar' : 'Mostrar'}
                  </button>
                </div>
                {type === 'register' && !fieldErrors.password && (
                  <p id="password-hint" className="mt-1.5 text-sm text-slate-400">
                    Mínimo de 8 caracteres.
                  </p>
                )}
                <FieldError id="password-error" message={fieldErrors.password} />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 bg-unirv-green hover:bg-unirv-mid-green text-slate-950 font-bold text-sm uppercase tracking-wider rounded-xl shadow-lg transition-all duration-200 mt-2 disabled:opacity-50"
              >
                {loading ? 'Aguarde...' : type === 'login' ? 'Entrar na Plataforma' : 'Concluir Cadastro'}
              </button>
            </form>

            {LOGIN_ENABLED && (
              <div className="pt-5 mt-5 border-t border-slate-800 text-center">
                <p className="text-sm text-slate-300">
                  {type === 'login' ? 'Ainda não tem conta?' : 'Já possui uma conta?'}{' '}
                  <button
                    type="button"
                    onClick={() => onSwitchType(type === 'login' ? 'register' : 'login')}
                    className="font-bold text-unirv-green hover:underline"
                  >
                    {type === 'login' ? 'Cadastre-se' : 'Entrar'}
                  </button>
                </p>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

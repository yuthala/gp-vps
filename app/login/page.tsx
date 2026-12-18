"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import LoginForm from "@/app/ui/login-form";

// Импортируем изолированные сетевые функции
import { 
  loginUser, 
  signUpUser, 
  sendForgotPasswordLink, 
  resendVerificationEmail 
} from "@/app/lib/loginActions/loginActions";

export default function LoginPage() {
  const router = useRouter();
  
  // Общие состояния для уведомлений и ошибок
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [unverifiedEmail, setUnverifiedEmail] = useState<string | null>(null);
  const [resendLoading, setResendLoading] = useState(false);

  // Состояния для переключения в режим "Забыли пароль"
  const [isForgotPasswordMode, setIsForgotPasswordMode] = useState(false);
  const [forgotPasswordLoading, setForgotPasswordLoading] = useState(false);

  // ЗАЩИТА ОТ БОТОВ: Скрытая ловушка Honeypot
  const [botTrap, setBotTrap] = useState(""); 

  // 1. ОБРАБОТЧИК: Вход в аккаунт (Login)
  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setInfo(null);

    if (botTrap) return setError("Доступ заблокирован: подозрительная активность");

    setLoading(true);
    const form = new FormData(e.currentTarget);
    const email = String(form.get("email") || "").trim();
    const password = String(form.get("password") || "");

    try {
      await loginUser(email, password);
      router.push('/dashboard');
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } catch (err: any) {
      setError(err.message);
      if (err.message === 'Email not verified') {
        setUnverifiedEmail(email);
      }
    } finally {
      setLoading(false);
    }
  }

  // 2. ОБРАБОТЧИК: Регистрация нового пользователя (Sign Up)
  async function handleSignUp(e: FormEvent<HTMLFormElement>): Promise<boolean> {
    e.preventDefault();
    setError(null);
    setInfo(null);

    if (botTrap) {
      setError("Доступ заблокирован: подозрительная активность");
      return false;
    }

    setLoading(true);
    const form = new FormData(e.currentTarget);
    const phone = String(form.get('phone') || '').trim();
    const email = String(form.get('email') || '').trim();
    const password = String(form.get('password') || '');
    const confirmPassword = String(form.get('confirmPassword') || '');
    const consentAccepted = form.get('consentAccepted') === 'on';

    if (password !== confirmPassword) {
      setError('Passwords do not match');
      setLoading(false);
      return false;
    }

    try {
      const body = await signUpUser({ phone, email, password, consentAccepted });

      if (body?.verifyUrl) {
        if (body.emailSent) {
          setInfo('Verification link sent — check your email.');
        } else {
          setError('Аккаунт создан, но письмо для подтверждения не отправлено. Попробуйте отправить его повторно.');
          setUnverifiedEmail(email);
        }
        return true;
      } else {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const res = await signIn('credentials', { redirect: false, email, password } as any);
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        if (res && (res as any).ok) router.push('/dashboard');
        else setError('Sign up succeeded but auto-login failed');
      }
      return false;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } catch (err: any) {
      setError(err.message);
      return false;
    } finally {
      setLoading(false);
    }
  }

  // 3. ОБРАБОТЧИК: Запрос ссылки на восстановление пароля (Forgot Password)
  async function handleForgotPasswordSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setInfo(null);

    if (botTrap) return;

    setForgotPasswordLoading(true);
    const form = new FormData(e.currentTarget);
    const email = String(form.get("email") || "").trim().toLowerCase();

    try {
      // Отправляем запрос строго на /api/auth/forgot-password через утилиту
      await sendForgotPasswordLink(email);
      setInfo('Ссылка для восстановления пароля отправлена на ваш Email.');
      setIsForgotPasswordMode(false); // Возвращаем пользователя к экрану входа
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } catch (err: any) {
      setError(err.message);
    } file: {
      setForgotPasswordLoading(false);
    }
  }

  // 4. ОБРАБОТЧИК: Повторная отправка письма подтверждения email
  async function handleResendEmail() {
    if (!unverifiedEmail) return;
    setResendLoading(true);
    try {
      await resendVerificationEmail(unverifiedEmail);
      setInfo('Письмо с подтверждением отправлено — проверьте почту.');
      setUnverifiedEmail(null);
      setError(null);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } catch (err: any) {
      setError(err.message);
    } finally {
      setResendLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen justify-center items-start p-6 pt-8 md:pt-20">
      <div className="w-full sm:w-95 flex flex-col justify-center">
        
        {/* СКРЫТОЕ ПОЛЕ ДЛЯ ЗАЩИТЫ ОТ БОТОВ (HONEYPOT) */}
        <div className="opacity-0 absolute -z-10 pointer-events-none" aria-hidden="true">
          <input
            type="text"
            name="middle_name"
            value={botTrap}
            onChange={(e) => setBotTrap(e.target.value)}
            tabIndex={-1}
            autoComplete="off"
          />
        </div>

        {/* УСЛОВНЫЙ РЕНДЕРИНГ ЭКРАНОВ */}
        {isForgotPasswordMode ? (
          /* ─── ЭКРАН 1: ВОССТАНОВЛЕНИЕ ПАРОЛЯ ─── */
          <div className="flex-1 rounded-lg bg-gray-50 border border-gray-200 px-6 py-8 text-base">
            <h1 className="pb-3 text-2xl font-semibold text-foreground">Восстановление пароля</h1>
            <p className="text-base text-gray-500 mb-4">Введите ваш E-mail, и мы отправим ссылку для сброса пароля.</p>
            
            {/* Эта форма вызывает строго предназначенный метод handleForgotPasswordSubmit */}
            <form onSubmit={handleForgotPasswordSubmit} className="grid gap-4">
              <label className="grid gap-1 text-base font-medium pb-4">
                E-mail
                <input 
                  name="email" 
                  type="email" 
                  required 
                  className="rounded-md border border-gray-300 px-3 py-2 text-base outline-none focus:border-green-500" 
                  placeholder="email@domain.com"
                />
              </label>
              
              <button 
                type="submit" 
                disabled={forgotPasswordLoading}
                className="w-full rounded-md bg-green-600 py-2 text-base font-semibold text-white hover:bg-green-500 disabled:opacity-50 transition-colors"
              >
                {forgotPasswordLoading ? 'Отправка...' : 'Сбросить пароль'}
              </button>

              <button 
                type="button" 
                onClick={() => {
                  setError(null);
                  setInfo(null);
                  setIsForgotPasswordMode(false);
                }}
                className="text-base font-semibold text-gray-500 hover:text-gray-700 text-center underline mt-1"
              >
                Вернуться к авторизации
              </button>
            </form>
          </div>
        ) : (
          /* ─── ЭКРАН 2: ВХОД И РЕГИСТРАЦИЯ (ОСНОВНОЙ) ─── */
          <div className="relative">
            <LoginForm 
							onSubmit={handleSubmit} 
							onSignUp={handleSignUp}
							onForgotPassword={() => {
								setError(null);
								setInfo(null);
								setIsForgotPasswordMode(true);
							}}
						/>
          </div>
        )}

        {/* ВЫВОД ОШИБОК И ИНФОРМАЦИИ */}
        {error && (
          <div className="pt-3 px-1">
            <p className="text-sm text-red-600">{error}</p>
            {unverifiedEmail && (
              <button
                onClick={handleResendEmail}
                disabled={resendLoading}
                className="pt-2 text-sm text-indigo-600 hover:text-indigo-500 underline disabled:opacity-50 block"
              >
                {resendLoading ? 'Отправка...' : 'Отправить письмо повторно'}
              </button>
            )}
          </div>
        )}

        {info && <p className="pt-3 px-1 text-sm text-green-600">{info}</p>}
        {loading && !isForgotPasswordMode && <p className="pt-3 px-1 text-sm text-gray-600">Processing…</p>}
      </div>
    </div>
  );
}

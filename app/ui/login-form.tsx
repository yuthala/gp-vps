"use client";
//import { lusitana } from '@/app/ui/fonts';
import React from 'react';
import {
  AtSymbolIcon,
  KeyIcon,
  //ExclamationCircleIcon,
} from '@heroicons/react/24/outline';
import { ArrowRightIcon } from '@heroicons/react/20/solid';
import Link from 'next/link';
import { Button } from './button-login';

function formatPhone(value: string) {
  let digits = value.replace(/\D/g, '');
  if (value.startsWith('+7') || (digits.length === 11 && /^[78]/.test(digits))) {
    digits = digits.slice(1);
  }
  digits = digits.slice(0, 10);

  let formatted = `+7(${digits.slice(0, 3)}`;
  if (digits.length >= 3) formatted += ')';
  if (digits.length > 3) formatted += `-${digits.slice(3, 6)}`;
  if (digits.length > 6) formatted += ` ${digits.slice(6, 8)}`;
  if (digits.length > 8) formatted += ` ${digits.slice(8, 10)}`;
  return formatted;
}

export default function LoginForm({
  onSubmit,
  onSignUp,
  onForgotPassword,
}: {
  onSubmit?: (e: React.FormEvent<HTMLFormElement>) => void;
  onSignUp?: (e: React.FormEvent<HTMLFormElement>) => Promise<boolean>;
  onForgotPassword?: () => void;
}) {
  const [isSignUp, setIsSignUp] = React.useState(false);
  const [phone, setPhone] = React.useState('');
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [confirmPassword, setConfirmPassword] = React.useState('');
  const [consentAccepted, setConsentAccepted] = React.useState(false);
  const canSignUp =
    /^\+7\(\d{3}\)-\d{3} \d{2} \d{2}$/.test(phone) &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) &&
    password.length >= 6 &&
    confirmPassword.length >= 6 &&
    password === confirmPassword &&
    consentAccepted;

  const handleFormSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    if (!isSignUp) {
      onSubmit?.(event);
      return;
    }

    const shouldReturnToSignIn = await onSignUp?.(event);
    if (shouldReturnToSignIn) {
      setIsSignUp(false);
      setConsentAccepted(false);
    }
  };

  return (
    <form onSubmit={handleFormSubmit} className="space-y-3">
      <div className="flex-1 rounded-lg bg-gray-50 border border-gray-200 px-6 pb-4 pt-8">
        <h1 className="pb-3 text-2xl font-semibold text-foreground">
          {isSignUp ? 'Зарегистрироваться' : 'Введите ваш логин и пароль'}
        </h1>
        {isSignUp && (
          <div>
            <label
              className="py-2 block font-medium text-foreground"
              htmlFor="phone"
            >
              Телефон
            </label>
            <div className="relative">
              <input
                className="peer block w-full rounded-md border border-gray-300 px-3 py-2 text-base outline-none focus:border-green-500 placeholder:text-gray-500"
                id="phone"
                type="tel"
                name="phone"
                placeholder="+7(999)-123 45 67"
                value={phone}
                onChange={(event) => setPhone(formatPhone(event.target.value))}
                pattern={String.raw`\+7\(\d{3}\)-\d{3} \d{2} \d{2}`}
                title="Введите номер в формате +7(999)-123 45 67"
                autoComplete="tel"
                required
              />
            </div>
          </div>
        )}
        <div className="w-full pt-4 text-base">
          <div>
            <label
              className="py-2 block font-medium text-foreground"
              htmlFor="email"
            >
              Электронная почта
            </label>
            <div className="relative">
              <input
                className="peer block w-full rounded-md border border-gray-300 py-2.25 pl-10 text-base outline-none focus:border-green-500 placeholder:text-gray-500"
                id="email"
                type="email"
                name="email"
                placeholder="Ваша электронная почта"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />
              <AtSymbolIcon className="pointer-events-none absolute left-3 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-gray-500 peer-focus:text-gray-900" />
            </div>
          </div>
          <div className="pt-4">
            <label
              className="py-2 block font-medium text-foreground"
              htmlFor="password"
            >
              Пароль
            </label>
            <div className="relative">
              <input
                className="peer block w-full rounded-md border border-gray-300 py-2.25 pl-10 text-base outline-none focus:border-green-500 placeholder:text-gray-500"
                id="password"
                type="password"
                name="password"
                placeholder="Ваш пароль"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
                minLength={6}
              />
              <KeyIcon className="pointer-events-none absolute left-3 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-gray-500 peer-focus:text-gray-900" />
            </div>
          </div>
          {isSignUp && (
            <div className="pt-4">
              <label
                className="py-2 block font-medium text-foreground"
                htmlFor="confirmPassword"
              >
                Подтверждение пароля
              </label>
              <div className="relative">
                <input
                  className="peer block w-full rounded-md border border-gray-300 py-2.25 pl-10 text-base outline-none focus:border-green-500 placeholder:text-gray-500"
                  id="confirmPassword"
                  type="password"
                  name="confirmPassword"
                  placeholder="Повторите пароль"
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  required
                  minLength={6}
                />
                <KeyIcon className="pointer-events-none absolute left-3 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-gray-500 peer-focus:text-gray-900" />
              </div>
            </div>
          )}
        </div>

        {isSignUp && (
          <label className="flex items-start gap-2 pt-4 text-sm text-gray-700">
            <input
              type="checkbox"
              name="consentAccepted"
              checked={consentAccepted}
              onChange={(event) => setConsentAccepted(event.target.checked)}
              className="mt-1 h-4 w-4 shrink-0 rounded border-gray-300 text-green-600 focus:ring-green-500"
              required
            />
            <span>
              <span>
                Нажимая на кнопку <span className="font-bold">&quot;Зарегистрироваться&quot;</span>, подтверждаю свое
              </span>
              <Link
                href="/pdf/agreement_pd.pdf"
                className="text-green-600 underline"
                target="_blank"
                rel="noopener noreferrer"
              >
                &nbsp;Согласие на обработку персональных данных
              </Link>
              .
            </span>
          </label>
        )}

        {!isSignUp && (
          <div className="flex pt-4">
            <button
              type="button"
              onClick={() => onForgotPassword?.()}
              className="text-base text-green-600 hover:text-green-500 underline"
            >
              Забыли пароль?
            </button>
          </div>
        )}

        <div className="pt-8">
          <Button
            type="submit"
            disabled={isSignUp && !canSignUp}
            className="w-full text-lg font-medium flex items-center justify-center gap-2 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <span className="text-lg font-semibold">{isSignUp ? 'Зарегистрироваться' : 'Войти'}</span>
            <ArrowRightIcon className="h-5 w-5 text-gray-50" />
          </Button>
        </div>
        <div className="pt-5 text-center text-base">
          <button
            type="button"
            onClick={() => {
              setIsSignUp((current) => !current);
              setConsentAccepted(false);
            }}
            className="text-green-600 hover:underline font-semibold"
          >
            {isSignUp ? 'Назад на страницу входа' : 'Я - новый покупатель'}
          </button>
        </div>
        <div className="flex h-8 items-end space-x-1">
          {/* Add form errors here */}
        </div>
      </div>
    </form>
  );
}
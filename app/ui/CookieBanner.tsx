'use client';

import { useSyncExternalStore } from 'react';
import Link from 'next/link';
import Button from '@/app/ui/Button';

const consentKey = 'cookie-notice-accepted';
const consentChangeEvent = 'cookie-notice-consent-change';

function subscribe(onStoreChange: () => void) {
  window.addEventListener(consentChangeEvent, onStoreChange);
  window.addEventListener('storage', onStoreChange);

  return () => {
    window.removeEventListener(consentChangeEvent, onStoreChange);
    window.removeEventListener('storage', onStoreChange);
  };
}

function getConsentSnapshot() {
  return localStorage.getItem(consentKey) === 'true';
}

function getServerSnapshot() {
  return true;
}

export default function CookieBanner() {
  const hasAcceptedCookies = useSyncExternalStore(
    subscribe,
    getConsentSnapshot,
    getServerSnapshot,
  );

  const handleAccept = () => {
    localStorage.setItem(consentKey, 'true');
    window.dispatchEvent(new Event(consentChangeEvent));
  };

  if (hasAcceptedCookies) return null;

  return (
    <aside
      aria-label="Уведомление об использовании файлов cookie"
      className="cookie-banner-enter fixed inset-x-0 bottom-0 z-[100] bg-(--accent) text-(--foreground) shadow-[0_-4px_20px_rgba(6,73,41,0.12)]"
    >
      <div className="mx-auto flex max-w-7xl flex-col items-start gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:px-6">
        <p className="m-0 text-left text-xs leading-relaxed sm:text-sm">
          Для повышения удобства работы с сайтом используются файлы cookie. Продолжая навигацию по сайту, вы соглашаетесь с{' '}
          <Link
            href="/pdf/policy.pdf"
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-2 hover:opacity-80"
          >
            Политикой безопасности
          </Link>
        </p>
        <Button
          type="button"
          onClick={handleAccept}
          height={40}
          color="#064929"
          backgroundColor="#D3D34F"
          borderColor="#064929"
          className="shrink-0 self-end whitespace-nowrap text-sm font-semibold hover:opacity-90 hover:shadow-md active:opacity-100 sm:self-center"
        >
          Хорошо
        </Button>
      </div>
    </aside>
  );
}

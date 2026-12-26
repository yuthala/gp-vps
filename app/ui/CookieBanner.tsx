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
  return sessionStorage.getItem(consentKey) === 'true';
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
    sessionStorage.setItem(consentKey, 'true');
    window.dispatchEvent(new Event(consentChangeEvent));
  };

  if (hasAcceptedCookies) return null;

  return (
    <aside
      aria-label="Уведомление об использовании файлов cookie"
      className="cookie-banner-enter fixed inset-x-0 bottom-0 z-100 bg-(--accent) text-foreground shadow-[0_-4px_20px_rgba(6,73,41,0.12)]"
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:gap-6 sm:px-6">
        <p className="m-0 min-w-0 flex-1 text-left text-sm leading-relaxed sm:text-base">
          Для повышения удобства работы с сайтом используются файлы cookie. Продолжая пользоваться сайтом, вы соглашаетесь с{' '}
          <Link
            href="/pdf/policy.pdf"
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-2 hover:opacity-80"
          >
            Политикой обработки персональных данных.
          </Link>
        </p>
        <Button
          type="button"
          onClick={handleAccept}
          height={40}
          color="#F2F9ED"
          backgroundColor="#40AD52"
          borderColor="#064929"
          className="ml-auto shrink-0 self-center whitespace-nowrap text-sm font-semibold hover:opacity-90 hover:shadow-md active:opacity-100"
        >
          Хорошо
        </Button>
      </div>
    </aside>
  );
}

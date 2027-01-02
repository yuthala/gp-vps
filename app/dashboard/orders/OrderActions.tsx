'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowDownTrayIcon,
  EyeIcon,
  XMarkIcon,
} from '@heroicons/react/24/outline';
import { useEffect, useId, useRef, useState } from 'react';

interface OrderActionsProps {
  orderId: string;
  orderNumber: string;
  yandexRequestId: string | null;
  yandexCancellationStatus: string | null;
  deliveryCancelled: boolean;
}

interface OrderItem {
  item_id: string;
  description: string;
  quantity: number;
  price_at_purchase: number;
}

function isOrderItemsResponse(value: unknown): value is { items: OrderItem[] } {
  return (
    typeof value === 'object' &&
    value !== null &&
    'items' in value &&
    Array.isArray(value.items) &&
    value.items.every(
      (item) =>
        typeof item === 'object' &&
        item !== null &&
        'item_id' in item &&
        typeof item.item_id === 'string' &&
        'description' in item &&
        typeof item.description === 'string' &&
        'quantity' in item &&
        typeof item.quantity === 'number' &&
        'price_at_purchase' in item &&
        typeof item.price_at_purchase === 'number'
    )
  );
}

export default function OrderActions({
  orderId,
  orderNumber,
  yandexRequestId,
  yandexCancellationStatus,
  deliveryCancelled,
}: OrderActionsProps) {
  const router = useRouter();
  const [isCancelling, setIsCancelling] = useState(false);
  const [cancellationMessage, setCancellationMessage] = useState<string | null>(null);
  const [isDownloadingLabel, setIsDownloadingLabel] = useState(false);
  const [labelMessage, setLabelMessage] = useState<string | null>(null);
  const [isItemsModalOpen, setIsItemsModalOpen] = useState(false);
  const [isLoadingItems, setIsLoadingItems] = useState(false);
  const [orderItems, setOrderItems] = useState<OrderItem[] | null>(null);
  const [itemsError, setItemsError] = useState<string | null>(null);
  const itemsDialogRef = useRef<HTMLDialogElement>(null);
  const itemsTitleId = useId();

  const cancellationComplete = yandexCancellationStatus === 'SUCCESS';
  const cancellationPending = yandexCancellationStatus === 'CREATED';
  const isDeliveryCancelled = deliveryCancelled || cancellationComplete;

  useEffect(() => {
    const dialog = itemsDialogRef.current;
    if (!dialog) return;

    if (isItemsModalOpen && !dialog.open) dialog.showModal();
    if (!isItemsModalOpen && dialog.open) dialog.close();
  }, [isItemsModalOpen]);

  const openOrderItems = async () => {
    setIsItemsModalOpen(true);
    if (orderItems !== null || isLoadingItems) return;

    setIsLoadingItems(true);
    setItemsError(null);
    try {
      const response = await fetch(`/api/admin/orders/${orderId}/items`);
      const result: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        const message =
          typeof result === 'object' &&
          result !== null &&
          'error' in result &&
          typeof result.error === 'string'
            ? result.error
            : 'Не удалось получить состав заказа.';
        throw new Error(message);
      }
      if (!isOrderItemsResponse(result)) {
        throw new Error('Сервер вернул некорректный состав заказа.');
      }

      setOrderItems(result.items);
    } catch (error) {
      setItemsError(error instanceof Error ? error.message : 'Не удалось получить состав заказа.');
    } finally {
      setIsLoadingItems(false);
    }
  };

  const downloadYandexLabel = async () => {
    if (!yandexRequestId || isDownloadingLabel) return;

    setIsDownloadingLabel(true);
    setLabelMessage(null);
    try {
      const response = await fetch(`/api/admin/orders/${orderId}/label`, { method: 'POST' });
      if (!response.ok) {
        const result: unknown = await response.json().catch(() => null);
        const message =
          typeof result === 'object' &&
          result !== null &&
          'error' in result &&
          typeof result.error === 'string'
            ? result.error
            : 'Не удалось скачать этикетку.';
        throw new Error(message);
      }

      const label = await response.blob();
      const url = window.URL.createObjectURL(label);
      const link = document.createElement('a');
      const safeOrderNumber = orderNumber.replace(/[^a-zA-Z0-9_-]/g, '_');
      link.href = url;
      link.download = `yandex-label-${safeOrderNumber}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => window.URL.revokeObjectURL(url), 1000);
    } catch (error) {
      setLabelMessage(error instanceof Error ? error.message : 'Не удалось скачать этикетку.');
    } finally {
      setIsDownloadingLabel(false);
    }
  };

  const cancelYandexDelivery = async () => {
    if (!yandexRequestId || isCancelling || isDeliveryCancelled || cancellationPending) return;
    if (!window.confirm(`Отправить в Яндекс запрос на отмену доставки для заказа #${orderNumber}?`)) return;

    setIsCancelling(true);
    setCancellationMessage(null);
    try {
      const response = await fetch(`/api/admin/orders/${orderId}/cancel`, { method: 'POST' });
      const result: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        const message =
          typeof result === 'object' &&
          result !== null &&
          'error' in result &&
          typeof result.error === 'string'
            ? result.error
            : 'Не удалось отменить доставку.';
        throw new Error(message);
      }

      const message =
        typeof result === 'object' &&
        result !== null &&
        'message' in result &&
        typeof result.message === 'string'
          ? result.message
          : 'Запрос на отмену отправлен.';
      setCancellationMessage(message);
      router.refresh();
    } catch (error) {
      setCancellationMessage(error instanceof Error ? error.message : 'Не удалось отменить доставку.');
    } finally {
      setIsCancelling(false);
    }
  };

  return (
    <div className="flex flex-wrap justify-end gap-1.5">
      <button
        type="button"
        onClick={openOrderItems}
        className="p-2 text-gray-500 hover:text-blue-600 hover:bg-gray-50 rounded-lg border border-gray-200 transition-all bg-white" 
        title="Состав заказа"
        aria-label={`Состав заказа №${orderNumber}`}
      >
        <EyeIcon className="w-4 h-4" />
      </button>

      <button
        type="button"
        onClick={cancelYandexDelivery}
        disabled={!yandexRequestId || isCancelling || isDeliveryCancelled || cancellationPending}
        className="inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-xs font-medium text-rose-700 transition-all hover:border-rose-200 hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-50"
        title={
          !yandexRequestId
            ? 'У заказа нет подтвержденной заявки Яндекс.Доставки'
            : isDeliveryCancelled
              ? 'Доставка отменена'
              : cancellationPending
                ? 'Запрос на отмену уже обрабатывается'
                : 'Отменить доставку через Яндекс'
        }
      >
        <XMarkIcon className="h-4 w-4" />
        {isCancelling
          ? 'Отмена...'
          : isDeliveryCancelled
            ? 'Отменено'
            : cancellationPending
              ? 'Отправлено'
              : 'Отменить'}
      </button>

      <button
        type="button"
        onClick={downloadYandexLabel}
        disabled={!yandexRequestId || isDownloadingLabel}
        className="inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-xs font-medium text-gray-700 transition-all hover:border-green-200 hover:bg-green-50 disabled:cursor-not-allowed disabled:opacity-50"
        title={
          yandexRequestId
            ? 'Скачать этикетку Яндекс.Доставки'
            : 'У заказа нет подтвержденной заявки Яндекс.Доставки'
        }
      >
        <ArrowDownTrayIcon className="h-4 w-4" />
        {isDownloadingLabel ? 'Скачивание...' : 'Скачать этикетку'}
      </button>
      {cancellationMessage && (
        <span className="basis-full text-right text-xs text-gray-600" role="status">
          {cancellationMessage}
        </span>
      )}
      {labelMessage && (
        <span className="basis-full text-right text-xs text-red-600" role="alert">
          {labelMessage}
        </span>
      )}
      <dialog
        ref={itemsDialogRef}
        onClose={() => setIsItemsModalOpen(false)}
        aria-labelledby={itemsTitleId}
        className="fixed inset-0 m-auto max-h-[85vh] w-[calc(100%-2rem)] max-w-md overflow-hidden rounded-xl border border-gray-200 bg-white p-0 text-gray-900 shadow-xl backdrop:bg-black/40"
      >
        <div className="flex items-start justify-between gap-4 border-b border-gray-100 px-4 py-3">
          <div>
            <h3 id={itemsTitleId} className="font-semibold">
              Состав заказа №{orderNumber}
            </h3>
            <p className="mt-2 text-base text-gray-800 text-left">
              {orderItems ? `Товаров: ${orderItems.length}` : 'Список товаров'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsItemsModalOpen(false)}
            className="rounded-md p-1 text-gray-500 hover:bg-gray-100 hover:text-gray-800"
            aria-label="Закрыть состав заказа"
          >
            <XMarkIcon className="h-5 w-5" />
          </button>
        </div>
        <div className="max-h-72 overflow-y-auto px-4 py-2">
          {isLoadingItems ? (
            <p className="py-4 text-sm text-gray-500" role="status">Загружаем товары...</p>
          ) : itemsError ? (
            <p className="py-4 text-sm text-red-600" role="alert">{itemsError}</p>
          ) : orderItems?.length ? (
            <ul className="divide-y divide-gray-100">
              {orderItems.map((item) => (
                <li key={item.item_id} className="flex justify-between gap-3 py-3 text-base">
                  <span className="text-gray-800">
                    {item.description} × {item.quantity}
                  </span>
                  <span className="shrink-0 text-base text-gray-900 font-semibold">
                    {(item.price_at_purchase * item.quantity).toFixed(2)} ₽
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="py-4 text-sm text-gray-500">В заказе нет товаров.</p>
          )}
        </div>
        <div className="border-t border-gray-100 px-4 py-3 text-right">
          <button
            type="button"
            onClick={() => setIsItemsModalOpen(false)}
            className="rounded-lg bg-green-500 px-3 py-2 text-base font-medium text-white hover:bg-green-600"
          >
            Закрыть
          </button>
        </div>
      </dialog>
    </div>
  );
}

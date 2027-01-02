'use client';

import React from 'react';
import Link from 'next/link';
import { PencilIcon, EyeIcon } from '@heroicons/react/24/outline';

interface OrderActionsProps {
  orderId: string;
  orderNumber: number;
}

export default function OrderActions({ orderId, orderNumber }: OrderActionsProps) {
  return (
    <div className="flex justify-end gap-1.5">
      {/* Кнопка просмотра деталей и состава заказа */}
      <Link 
        href={`/dashboard/orders/${orderId}`} 
        className="p-2 text-gray-500 hover:text-blue-600 hover:bg-gray-50 rounded-lg border border-gray-200 transition-all bg-white" 
        title="Состав заказа"
        aria-label={`Состав заказа №${orderNumber}`}
      >
        <EyeIcon className="w-4 h-4" />
      </Link>

      {/* Кнопка быстрого изменения статуса */}
      <Link 
        href={`/dashboard/orders/${orderId}/edit`} 
        className="p-2 text-gray-500 hover:text-green-600 hover:bg-gray-50 rounded-lg border border-gray-200 transition-all bg-white" 
        title="Изменить статус"
      >
        <PencilIcon className="w-4 h-4" />
      </Link>
    </div>
  );
}

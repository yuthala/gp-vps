'use client';

import { useActionState, useState } from 'react';
import { TrashIcon } from '@heroicons/react/24/outline';
import {
  deleteCropGuideFromForm,
  type CreateCropGuideFormState,
} from '@/app/lib/dbActions/crop_guidesDBactions';

const initialState: CreateCropGuideFormState = {};

export default function CropGuideDeleteButton({ id }: { id: number }) {
  const [state, formAction, isPending] = useActionState(deleteCropGuideFromForm, initialState);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);

  return (
    <div>
      <form action={formAction} onSubmit={() => setIsConfirmOpen(false)}>
        <input type="hidden" name="id" value={id} />
        <button
          type="button"
          onClick={() => setIsConfirmOpen(true)}
          disabled={isPending}
          className="inline-flex items-center gap-2 rounded-md border border-gray-200 px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 disabled:opacity-50"
        >
          <TrashIcon className="h-4 w-4" />
          Delete
        </button>
        {isConfirmOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby={`delete-crop-guide-title-${id}`}
            className="fixed inset-0 z-70 flex items-center justify-center bg-black/50 p-4"
          >
            <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-2xl">
              <h2 id={`delete-crop-guide-title-${id}`} className="text-lg font-semibold">
                Удалить справочник культуры?
              </h2>
              <p className="mt-2 text-sm text-gray-600">
                Это действие нельзя отменить.
              </p>
              <div className="mt-6 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsConfirmOpen(false)}
                  className="rounded-md border px-4 py-2 text-sm hover:bg-gray-100"
                >
                  Отмена
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-500 disabled:opacity-50"
                >
                  {isPending ? 'Удаление...' : 'Удалить'}
                </button>
              </div>
            </div>
          </div>
        )}
      </form>
      {state.error && (
        <p role="alert" className="mt-1 text-xs text-red-700">
          {state.error}
        </p>
      )}
    </div>
  );
}

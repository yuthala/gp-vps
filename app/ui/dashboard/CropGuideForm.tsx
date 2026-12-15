'use client';

import { useActionState, useState } from 'react';
import {
  createCropGuideFromForm,
  updateCropGuideFromForm,
  type CreateCropGuideFormState,
} from '@/app/lib/dbActions/crop_guidesDBactions';
import type { CropGuide } from '@/app/lib/dbActions/crop_guidesDBactions';
import { cropGuideJsonToText } from '@/app/lib/cropGuideFormat';
import CropGuideSaveResultModal from '@/app/ui/dashboard/CropGuideSaveResultModal';

const initialState: CreateCropGuideFormState = {};

const inputClassName =
  'mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-green-500';

export default function CropGuideForm({ guide }: { guide?: CropGuide }) {
  const action = guide ? updateCropGuideFromForm : createCropGuideFromForm;
  const [state, formAction, isPending] = useActionState(action, initialState);
  const [dismissedError, setDismissedError] = useState<string | null>(null);
  const visibleError = state.error && state.error !== dismissedError ? state.error : null;

  return (
    <>
      <form
        action={formAction}
        onSubmit={() => setDismissedError(null)}
        className="space-y-4"
      >
        {guide && <input type="hidden" name="id" value={guide.id} />}

        <label className="block text-sm font-medium">
          Slug
          <input
            name="slug"
            defaultValue={guide?.slug}
            required
            maxLength={100}
            className={inputClassName}
          />
        </label>

        <label className="block text-sm font-medium">
          Название
          <input
            name="name"
            defaultValue={guide?.name}
            required
            maxLength={150}
            className={inputClassName}
          />
        </label>

        <label className="block text-sm font-medium">
          URL главного изображения
          <input
            name="hero_image_url"
            defaultValue={guide?.hero_image_url}
            required
            className={inputClassName}
          />
        </label>

        <label className="block text-sm font-medium">
          Alt-текст главного изображения
          <input
            name="hero_image_alt"
            defaultValue={guide?.hero_image_alt ?? ''}
            maxLength={255}
            className={inputClassName}
          />
        </label>

        <label className="block text-sm font-medium">
          Разделы
          <textarea
            name="sections"
            defaultValue={cropGuideJsonToText(guide?.sections ?? [])}
            required
            rows={10}
            placeholder="Вставьте текст разделов"
            className={inputClassName}
          />
          <span className="mt-1 block text-xs font-normal text-gray-500">
            Вставьте обычный текст — форматировать его как JSON не нужно.
          </span>
        </label>

        <label className="block text-sm font-medium">
          Галерея
          <textarea
            name="gallery"
            defaultValue={cropGuideJsonToText(guide?.gallery ?? [])}
            rows={4}
            placeholder={'https://example.com/image-1.jpg\nhttps://example.com/image-2.jpg'}
            className={inputClassName}
          />
          <span className="mt-1 block text-xs font-normal text-gray-500">
            Вставьте ссылки на изображения, по одной ссылке на строку.
          </span>
        </label>

        <label className="block text-sm font-medium">
          Мета-описание
          <textarea
            name="meta_description"
            defaultValue={guide?.meta_description ?? ''}
            maxLength={300}
            rows={3}
            className={inputClassName}
          />
        </label>

        <div className="flex justify-end gap-3 pt-2">
          <a
            href="/dashboard/crop-guides"
            className="rounded-md border px-4 py-2 text-sm hover:bg-gray-100"
          >
            Отмена
          </a>
          <button
            type="submit"
            disabled={isPending}
            className="rounded-md bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-500 disabled:opacity-50"
          >
            {isPending ? 'Сохранение...' : guide ? 'Сохранить' : 'Создать'}
          </button>
        </div>
      </form>
      {visibleError && (
        <CropGuideSaveResultModal
          success={false}
          message={visibleError}
          onClose={() => setDismissedError(visibleError)}
        />
      )}
      {state.success && (
        <CropGuideSaveResultModal
          success
          message={guide ? 'Данные успешно сохранены' : 'Справочник успешно создан'}
        />
      )}
    </>
  );
}

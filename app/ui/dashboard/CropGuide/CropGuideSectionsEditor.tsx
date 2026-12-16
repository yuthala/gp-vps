'use client';

import { useEffect, useState } from 'react';
import type { CropGuideSection } from '@/app/lib/dbActions/crop_guidesDBactions';
import { cropGuideJsonToText } from '@/app/lib/cropGuideFormat';

type SectionResult = {
  success: boolean;
  message: string;
};

function decodeSections(value: unknown, depth = 0): unknown {
  if (depth > 8) return value;

  if (typeof value === 'string') {
    let candidate = value;
    for (let attempt = 0; attempt < 8; attempt += 1) {
      let parsed: unknown;
      try {
        parsed = JSON.parse(candidate);
      } catch {
        break;
      }

      if (Array.isArray(parsed) || (typeof parsed === 'object' && parsed !== null)) {
        return decodeSections(parsed, depth + 1);
      }
      if (
        typeof parsed === 'string' &&
        parsed !== candidate &&
        /^\s*(\[|\{|")/.test(parsed)
      ) {
        candidate = parsed;
        continue;
      }
      break;
    }
    return candidate;
  }

  if (Array.isArray(value)) {
    return value.map((item) => decodeSections(item, depth + 1));
  }

  if (typeof value === 'object' && value !== null) {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, decodeSections(item, depth + 1)])
    );
  }

  return value;
}

function initialSectionList(value: unknown): CropGuideSection[] {
  const decoded = decodeSections(value);
  const items = Array.isArray(decoded) ? decoded : decoded == null ? [] : [decoded];

  return items
    .map((item) => {
      if (typeof item === 'object' && item !== null && !Array.isArray(item)) {
        const section = item as Record<string, unknown>;
        if (typeof section.title === 'string' || typeof section.description === 'string') {
          return {
            title: typeof section.title === 'string' ? section.title : '',
            description: typeof section.description === 'string' ? section.description : '',
          };
        }
      }

      const description = cropGuideJsonToText(item);
      return description ? { title: '', description } : null;
    })
    .filter((section): section is CropGuideSection => section !== null);
}

const fieldClassName =
  'mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-green-500';

export default function CropGuideSectionsEditor({ value }: { value: unknown }) {
  const [sections, setSections] = useState<CropGuideSection[]>(() => initialSectionList(value));
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingSectionIndex, setEditingSectionIndex] = useState<number | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [result, setResult] = useState<SectionResult | null>(null);

  useEffect(() => {
    if (!result?.success) return;

    const timer = window.setTimeout(() => setResult(null), 1400);
    return () => window.clearTimeout(timer);
  }, [result]);

  function saveSection() {
    const cleanTitle = title.trim();
    const cleanDescription = description.trim();
    if (!cleanDescription) {
      setResult({
        success: false,
        message: 'Заполните описание раздела.',
      });
      return;
    }

    const section = { title: cleanTitle, description: cleanDescription };
    if (editingSectionIndex === null) {
      setSections((current) => [...current, section]);
    } else {
      setSections((current) =>
        current.map((item, index) => (index === editingSectionIndex ? section : item))
      );
    }

    setTitle('');
    setDescription('');
    setIsAddModalOpen(false);
    setResult({
      success: true,
      message: editingSectionIndex === null
        ? 'Раздел добавлен в форму.'
        : 'Раздел изменен в форме.',
    });
    setEditingSectionIndex(null);
  }

  function openAddModal() {
    setResult(null);
    setTitle('');
    setDescription('');
    setEditingSectionIndex(null);
    setIsAddModalOpen(true);
  }

  function openEditModal(index: number, section: CropGuideSection) {
    setResult(null);
    setTitle(section.title);
    setDescription(section.description);
    setEditingSectionIndex(index);
    setIsAddModalOpen(true);
  }

  function closeSectionModal() {
    setIsAddModalOpen(false);
    setEditingSectionIndex(null);
    setTitle('');
    setDescription('');
  }

  function deleteSection(index: number) {
    setSections((current) => current.filter((_, currentIndex) => currentIndex !== index));
    setResult({ success: true, message: 'Раздел удален из формы.' });
  }

  return (
    <div>
      <input type="hidden" name="sections" value={JSON.stringify(sections)} />

      <div className="mt-2 space-y-2">
        {sections.length === 0 ? (
          <p className="text-sm text-gray-500">Разделы пока не добавлены.</p>
        ) : (
          sections.map((section, index) => (
            <article key={`${index}-${section.title}`} className="rounded-md border bg-gray-50 p-3">
              {section.title && <h3 className="font-semibold">{section.title}</h3>}
              <p className="mt-1 line-clamp-3 whitespace-pre-wrap text-sm text-gray-700">
                {section.description}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => openEditModal(index, section)}
                  className="rounded-md border border-green-700 px-3 py-2 text-sm font-medium text-green-800 hover:bg-green-50"
                >
                  Редактировать раздел
                </button>
                <button
                  type="button"
                  onClick={() => deleteSection(index)}
                  className="rounded-md border border-red-300 px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-50"
                >
                  Удалить раздел
                </button>
              </div>
            </article>
          ))
        )}
      </div>

      <button
        type="button"
        onClick={openAddModal}
        className="mt-3 rounded-md border border-green-700 px-4 py-2 text-sm font-medium text-green-800 hover:bg-green-50"
      >
        Добавить раздел
      </button>

      {isAddModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="crop-guide-section-modal-title"
          className="fixed inset-0 z-60 flex items-center justify-center bg-black/50 p-4"
        >
          <section className="w-full max-w-lg rounded-xl bg-white p-6 shadow-2xl">
            <h2 id="crop-guide-section-modal-title" className="mb-5 text-xl font-semibold">
              {editingSectionIndex === null ? 'Добавить раздел' : 'Редактировать раздел'}
            </h2>
            <label className="mb-4 block text-sm font-medium">
              Заголовок
              <input
                autoFocus
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                className={fieldClassName}
              />
            </label>
            <label className="block text-sm font-medium">
              Описание
              <textarea
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                rows={6}
                className={fieldClassName}
              />
            </label>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={closeSectionModal}
                className="rounded-md border px-4 py-2 text-sm hover:bg-gray-100"
              >
                Отмена
              </button>
              <button
                type="button"
                onClick={saveSection}
                className="rounded-md bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-500"
              >
                Сохранить
              </button>
            </div>
          </section>
        </div>
      )}

      {result && (
        <div
          role="dialog"
          aria-modal="true"
          aria-live="polite"
          className="fixed inset-0 z-70 flex items-center justify-center bg-black/50 p-4"
        >
          <section className="w-full max-w-md rounded-xl bg-white p-6 text-center shadow-2xl">
            <p className={result.success ? 'font-semibold text-green-700' : 'font-semibold text-red-700'}>
              {result.message}
            </p>
            {!result.success && (
              <button
                type="button"
                onClick={() => setResult(null)}
                className="mt-5 rounded-md bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-500"
              >
                Закрыть
              </button>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

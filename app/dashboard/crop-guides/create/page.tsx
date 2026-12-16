import CropGuideForm from '@/app/ui/dashboard/CropGuide/CropGuideForm';

export default function CreateCropGuidePage() {
  return (
    <div className="mx-auto w-full max-w-2xl rounded-xl bg-white p-6 shadow-sm">
      <h1 className="mb-6 text-2xl font-medium">Добавить справочник культуры</h1>
      <CropGuideForm />
    </div>
  );
}

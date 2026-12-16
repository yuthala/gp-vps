import CustomerModal from '@/app/ui/dashboard/CustomerModal';
import CropGuideForm from '@/app/ui/dashboard/CropGuide/CropGuideForm';

export default function CreateCropGuideModalPage() {
  return (
    <CustomerModal>
      <h1 className="mb-6 pr-10 text-2xl font-medium">Добавить справочник культуры</h1>
      <CropGuideForm />
    </CustomerModal>
  );
}

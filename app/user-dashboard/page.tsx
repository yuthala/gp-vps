// import { lusitana } from '@/app/ui/fonts';

// export default async function Page() {
   
//   return (
//     <main>
//       <h1 className={`${lusitana.className} mb-4 text-xl md:text-2xl`}>
//         Dashboard ( Сделать здесь информацию о пользователе: имя фамилия номер телефона и почта)
//       </h1>
//       <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
//       </div>
//       <h1> Должна быть кнопка изменения персональных данных и кнопка удалить аккаунт</h1>
//       <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-4 lg:grid-cols-8">   
//       </div>
//     </main>
//   );
// }

import Heading from "../ui/Heading"; // Скорректируйте путь до вашей папки ui
import DashboardForm from "@/app/user-dashboard/DashBoardForm";
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'User Dashboard',
	description: 'Manage your personal information, view your orders, and update your account info in the user dashboard.'
};

export default function DashboardPage() {
  return (
    <div className="w-full mx-auto p-4 pt-0 md:px-6">
      <Heading level={2} className="mb-6">
        Личный кабинет
      </Heading>
      
      <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
        <DashboardForm />
      </div>
    </div>
  );
}

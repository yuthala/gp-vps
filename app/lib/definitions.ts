// This file contains type definitions for your data.
// It describes the shape of the data, and what data type each property should accept.
// For simplicity of teaching, we're manually defining these types.

//import { strict } from "assert";
import { JSX } from "react/jsx-dev-runtime";

// However, these types are generated automatically if you're using an ORM such as Prisma.
export type User = {
  id: string;
  name: string;
  email: string;
  password: string;
};

export type Customer = {
  id: string;
  name: string;
  email: string;
  image_url: string;
};

export type Invoice = {
  id: string;
  customer_id: string;
  amount: number;
  date: string;
  // In TypeScript, this is called a string union type.
  // It means that the "status" property can only be one of the two strings: 'pending' or 'paid'.
  status: 'pending' | 'paid';
};

export type Revenue = {
  month: string;
  revenue: number;
};

export type LatestInvoice = {
  id: string;
  name: string;
  image_url: string;
  email: string;
  amount: string;
};

// The database returns a number for amount, but we later format it to a string with the formatCurrency function
export type LatestInvoiceRaw = Omit<LatestInvoice, 'amount'> & {
  amount: number;
};

export type InvoicesTable = {
  id: string;
  customer_id: string;
  name: string;
  email: string;
  image_url: string;
  date: string;
  amount: number;
  status: 'pending' | 'paid';
};

export type CustomersTableType = {
  id: string;
  name: string;
  email: string;
  image_url: string;
  total_invoices: number;
  total_pending: number;
  total_paid: number;
};

export type FormattedCustomersTable = {
  id: string;
  name: string;
  email: string;
  image_url: string;
  total_invoices: number;
  total_pending: string;
  total_paid: string;
};

export type CustomerField = {
  id: string;
  name: string;
};

export type InvoiceForm = {
  id: string;
  customer_id: string;
  amount: number;
  status: 'pending' | 'paid';
};

export type CardInfo = {
	imageSrc: string;
	imagePosition: string;
	heading: string;
	popularSorts: string[];
	generations?: string[];
	linkSort?: string;
	linkSortName: string;
	linkCrops?: string;
	linkCropsName: string;
}

export type Advantages = {
	iconSrc: string;
	iconWidth?: number;
	iconHeight?: number;
	heading: string;
	description: string | JSX.Element;
}

export type Delivery = {
	imageSrc: string;
	imageDescription: string;
}

export type Payment = {
	imageSrc: string;
	imageDescription: string;
}

export type CatalogSection = {
	title: string;
	items: CatalogCard[];
}

export type CatalogCard = {
	id: string; // название на латинице для маршрута в строке поиска
	imageSrc: string;
	title: string;
}

export type ProductCard = {
	productSku?: string;
	imageSrc: string[];
	description: string;
	descriptionDetails: string;
	cropSort: string;
	cropSize?: 'мелкая' | 'средняя' | 'крупная' | '4-9 мм';
	cropName: string;
	pathName: 'zubok' | 'odnozubok' | 'bulb' | 'luksevok' | 'luckshernushka' | 'shalotsevok' | 'shalotchernushka'; //из actions.ts
	tags?: string[];
	packageSize: number[];
	onStockStatus: 'available' | 'not_available' | 'expected';
	estimatedOnStockDate?: string;
	price: number;
	measureUnit: number;
	id: number;
}

export type CropCard = {
	id: string; // название на латинице для маршрута в строке поиска
	imageSrc: string;
	title: string;
	cropChars: string;
	cropDescr: string;
	// id: number;
	// cropType: 'garlic' | 'onion' | 'shalot';
	// pathName: 'lyubasha' | 'bogatyr' | 'shadeyka' | 'komarov' | 'redbaron' | 'stardust' | 'kwochka' | 'cebrune'; //из actions.ts
	// imageSrc: string;
	// title: string;
	// cropChars: string;//особенности сорта
	// cropDescr: string;//описание головки
}

export type CropsSection = {
	title: string;
	items: CropCard[];
}

export type ShoppingCart = {
	cartItems: CartItem[];
}

export type CartItem = {
	productSku?: string;
	id: number;
	imageSrc: string;
	description: string;
	packageSize: number;
	price: number;
	qty: number;
	totalSum: number;
	measureUnit: number;
}

export type MiniProductCard = {
	id?: number;
	imageSrc: string;
	description: string;
	price?: number;
	pathName?: string;
	cropName?: string;
}

export type IDPkgSize = {
  id: string;
  pkgSize: number;
}

export type checkoutInfo = {
goodsTotalPrice: number;
deliveryPrice: string;
userName: string;
userSecondName: string;
e_mail: string;
phoneNumber: string;
userComments: string;
deliveryPointID: string;
deliveryPointAdress: string
}

/**
 --> ТИПЫ ДАННЫХ ДЛЯ РАБОТЫ С ТАБЛИЦАМИ users clients_profiles staff_profiles
 */

// Типы для ENUM-полей
export type UserRole = 'admin' | 'staff' | 'customer';
export type AuditAction = 'SELECT' | 'INSERT' | 'UPDATE' | 'DELETE';

// Интерфейс пользователя из таблицы users
export interface UserEntity {
  id: string;
  role: UserRole;
  email: string;
  password_hash: string;
  is_email_verified: boolean;
  email_verification_token: string | null;
  email_verified_at: Date | null;
  registration_ip: string | null;
  registration_device: string | null;
  created_at: Date;
  date_deleted: Date | null;
}

// Интерфейс профиля клиента
export interface ClientProfileEntity {
  user_id: string;
  first_name: string | null;
  second_name: string | null;
  phone_number: string | null;
  bonus_balance: number;
  discount_group: string;
  updated_at: Date;
}

// Составной тип для возврата полной карточки клиента (User + Profile)
export interface ClientProfileDTO {
  id: string;
  email: string;
  is_email_verified: boolean;
  first_name: string | null;
  second_name: string | null;
  phone_number: string | null;
  bonus_balance: string; // Из БД тип numeric часто приходит строкой во избежание потери точности
  discount_group: string;
}

export type ClientProfileRow = {
  user_id: string;
  first_name: string | null;
  second_name: string | null;
  email: string;
  phone_number: string;
  bonus_balance: string;
  discount_group: string;
};

export type StaffProfileRow = {
  user_id: string;
  first_name: string;
  second_name: string;
  email: string;
  phone_number: string;
  position: string;
  salary: string;
  hire_date: Date;
};
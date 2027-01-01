'use server'

import postgres from 'postgres';
import { revalidatePath } from 'next/cache';
import type { ProductCard } from '../definitions';
import { getRedisClient, invalidateHomeRandomProductsCache, HOME_RANDOM_PRODUCTS_CACHE_KEY } from '../redis';

const HOME_RANDOM_PRODUCTS_CACHE_TTL_SECONDS = 120;
const PRODUCT_PATH_NAMES = [
  'zubok',
  'odnozubok',
  'bulb',
  'luksevok',
  'luckshernushka',
  'shalotsevok',
  'shalotchernushka',
] as const;
const PRODUCT_CROP_SIZES = ['мелкая', 'средняя', 'крупная', '4-9 мм'] as const;
const PRODUCT_STOCK_STATUSES = ['available', 'not_available', 'expected'] as const;

function isOneOf(value: unknown, options: readonly string[]): boolean {
  return typeof value === 'string' && options.includes(value);
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item: unknown) => typeof item === 'string');
}

function isNumberArray(value: unknown): value is number[] {
  return Array.isArray(value) && value.every((item: unknown) => typeof item === 'number');
}

function isProductCard(value: unknown): value is ProductCard {
  if (typeof value !== 'object' || value === null) return false;
  const product = value as Record<string, unknown>;

  return (
    typeof product.id === 'number' &&
    typeof product.productSku === 'string' &&
    isStringArray(product.imageSrc) &&
    typeof product.description === 'string' &&
    typeof product.descriptionDetails === 'string' &&
    typeof product.cropSort === 'string' &&
    (product.cropSize === undefined || isOneOf(product.cropSize, PRODUCT_CROP_SIZES)) &&
    typeof product.cropName === 'string' &&
    isOneOf(product.pathName, PRODUCT_PATH_NAMES) &&
    (product.tags === undefined || isStringArray(product.tags)) &&
    isNumberArray(product.packageSize) &&
    isOneOf(product.onStockStatus, PRODUCT_STOCK_STATUSES) &&
    (product.estimatedOnStockDate === undefined ||
      typeof product.estimatedOnStockDate === 'string') &&
    typeof product.price === 'number' &&
    typeof product.measureUnit === 'number' &&
    (product.productSku === undefined || typeof product.productSku === 'string')
  );
}

// Инициализируем подключение к базе данных
const sql = postgres(process.env.DATABASE_URL!);

interface ProductInput {
  cropSort: string;
  cropName: string;
  tags: string[];
  packageSize: number[];
  pathName: string;
}

/**
 * Генерирует уникальный SKU ID, проверяя его наличие в базе данных PostgreSQL.
 * Если артикул уже занят, добавляет суффикс (-1, -2 и т.д.).
 * 
 * Опциональный параметр currentInternalId позволяет исключить текущий редактируемый 
 * товар из проверки уникальности (чтобы он не конфликтовал сам с собой, если SKU не менялся).
 */
// async function generateUniqueSkuId(product: ProductInput, currentInternalId?: string): Promise<string> {
//   // 1. Формируем базовую структуру артикула
//   let cropCode = 'CRP';
//   const hasGarlic = product.tags.some(tag => tag.toLowerCase().includes('чеснок'));
//   if (hasGarlic || product.cropName.toLowerCase().includes('garlic')) {
//     cropCode = 'GAR';
//   }

//   const sortCode = product.cropName.substring(0, 3).toUpperCase();
//   const typeCode = product.pathName.substring(0, 3).toUpperCase();
  
//   const weight = product.packageSize[0] ?? 0;
//   const weightCode = `${weight.toString().replace('.', '')}K`;

//   // Базовый артикул, например: GAR-LYU-ZUB-25K
//   const baseSku = `${cropCode}-${sortCode}-${typeCode}-${weightCode}`;
  
//   let finalSku = baseSku;
//   let counter = 1;
//   let isUnique = false;

//   // 2. Цикл проверки уникальности в PostgreSQL
//   while (!isUnique) {
//     // Проверяем, занят ли SKU кем-то другим, кроме текущего редактируемого товара
//     const existing = currentInternalId 
//       ? await sql`SELECT id FROM products WHERE id = ${finalSku} AND internal_id != ${currentInternalId} LIMIT 1`
//       : await sql`SELECT id FROM products WHERE id = ${finalSku} LIMIT 1`;

//     // Если товар с таким SKU не найден, значит артикул свободен
//     if (existing.length === 0) {
//       isUnique = true;
//     } else {
//       // Если дубликат найден, добавляем счетчик: GAR-LYU-ZUB-25K-1
//       finalSku = `${baseSku}-${counter}`;
//       counter++;
//     }
//   }
//   return finalSku;
// }


// 1. Описываем строгий интерфейс входящих данных товара


// Описываем структуру ответа из базы данных PostgreSQL

interface ProductSkuRow {
  id: string;
}

/** 
 * Генерирует уникальный SKU для товара на основе его свойств с проверкой в БД
 * @param product Объект с характеристиками товара
 * @param currentInternalId ID текущего товара (используется при редактировании, чтобы не проверять самого себя)
 */
export async function generateUniqueSkuId(
  product: ProductInput, 
  currentInternalId?: string
): Promise<string> {
  try {
    // ЗАЩИТА: Гарантируем наличие строк и массивов, убирая возможные undefined/null
    const cropNameClean: string = (product.cropName || 'UNKNOWN').trim().toLowerCase();
    const pathNameClean: string = (product.pathName || 'UNK').trim().toUpperCase();
    const tagsClean: string[] = product.tags || [];

    // Определяем код культуры
    let cropCode: string = 'CRP';
    const hasGarlic: boolean = tagsClean.some((tag: string) => tag.toLowerCase().includes('чеснок'));
    if (hasGarlic || cropNameClean.includes('garlic')) {
      cropCode = 'GAR';
    }

    // Генерируем коды компонентов артикула
    const sortCode: string = cropNameClean.substring(0, 3).toUpperCase();
    const typeCode: string = pathNameClean.substring(0, 3);
    
    // Безопасно получаем вес первой фасовки
    const weight: number = product.packageSize && product.packageSize.length > 0 ? product.packageSize[0] : 0;
    const weightCode: string = `${weight.toString().replace('.', '')}K`;

    // Базовый артикул, например: GAR-LYU-ZUB-25K
    const baseSku: string = `${cropCode}-${sortCode}-${typeCode}-${weightCode}`;
    
    let finalSku: string = baseSku;
    let counter: number = 1;
    let isUnique: boolean = false;
    
    // Предохранитель от бесконечного цикла
    const MAX_ATTEMPTS: number = 100; 

    // 2. Цикл проверки уникальности в PostgreSQL
    while (!isUnique) {
      if (counter > MAX_ATTEMPTS) {
        throw new Error(`Превышено максимальное число попыток (${MAX_ATTEMPTS}) генерации уникального SKU для базового ключа ${baseSku}`);
      }

      try {
        // Указываем generic-тип <ProductSkuRow[]> для типизации ответа драйвера БД
        const existing = currentInternalId 
          ? await sql<ProductSkuRow[]>`SELECT id FROM products WHERE id = ${finalSku} AND internal_id != ${currentInternalId} LIMIT 1`
          : await sql<ProductSkuRow[]>`SELECT id FROM products WHERE id = ${finalSku} LIMIT 1`;

        // Если товар с таким SKU не найден, артикул свободен
        if (!existing || existing.length === 0) {
          isUnique = true;
        } else {
          // Если дубликат найден, добавляем счетчик к базовому артикулу
          finalSku = `${baseSku}-${counter}`;
          counter++;
        }
      } catch (dbError: unknown) {
        // Безопасное приведение типов ошибок в TypeScript
        const message = dbError instanceof Error ? dbError.message : String(dbError);
        console.error(`[Ошибка БД при проверке SKU ${finalSku}]:`, message);
        throw new Error(`Сбой базы данных при валидации артикула: ${message}`);
      }
    }

    return finalSku;

  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error('[Критическая ошибка функции generateUniqueSkuId]:', errorMessage);
    
    // Аварийный режим: генерируем временный SKU на основе таймстампа, если всё упало
    const fallbackTimestamp: string = Date.now().toString().slice(-6);
    const fallbackSku: string = `ERR-SKU-${fallbackTimestamp}`;
    
    console.warn(`[Внимание] Выдан запасной артикул (Fallback): ${fallbackSku}`);
    return fallbackSku;
  }
}



// 1. Описываем структуру входящего товара (заменяем any)
export interface NewProductInput {
  internalId: string;
  cropSort?: string;
  cropName?: string;
  price?: number;
  cropSize?: string;
  pathName?: string;
  onStockStatus?: 'available' | 'not_available' | 'expected';
  measureUnit?: number;
  estimatedOnStockDate?: string | null;
  description?: string;
  descriptionDetails?: string | null;
  tags?: string[];
  packageSize?: number[];
  imageSrc?: string[];
  
  // Добавляем новые типы для логистики
  dx?: number[];
  dy?: number[];
  dz?: number[];
  weight?: number[];
}

// Интерфейс для обновления товара (все поля становятся опциональными, кроме internal_id)
export interface UpdateProductInput extends Partial<NewProductInput> {
  internalId: string;
}

// 2. Используем созданный интерфейс в параметрах функции
// export async function addNewProduct(rawProduct: NewProductInput): Promise<{ success: boolean; sku?: string; error?: string }> {
//   // Генерируем гарантированно уникальный SKU
//   const uniqueSku = await generateUniqueSkuId(rawProduct);

//   try {
//     await sql`
//       INSERT INTO products (
//         id, image_src, description, description_details, crop_sort, 
//         crop_name_eng, tags, package_size, crop_size, path_name_eng, 
//         on_stock_status, price, measure_unit, estimated_on_stock_date
//       ) VALUES (
//         ${uniqueSku}, 
//         ${rawProduct.imageSrc}, 
//         ${rawProduct.description}, 
//         ${rawProduct.descriptionDetails}, 
//         ${rawProduct.cropSort}, 
//         ${rawProduct.cropName}, 
//         ${rawProduct.tags}, 
//         ${rawProduct.packageSize}, 
//         ${rawProduct.cropSize}, 
//         ${rawProduct.pathName}, 
//         ${rawProduct.onStockStatus}, 
//         ${rawProduct.price}, 
//         ${rawProduct.measureUnit}, 
//         ${rawProduct.estimatedOnStockDate}
//       );
//     `;
//     console.log(`[Успех] Товар добавлен с SKU: ${uniqueSku}`);
//     revalidatePath('/catalog', 'page'); // Обнуление cache страниц /catalog/...
//     return { success: true, sku: uniqueSku };

//   // eslint-disable-next-line @typescript-eslint/no-explicit-any
//   } catch (error: any) {
//     console.error('[Ошибка] Не удалось сохранить товар:', error);
//     return { success: false, error: error.message || 'Не удалось сохранить' };
//   }
// }
export async function addNewProduct(rawProduct: NewProductInput): Promise<{ success: boolean; sku?: string; error?: string }> {
  
  // 1. Гарантируем отсутствие undefined для генератора SKU
  const productForSkuGen = {
    cropSort: rawProduct.cropSort || '',
    cropName: rawProduct.cropName || '',
    tags: rawProduct.tags || [],
    packageSize: rawProduct.packageSize || [],
    pathName: rawProduct.pathName || '',
  };

  // Генерируем гарантированно уникальный SKU
  const uniqueSku = await generateUniqueSkuId(productForSkuGen);

  try {
    // 2. Выполняем SQL-запрос, строго заменяя все возможные undefined на дефолтные типы или null
    await sql`
      INSERT INTO products (
        id, image_src, description, description_details, crop_sort, 
        crop_name_eng, tags, package_size, crop_size, path_name_eng, 
        on_stock_status, price, measure_unit, estimated_on_stock_date,
        dx, dy, dz, weight
      ) VALUES (
        ${uniqueSku}, 
        ${rawProduct.imageSrc || []}, 
        ${rawProduct.description || ''}, 
        ${rawProduct.descriptionDetails || null}, 
        ${productForSkuGen.cropSort}, 
        ${productForSkuGen.cropName}, 
        ${productForSkuGen.tags}, 
        ${productForSkuGen.packageSize}, 
        ${rawProduct.cropSize || ''}, 
        ${productForSkuGen.pathName}, 
        ${rawProduct.onStockStatus || 'not_available'}, 
        ${rawProduct.price ?? 0.0}, 
        ${rawProduct.measureUnit ?? 1}, 
        ${rawProduct.estimatedOnStockDate || null},
        
        -- Поля логистики Яндекс Доставки (гарантируем массив):
        ${rawProduct.dx || []}, 
        ${rawProduct.dy || []}, 
        ${rawProduct.dz || []}, 
        ${rawProduct.weight || []}
      );
    `;
    console.log(`[Успех] Товар добавлен с SKU: ${uniqueSku}`);

    await invalidateHomeRandomProductsCache();
    revalidatePath('/dashboard/product-cards');
    revalidatePath('/catalog', 'page'); 
    
    return { success: true, sku: uniqueSku };

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  } catch (error: any) {
    console.error('[Ошибка] Не удалось сохранить товар:', error);
    return { success: false, error: error.message || 'Не удалось сохранить' };
  }
}


/**
 * Функция редактирования товара по его внутреннему internal_id
 */
export async function updateProduct(updatedFields: UpdateProductInput): Promise<{ success: boolean; sku?: string; error?: string }> {
  const { internalId, ...fields } = updatedFields;

  try {
    // 1. Сначала получаем текущие данные товара из базы, чтобы достроить SKU, если поменялась только часть полей
    const currentRows = await sql`
      SELECT id, crop_sort, crop_name_eng, tags, package_size, path_name_eng FROM products WHERE internal_id = ${internalId} LIMIT 1
    `;
    
    if (currentRows.length === 0) {
      return { success: false, error: 'Товар для обновления не найден.' };
    }
    
    const currentProduct = currentRows[0];

    // 2. Собираем данные для генерации SKU (новые изменения + старые значения, если они не менялись)
    const productForSkuGen: ProductInput = {
      cropSort: fields.cropSort ?? currentProduct.crop_sort,
      cropName: fields.cropName ?? currentProduct.crop_name_eng,
      tags: fields.tags ?? currentProduct.tags,
      packageSize: fields.packageSize ?? currentProduct.package_size,
      pathName: fields.pathName ?? currentProduct.path_name_eng,
    };

    // Генерируем уникальный SKU с учетом исключения текущего товара из дубликатов
    const newSku = await generateUniqueSkuId(productForSkuGen, internalId);

    // 3. Выполняем динамическое обновление полей, включая новые логистические массивы
    await sql`
      UPDATE products SET
        id = ${newSku},
        image_src = ${fields.imageSrc ?? sql`image_src`},
        description = ${fields.description ?? sql`description`},
        description_details = ${fields.descriptionDetails ?? sql`description_details`},
        crop_sort = ${productForSkuGen.cropSort},
        crop_name_eng = ${productForSkuGen.cropName},
        tags = ${productForSkuGen.tags},
        package_size = ${productForSkuGen.packageSize},
        crop_size = ${fields.cropSize ?? sql`crop_size`},
        path_name_eng = ${productForSkuGen.pathName},
        on_stock_status = ${fields.onStockStatus ?? sql`on_stock_status`},
        price = ${fields.price ?? sql`price`},
        measure_unit = ${fields.measureUnit ?? sql`measure_unit`},
        estimated_on_stock_date = ${fields.estimatedOnStockDate ?? sql`estimated_on_stock_date`},
        
        dx = ${fields.dx ?? sql`dx`},
        dy = ${fields.dy ?? sql`dy`},
        dz = ${fields.dz ?? sql`dz`},
        weight = ${fields.weight ?? sql`weight`}
      WHERE internal_id = ${internalId}
    `;

    console.log(`[Успех] Товар c ID ${internalId} успешно обновлен. Новый SKU: ${newSku}`);

    await invalidateHomeRandomProductsCache();
    // Сбрасываем кэш страниц, чтобы администратор и пользователи сразу увидели изменения
    revalidatePath('/dashboard/product-cards');
    revalidatePath(`/dashboard/products/${internalId}`); 
    revalidatePath('/catalog', 'page'); 

    return { success: true, sku: newSku };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  } catch (error: any) {
    console.error('[Ошибка] Не удалось обновить товар:', error);
    return { success: false, error: error.message || 'Не удалось обновить данные товара.' };
  }
}


// Описываем структуру товара, которую возвращает база данных
export interface ProductRow {
  internal_id: string;
  id: string; // SKU
  crop_sort: string;
  crop_name_eng: string;
  price: number;
  estimated_on_stock_date: string | null;
  on_stock_status: 'available' | 'not_available' | 'expected';
  image_src: string[];
}

const ITEMS_PER_PAGE = 6; // Количество товаров на одной странице

/**
 * Получение списка товаров с учетом поиска и пагинации
 */
export async function fetchFilteredProducts(query: string, currentPage: number): Promise<ProductRow[]> {
  const offset = (currentPage - 1) * ITEMS_PER_PAGE;

  try {
    // Поиск идет по артикулу (id), названию сорта или тегам благодаря индексам
    const products = await sql<ProductRow[]>`
      SELECT internal_id, id, crop_sort, crop_name_eng, price, estimated_on_stock_date, on_stock_status, image_src
      FROM products
      WHERE 
        id ILIKE ${'%' + query + '%'} OR
        crop_sort ILIKE ${'%' + query + '%'} OR
        crop_name_eng ILIKE ${'%' + query + '%'}
      ORDER BY created_at DESC
      LIMIT ${ITEMS_PER_PAGE} OFFSET ${offset}
    `;
    
    return products;
  } catch (error) {
    console.error('Ошибка при чтении товаров:', error);
    throw new Error('Не удалось загрузить список товаров.');
  }
}

/**
 * Получение списка товаров, отфильтрованных по конкретному path_name_eng, с учетом пагинации
 */
export async function fetchProductsByPathName(pathName: string, currentPage: number): Promise<ProductRow[]> {
  const offset = (currentPage - 1) * ITEMS_PER_PAGE;

  try {
    // Выбираем товары, у которых колонка path_name_eng полностью совпадает с переданным значением
    const products = await sql<ProductRow[]>`
      SELECT internal_id, id, crop_sort, crop_name_eng, price, estimated_on_stock_date, on_stock_status, image_src
      FROM products
      WHERE path_name_eng = ${pathName}
      ORDER BY created_at DESC
      LIMIT ${ITEMS_PER_PAGE} OFFSET ${offset}
    `;
    
    return products;
  } catch (error) {
    console.error(`Ошибка при чтении товаров для пути ${pathName}:`, error);
    throw new Error('Не удалось загрузить список товаров для данной категории.');
  }
}

/*
 --  Получение списка товаров по pathname из стоки запроса
*/
export async function fetchProductsByPathNameTitle(pathNameEng: string): Promise<ProductCard[]> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const products = await sql<any[]>`
      SELECT 
        id, 
        image_src, 
        description, 
        description_details, 
        crop_sort, 
        crop_size, 
        crop_name_eng, 
        path_name_eng, 
        tags, 
        package_size, 
        on_stock_status, 
        estimated_on_stock_date, 
        price, 
        measure_unit
      FROM products 
      WHERE path_name_eng = ${pathNameEng}
        OR crop_name_eng = ${pathNameEng}
      -- ORDER BY on_stock_status DESC
          -- Кастомная сортировка: сначала available (1), затем expected (2), в конце not_available (3)
       ORDER BY 
        CASE on_stock_status
          WHEN 'available' THEN 1
          WHEN 'expected' THEN 2
          WHEN 'not_available' THEN 3
          ELSE 4
        END ASC
    `;

    return products.map((row, index) => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const parseArray = (val: any) => {
        if (Array.isArray(val)) return val;
        if (typeof val === 'string') {
          try {
            return JSON.parse(val);
          } catch {
            return [val];
          }
        }
        return [];
      };

      const parsedId = Number(row.id);
      const safeId = Number.isNaN(parsedId) ? index : parsedId;

      return {
        productSku: row.id,
        id: safeId,
        imageSrc: parseArray(row.image_src),
        description: row.description || '',
        descriptionDetails: row.description_details || '',
        cropSort: row.crop_sort || '',
        cropSize: row.crop_size || undefined,
        cropName: row.crop_name_eng || '',
        pathName: row.path_name_eng || 'zubok', // Исправлено на row.path_name_eng, так как в SELECT запрашивается именно оно
        tags: row.tags ? parseArray(row.tags) : [],
        packageSize: parseArray(row.package_size).map(Number),
        onStockStatus: row.on_stock_status as 'available' | 'not_available' | 'expected',
        estimatedOnStockDate: row.estimated_on_stock_date ? String(row.estimated_on_stock_date) : undefined,
        price: Number(row.price),
        measureUnit: Number(row.measure_unit || 1),
      };
    });
  } catch (error) {
    console.error(`Ошибка при получении товаров по категории ${pathNameEng} из БД:`, error);
    throw new Error('Не удалось загрузить товары выбранной категории.');
  }
}

/*
--> Получение данных из ДБ по pahtname_eng and crop_name_eng
*/
export async function fetchProductsByPathAndCropName(
  pathNameEng: string,
  cropNameEng: string
): Promise<ProductCard> { // Изменили тип возвращаемого значения на единичный объект
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const products = await sql<any[]>`
      SELECT 
        id, 
        image_src, 
        description, 
        description_details, 
        crop_sort, 
        crop_size, 
        crop_name_eng, 
        path_name_eng, 
        tags, 
        package_size, 
        on_stock_status, 
        estimated_on_stock_date, 
        price, 
        measure_unit
      FROM products 
      WHERE path_name_eng = ${pathNameEng}
        AND crop_name_eng = ${cropNameEng}
      ORDER BY on_stock_status DESC
      LIMIT 1 -- Ограничиваем выборку одной строкой для оптимизации
    `;

    // Если ничего не найдено, выбрасываем ошибку (либо можно возвращать null, изменив тип выше)
    if (products.length === 0) {
      throw new Error(`Товар не найден для категории "${pathNameEng}" и культуры "${cropNameEng}"`);
    }

    const row = products[0];

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const parseArray = (val: any) => {
      if (Array.isArray(val)) return val;
      if (typeof val === 'string') {
        try {
          return JSON.parse(val);
        } catch {
          return [val];
        }
      }
      return [];
    };

    const parsedId = Number(row.id);
    const safeId = Number.isNaN(parsedId) ? 0 : parsedId;

    return {
      productSku: row.id,
      id: safeId,
      imageSrc: parseArray(row.image_src),
      description: row.description || '',
      descriptionDetails: row.description_details || '',
      cropSort: row.crop_sort || '',
      cropSize: row.crop_size || undefined,
      cropName: row.crop_name_eng || '',
      pathName: row.path_name_eng || 'zubok',
      tags: row.tags ? parseArray(row.tags) : [],
      packageSize: parseArray(row.package_size).map(Number),
      onStockStatus: row.on_stock_status as 'available' | 'not_available' | 'expected',
      estimatedOnStockDate: row.estimated_on_stock_date ? String(row.estimated_on_stock_date) : undefined,
      price: Number(row.price),
      measureUnit: Number(row.measure_unit || 1),
    };
  } catch (error) {
    console.error(
      `Ошибка при получении товара по категории ${pathNameEng} и культуре ${cropNameEng} из БД:`, 
      error
    );
    throw new Error('Не удалось загрузить данные товара.');
  }
}



/**
 * Подсчет общего количества страниц для пагинации
 */
export async function fetchProductsPages(query: string): Promise<number> {
  try {
    const data = await sql`
      SELECT COUNT(*) as count
      FROM products
      WHERE 
        id ILIKE ${'%' + query + '%'} OR
        crop_sort ILIKE ${'%' + query + '%'} OR
        crop_name_eng ILIKE ${'%' + query + '%'}
    `;

    const totalItems = Number(data[0]?.count ?? 0);
    return Math.ceil(totalItems / ITEMS_PER_PAGE);
  } catch (error) {
    console.error('Ошибка при подсчете страниц:', error);
    throw new Error('Не удалось подсчитать количество страниц.');
  }
}

/**
 * Удаление товара по его внутреннему UUID
 */
export async function deleteProduct(internalId: string): Promise<{ success: boolean; error?: string }> {
  try {
    await sql`
      DELETE FROM products WHERE internal_id = ${internalId}
    `;
    
    await invalidateHomeRandomProductsCache();
    // Сбрасываем кэш Next.js для этой страницы, чтобы таблица сразу обновилась
    revalidatePath('/dashboard/product-cards');
    revalidatePath('/catalog', 'page'); // Обнуление cache страниц /catalog/...
    return { success: true };
  } catch (error) {
    console.error('Ошибка при удалении товара:', error);
    return { success: false, error: 'Не удалось удалить товар из базы данных.' };
  }
}


/**
 * Получение полных данных одного товара по его внутреннему UUID для формы редактирования
 */
export async function fetchProductByInternalId(internalId: string): Promise<NewProductInput & { internal_id: string; id: string } | null> {
  try {
    const data = await sql`
      SELECT 
        internal_id, id, image_src as "imageSrc", description, 
        description_details as "descriptionDetails", crop_sort as "cropSort", 
        crop_name_eng as "cropName", tags, package_size as "packageSize", 
        crop_size as "cropSize", path_name_eng as "pathName", 
        on_stock_status as "onStockStatus", price, measure_unit as "measureUnit", 
        estimated_on_stock_date as "estimatedOnStockDate"
      FROM products 
      WHERE internal_id = ${internalId} 
      LIMIT 1
    `;

    if (data.length === 0) return null;

    // Приводим типы из БД к интерфейсу (массивы и даты)
    const product = data[0];
    return {
      ...product,
      packageSize: Array.isArray(product.packageSize) ? product.packageSize : [Number(product.packageSize)],
      estimatedOnStockDate: product.estimatedOnStockDate 
        ? new Date(product.estimatedOnStockDate).toISOString().split('T')[0] 
        : '',
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } as any;
  } catch (error) {
    console.error('Ошибка при получении товара по ID:', error);
    throw new Error('Не удалось загрузить данные товара.');
  }
}

/**
 * Получение абсолютно всех товаров из базы данных без ограничений, пагинации и выборки
 */
export async function fetchAllProducts(): Promise<ProductCard[]> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const products = await sql<any[]>`
      SELECT 
        id,
        image_src,
        description,
        description_details,
        crop_sort,
        crop_size,
        crop_name_eng,
        path_name_eng,
        tags,
        package_size,
        on_stock_status,
        estimated_on_stock_date,
        price,
        measure_unit
      FROM products 
      ORDER BY on_stock_status DESC
    `;

    return products.map((row, index) => { // Добавили index для подстраховки
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const parseArray = (val: any) => {
    if (Array.isArray(val)) return val;
    if (typeof val === 'string') {
      try { return JSON.parse(val); } catch { return [val]; }
    }
    return [];
  };

  // Проверяем, преобразуется ли id в число. Если нет — используем index
  const parsedId = Number(row.id);
  const safeId = Number.isNaN(parsedId) ? index : parsedId;

  return {
    productSku: row.id,
    id: safeId, // Теперь здесь точно никогда не будет NaN
    imageSrc: parseArray(row.image_src),
    description: row.description || '',
    descriptionDetails: row.description_details || '',
    cropSort: row.crop_sort || '',
    cropSize: row.crop_size || undefined,
    cropName: row.crop_name_eng || '',
    pathName: row.path_name_eng || 'zubok',
    tags: row.tags ? parseArray(row.tags) : [],
    packageSize: parseArray(row.package_size).map(Number),
    onStockStatus: row.on_stock_status as 'available' | 'not_available' | 'expected', 
    estimatedOnStockDate: row.estimated_on_stock_date ? String(row.estimated_on_stock_date) : undefined,
    price: Number(row.price),
    measureUnit: Number(row.measure_unit || 1),
  };
});


  } catch (error) {
    console.error('Ошибка при получении полного списка товаров из БД:', error);
    throw new Error('Не удалось загрузить все товары.');
  }
}

export async function searchProducts(query: string): Promise<ProductCard[]> {
  const terms = query.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
  if (terms.length === 0) return [];

  const products = await fetchAllProducts();
  return products.filter((product) => {
    if (product.onStockStatus !== 'available') {
      return false;
    }

    const searchableText = [
      product.description,
      product.descriptionDetails,
      product.cropSort,
      product.cropName,
      product.pathName,
      ...(product.tags ?? []),
    ].join(' ').toLocaleLowerCase();

    return terms.every((term) => searchableText.includes(term));
  });
}


/* Для главной страницы надо 8 случайных товаров из БД. Свойства:
-- где есть пагинация реализовать promise.all
*/

// Загрузка восьми случайных элементов из БД для главной страницы
export async function fetchRandomProducts(): Promise<ProductCard[]> {
  try {
    const redis = await getRedisClient();
    if (redis) {
      try {
        const cached = await redis.get(HOME_RANDOM_PRODUCTS_CACHE_KEY);
        if (cached) {
          const products: unknown = JSON.parse(cached);
          if (Array.isArray(products) && products.every(isProductCard)) return products;
          console.error('Homepage product cache contained invalid data; querying PostgreSQL.');
        }
      } catch (error) {
        console.error('Failed to read the homepage product cache:', error);
      }
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const products = await sql<any[]>`
      SELECT 
        id,
        image_src,
        description,
        description_details,
        crop_sort,
        crop_size,
        crop_name_eng,
        path_name_eng,
        tags,
        package_size,
        on_stock_status,
        estimated_on_stock_date,
        price,
        measure_unit
      FROM products 
      WHERE on_stock_status = 'available'
      ORDER BY RANDOM() 
      LIMIT 8
    `;

    const productCards = products.map((row, index) => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const parseArray = (val: any) => {
        if (Array.isArray(val)) return val;
        if (typeof val === 'string') {
          try { return JSON.parse(val); } catch { return [val]; }
        }
        return [];
      };

      const parsedId = Number(row.id);
      const safeId = Number.isNaN(parsedId) ? index : parsedId;

      return {
        productSku: row.id,
        id: safeId,
        imageSrc: parseArray(row.image_src),
        description: row.description || '',
        descriptionDetails: row.description_details || '',
        cropSort: row.crop_sort || '',
        cropSize: row.crop_size || undefined,
        cropName: row.crop_name_eng || '',
        pathName: row.path_name_eng || 'zubok', // Изменено на row.path_name_eng, так как это поле запрашивается в SELECT
        tags: row.tags ? parseArray(row.tags) : [],
        packageSize: parseArray(row.package_size).map(Number),
        onStockStatus: row.on_stock_status as 'available' | 'not_available' | 'expected', 
        estimatedOnStockDate: row.estimated_on_stock_date ? String(row.estimated_on_stock_date) : undefined,
        price: Number(row.price),
        measureUnit: Number(row.measure_unit || 1),
      };
    });

    if (redis) {
      try {
        await redis.set(
          HOME_RANDOM_PRODUCTS_CACHE_KEY,
          JSON.stringify(productCards),
          { EX: HOME_RANDOM_PRODUCTS_CACHE_TTL_SECONDS }
        );
      } catch (error) {
        console.error('Failed to write the homepage product cache:', error);
      }
    }

    return productCards;

  } catch (error) {
    console.error('Ошибка при получении случайных товаров из БД:', error);
    //throw new Error('Не удалось загрузить случайные товары.');
    // В случае ошибки возвращаем пустой массив вместо ошбибки, чтобы страница не падала. 
    return []
  }
}

create table if not exists restaurant_tables (
  id serial primary key,
  table_number integer not null unique,
  name text not null,
  capacity integer not null default 4,
  is_active boolean not null default true,
  qr_code text,
  created_at timestamp not null default now()
);

create table if not exists categories (
  id serial primary key,
  name_ku text not null,
  name_ar text not null,
  name_en text not null,
  icon text,
  sort_order integer not null default 0,
  is_active boolean not null default true
);

create table if not exists menu_items (
  id serial primary key,
  category_id integer not null references categories(id),
  name_ku text not null,
  name_ar text not null,
  name_en text not null,
  description_ku text,
  description_ar text,
  description_en text,
  price numeric(12, 0) not null,
  image_url text,
  preparation_time integer default 15,
  is_available boolean not null default true,
  is_featured boolean not null default false,
  track_stock boolean not null default false,
  stock_count integer not null default 0,
  low_stock_threshold integer not null default 5,
  modifier_options text not null default '[]',
  sort_order integer not null default 0
);

create table if not exists ingredients (
  id serial primary key,
  name_ku text not null,
  name_ar text not null,
  name_en text not null,
  unit text not null default 'g',
  stock_quantity numeric(12, 3) not null default 0,
  low_stock_threshold numeric(12, 3) not null default 0,
  is_active boolean not null default true,
  created_at timestamp not null default now()
);

create table if not exists menu_item_ingredients (
  id serial primary key,
  menu_item_id integer not null references menu_items(id),
  ingredient_id integer not null references ingredients(id),
  quantity_required numeric(12, 3) not null
);

create table if not exists employees (
  id serial primary key,
  name text not null,
  role text not null check (role in ('admin', 'kitchen', 'waiter')),
  phone text,
  username text unique,
  password_hash text,
  is_active boolean not null default true,
  created_at timestamp not null default now()
);

create table if not exists discount_codes (
  id serial primary key,
  code text not null unique,
  type text not null check (type in ('percentage', 'fixed')),
  value numeric(10, 2) not null,
  max_uses integer,
  used_count integer not null default 0,
  is_active boolean not null default true,
  expires_at timestamp,
  created_at timestamp not null default now()
);

create table if not exists table_requests (
  id serial primary key,
  table_id integer not null references restaurant_tables(id),
  table_number integer not null,
  type text not null check (type in ('call_waiter', 'request_bill')),
  status text not null default 'pending' check (status in ('pending', 'done')),
  created_at timestamp not null default now()
);

create table if not exists orders (
  id serial primary key,
  table_id integer not null references restaurant_tables(id),
  table_number integer not null,
  customer_phone text,
  customer_name text,
  notes text,
  order_type text not null default 'dine_in' check (order_type in ('dine_in', 'takeaway')),
  status text not null default 'new' check (status in ('pending_approval', 'new', 'preparing', 'ready', 'delivered', 'cancelled')),
  payment_method text not null check (payment_method in ('cash', 'fib', 'zaincash', 'asia_hawala', 'online')),
  payment_status text not null default 'unpaid' check (payment_status in ('unpaid', 'paid', 'failed', 'refunded')),
  refund_status text not null default 'not_required' check (refund_status in ('not_required', 'pending', 'refunded', 'cash_refunded', 'failed')),
  refund_note text,
  discount_code text,
  discount_amount numeric(12, 0) not null default 0,
  subtotal numeric(12, 0) not null,
  total numeric(12, 0) not null,
  estimated_time integer,
  created_at timestamp not null default now(),
  updated_at timestamp not null default now()
);

create table if not exists order_items (
  id serial primary key,
  order_id integer not null references orders(id),
  menu_item_id integer not null references menu_items(id),
  quantity integer not null,
  unit_price numeric(12, 0) not null,
  notes text
);

create table if not exists order_reviews (
  id serial primary key,
  order_id integer not null references orders(id),
  table_id integer not null references restaurant_tables(id),
  rating integer not null check (rating between 1 and 5),
  comment text,
  created_at timestamp not null default now(),
  unique (order_id)
);

create table if not exists reservations (
  id serial primary key,
  table_id integer references restaurant_tables(id),
  customer_name text not null,
  customer_phone text not null,
  party_size integer not null default 2,
  reservation_time timestamp not null,
  status text not null default 'booked' check (status in ('booked', 'seated', 'cancelled', 'no_show')),
  notes text,
  created_at timestamp not null default now()
);

create table if not exists expenses (
  id serial primary key,
  title text not null,
  category text not null default 'general',
  amount numeric(12, 0) not null,
  note text,
  spent_at timestamp not null default now(),
  created_at timestamp not null default now()
);

create table if not exists auto_offers (
  id serial primary key,
  name text not null,
  min_subtotal numeric(12, 0) not null default 0,
  type text not null check (type in ('percentage', 'fixed')),
  value numeric(10, 2) not null,
  is_active boolean not null default true,
  created_at timestamp not null default now()
);

insert into categories (id, name_ku, name_ar, name_en, icon, sort_order, is_active) values
  (1, 'خواردنی سەرەکی', 'الأطباق الرئيسية', 'Main Dishes', 'utensils', 1, true),
  (2, 'خواردنی خێرا', 'وجبات سريعة', 'Fast Food', 'pizza', 2, true),
  (3, 'خواردنەوەکان', 'المشروبات', 'Drinks', 'coffee', 3, true),
  (4, 'شیرینی', 'حلويات', 'Desserts', 'cake', 4, true)
on conflict (id) do update set
  name_ku = excluded.name_ku,
  name_ar = excluded.name_ar,
  name_en = excluded.name_en,
  icon = excluded.icon,
  sort_order = excluded.sort_order,
  is_active = excluded.is_active;

insert into restaurant_tables (id, table_number, name, capacity, is_active) values
  (1, 1, 'Table 1', 4, true),
  (2, 2, 'Table 2', 4, true),
  (3, 3, 'Table 3', 6, true),
  (4, 4, 'Table 4', 2, true),
  (5, 5, 'Table 5', 8, true)
on conflict (id) do update set
  table_number = excluded.table_number,
  name = excluded.name,
  capacity = excluded.capacity,
  is_active = excluded.is_active;

insert into menu_items (
  id, category_id, name_ku, name_ar, name_en, description_ku, description_ar, description_en,
  price, image_url, preparation_time, is_available, is_featured, track_stock, stock_count,
  low_stock_threshold, modifier_options, sort_order
) values
  (1, 1, 'بریانی مریشک', 'برياني دجاج', 'Chicken Biryani', 'برنجی بۆنخۆش لەگەڵ مریشک', 'أرز عطري مع الدجاج', 'Fragrant rice with chicken', 9000, 'https://images.unsplash.com/photo-1563379091339-03246963d7d1?w=800', 25, true, true, false, 0, 5, '[]', 1),
  (2, 1, 'کەباب', 'كباب', 'Kebab', 'گۆشتی برژاو لەگەڵ نان', 'لحم مشوي مع خبز', 'Grilled meat with bread', 12000, 'https://images.unsplash.com/photo-1529193591184-b1d58069ecdd?w=800', 20, true, true, false, 0, 5, '[]', 2),
  (3, 1, 'دۆڵمە', 'دولمة', 'Dolma', 'دۆڵمەی ماڵی', 'دولمة بيتية', 'Homestyle stuffed vegetables', 8000, 'https://images.unsplash.com/photo-1543352634-a1c51d9f1fa7?w=800', 30, true, false, false, 0, 5, '[]', 3),
  (4, 2, 'بەرگەر', 'برغر', 'Burger', 'بەرگەری گۆشت', 'برغر لحم', 'Beef burger', 7000, 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=800', 15, true, true, false, 0, 5, '[]', 4),
  (5, 2, 'پیتزا', 'بيتزا', 'Pizza', 'پیتزای پەنیر', 'بيتزا جبن', 'Cheese pizza', 10000, 'https://images.unsplash.com/photo-1513104890138-7c749659a591?w=800', 18, true, false, false, 0, 5, '[]', 5),
  (6, 2, 'فرایز', 'بطاطا مقلية', 'Fries', 'پەتاتەی سوورکراوە', 'بطاطا مقرمشة', 'Crispy fries', 3000, 'https://images.unsplash.com/photo-1630384060421-cb20d0e0649d?w=800', 8, true, false, false, 0, 5, '[]', 6),
  (7, 3, 'چای', 'شاي', 'Tea', 'چای گەرم', 'شاي ساخن', 'Hot tea', 1000, 'https://images.unsplash.com/photo-1544787219-7f47ccb76574?w=800', 5, true, false, false, 0, 5, '[]', 7),
  (8, 3, 'قاوە', 'قهوة', 'Coffee', 'قاوەی تازە', 'قهوة طازجة', 'Fresh coffee', 2500, 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=800', 5, true, false, false, 0, 5, '[]', 8),
  (9, 3, 'شەربەت', 'عصير', 'Juice', 'شەربەتی تازە', 'عصير طازج', 'Fresh juice', 3500, 'https://images.unsplash.com/photo-1600271886742-f049cd451bba?w=800', 6, true, false, false, 0, 5, '[]', 9),
  (10, 4, 'کێک', 'كيك', 'Cake', 'پارچە کێک', 'قطعة كيك', 'Cake slice', 4000, 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=800', 5, true, true, false, 0, 5, '[]', 10),
  (11, 4, 'ئایس کریم', 'آيس كريم', 'Ice Cream', 'ئایس کریمی ڤانیلا', 'آيس كريم فانيلا', 'Vanilla ice cream', 3000, 'https://images.unsplash.com/photo-1563805042-7684c019e1cb?w=800', 4, true, false, false, 0, 5, '[]', 11)
on conflict (id) do update set
  category_id = excluded.category_id,
  name_ku = excluded.name_ku,
  name_ar = excluded.name_ar,
  name_en = excluded.name_en,
  description_ku = excluded.description_ku,
  description_ar = excluded.description_ar,
  description_en = excluded.description_en,
  price = excluded.price,
  image_url = excluded.image_url,
  preparation_time = excluded.preparation_time,
  is_available = excluded.is_available,
  is_featured = excluded.is_featured,
  track_stock = excluded.track_stock,
  stock_count = excluded.stock_count,
  low_stock_threshold = excluded.low_stock_threshold,
  modifier_options = excluded.modifier_options,
  sort_order = excluded.sort_order;

insert into ingredients (
  id, name_ku, name_ar, name_en, unit, stock_quantity, low_stock_threshold, is_active
) values
  (1, 'برنج', 'أرز', 'Rice', 'g', 25000, 3000, true),
  (2, 'مریشک', 'دجاج', 'Chicken', 'g', 12000, 2000, true),
  (3, 'گۆشت', 'لحم', 'Meat', 'g', 15000, 2500, true),
  (4, 'ئارد', 'طحين', 'Flour', 'g', 20000, 3000, true),
  (5, 'پەنیر', 'جبن', 'Cheese', 'g', 9000, 1500, true),
  (6, 'پەتاتە', 'بطاطا', 'Potato', 'g', 30000, 4000, true),
  (7, 'چای', 'شاي', 'Tea Leaves', 'g', 3000, 400, true),
  (8, 'قاوە', 'قهوة', 'Coffee Beans', 'g', 4000, 500, true)
on conflict (id) do update set
  name_ku = excluded.name_ku,
  name_ar = excluded.name_ar,
  name_en = excluded.name_en,
  unit = excluded.unit,
  stock_quantity = excluded.stock_quantity,
  low_stock_threshold = excluded.low_stock_threshold,
  is_active = excluded.is_active;

insert into menu_item_ingredients (id, menu_item_id, ingredient_id, quantity_required) values
  (1, 1, 1, 250),
  (2, 1, 2, 180),
  (3, 2, 3, 220),
  (4, 4, 3, 150),
  (5, 5, 4, 180),
  (6, 5, 5, 120),
  (7, 6, 6, 250),
  (8, 7, 7, 8),
  (9, 8, 8, 18)
on conflict (id) do update set
  menu_item_id = excluded.menu_item_id,
  ingredient_id = excluded.ingredient_id,
  quantity_required = excluded.quantity_required;

insert into employees (id, name, role, phone, username, password_hash, is_active) values
  (1, 'Admin', 'admin', null, 'admin', '$2b$10$ElJ5ezpoWEl2c4k1m2TeOee0NSlunf4/L4GVpkf.mTwr6GXNIudUu', true),
  (2, 'Kitchen', 'kitchen', null, 'kitchen', '$2b$10$oK21/cGJQR4bttR2W/G//O5x.ReCE9phYBVltMex7Pn2dPhkx1HXS', true),
  (3, 'Waiter', 'waiter', null, 'waiter', '$2b$10$NbWPiN7EC0j0snng00zoy./mLUPBH6JB1dobDTVoBNmW0TmFIjDaW', true)
on conflict (id) do update set
  name = excluded.name,
  role = excluded.role,
  phone = excluded.phone,
  username = excluded.username,
  password_hash = excluded.password_hash,
  is_active = excluded.is_active;

insert into discount_codes (id, code, type, value, max_uses, used_count, is_active, expires_at) values
  (1, 'WELCOME10', 'percentage', 10, null, 0, true, null),
  (2, 'SAVE5000', 'fixed', 5000, null, 0, true, null)
on conflict (id) do update set
  code = excluded.code,
  type = excluded.type,
  value = excluded.value,
  max_uses = excluded.max_uses,
  used_count = excluded.used_count,
  is_active = excluded.is_active,
  expires_at = excluded.expires_at;

insert into auto_offers (id, name, min_subtotal, type, value, is_active) values
  (1, 'Large Order 10%', 20000, 'percentage', 10, true)
on conflict (id) do update set
  name = excluded.name,
  min_subtotal = excluded.min_subtotal,
  type = excluded.type,
  value = excluded.value,
  is_active = excluded.is_active;

select setval('categories_id_seq', (select max(id) from categories));
select setval('restaurant_tables_id_seq', (select max(id) from restaurant_tables));
select setval('menu_items_id_seq', (select max(id) from menu_items));
select setval('ingredients_id_seq', (select max(id) from ingredients));
select setval('menu_item_ingredients_id_seq', (select max(id) from menu_item_ingredients));
select setval('employees_id_seq', (select max(id) from employees));
select setval('discount_codes_id_seq', (select max(id) from discount_codes));
select setval('auto_offers_id_seq', (select max(id) from auto_offers));

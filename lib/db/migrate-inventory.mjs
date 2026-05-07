import pg from "pg";

const { Pool } = pg;

const databaseUrl = process.env.DATABASE_URL || process.env.SUPABASE_DB_URL;
if (!databaseUrl) throw new Error("Set DATABASE_URL or SUPABASE_DB_URL.");

const usesSupabase = /supabase\.com/i.test(databaseUrl);
const connectionString = databaseUrl.replace(/[?&]sslmode=require\b/, "");

const pool = new Pool({
  connectionString,
  ssl: usesSupabase ? { rejectUnauthorized: false } : undefined,
});

await pool.query(`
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

  create unique index if not exists menu_item_ingredients_unique
    on menu_item_ingredients(menu_item_id, ingredient_id);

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
  on conflict (id) do nothing;

  insert into menu_item_ingredients (menu_item_id, ingredient_id, quantity_required) values
    (1, 1, 250),
    (1, 2, 180),
    (2, 3, 220),
    (4, 3, 150),
    (5, 4, 180),
    (5, 5, 120),
    (6, 6, 250),
    (7, 7, 8),
    (8, 8, 18)
  on conflict (menu_item_id, ingredient_id) do nothing;

  select setval('ingredients_id_seq', greatest((select coalesce(max(id), 1) from ingredients), 1));
  select setval('menu_item_ingredients_id_seq', greatest((select coalesce(max(id), 1) from menu_item_ingredients), 1));
`);

await pool.end();
console.log("Inventory migration complete");

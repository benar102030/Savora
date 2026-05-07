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

alter table orders add column if not exists payment_status text not null default 'unpaid'
  check (payment_status in ('unpaid', 'paid', 'failed', 'refunded'));

update orders
set payment_status = case
  when status = 'cancelled' then 'refunded'
  when payment_method = 'cash' and status in ('delivered', 'ready') then 'paid'
  when payment_method <> 'cash' and status <> 'cancelled' then 'paid'
  else payment_status
end;

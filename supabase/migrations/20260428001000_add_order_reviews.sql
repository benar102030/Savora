create table if not exists order_reviews (
  id serial primary key,
  order_id integer not null references orders(id),
  table_id integer not null references restaurant_tables(id),
  rating integer not null check (rating between 1 and 5),
  comment text,
  created_at timestamp not null default now(),
  unique (order_id)
);

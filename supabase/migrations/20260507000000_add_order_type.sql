alter table orders
  add column if not exists order_type text not null default 'dine_in';

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'orders_order_type_check'
  ) then
    alter table orders
      add constraint orders_order_type_check
      check (order_type in ('dine_in', 'takeaway'));
  end if;
end $$;

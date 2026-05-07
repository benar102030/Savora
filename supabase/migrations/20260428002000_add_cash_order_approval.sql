do $$
begin
  alter table orders drop constraint if exists orders_status_check;

  alter table orders
    add constraint orders_status_check
    check (status in ('pending_approval', 'new', 'preparing', 'ready', 'delivered', 'cancelled'));
end $$;

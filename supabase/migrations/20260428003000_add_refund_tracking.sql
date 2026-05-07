alter table orders
  add column if not exists refund_status text not null default 'not_required',
  add column if not exists refund_note text;

do $$
begin
  alter table orders drop constraint if exists orders_refund_status_check;

  alter table orders
    add constraint orders_refund_status_check
    check (refund_status in ('not_required', 'pending', 'refunded', 'cash_refunded', 'failed'));
end $$;

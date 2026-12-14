-- Telegram order alerts: send each farm order to its farmer once.
alter table public.orders add column farmer_notified_at timestamptz;

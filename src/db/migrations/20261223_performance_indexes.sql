-- Indexes behind the booking lists, dashboards and reports. Idempotent.
create index if not exists bookings_created_idx on bookings(created_at);
create index if not exists bookings_status_idx on bookings(status);
create index if not exists bookings_host_idx on bookings(host_id);
create index if not exists bookings_guest_phone_idx on bookings(guest_phone);
create index if not exists bookings_check_in_idx on bookings(check_in);
create index if not exists orders_created_idx on orders(created_at);
create index if not exists inquiries_created_idx on inquiries(created_at);
create index if not exists inquiry_responses_property_idx on inquiry_responses(property_id);
create index if not exists wallet_transactions_user_idx on wallet_transactions(user_id);
create index if not exists reviews_property_idx on reviews(property_id);
create index if not exists properties_user_idx on properties(user_id);
create index if not exists properties_published_idx on properties(published_at);

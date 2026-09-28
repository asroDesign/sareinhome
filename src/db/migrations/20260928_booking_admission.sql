ALTER TABLE bookings ADD COLUMN IF NOT EXISTS reservation_code varchar(32);
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS checked_in_at timestamptz;
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS funds_released_at timestamptz;
-- Preserve already posted credits; migration must never credit the same stay twice.
UPDATE bookings b SET funds_released_at = w.created_at
FROM wallet_transactions w WHERE b.funds_released_at IS NULL
AND w.kind = 'booking' AND w.user_id = b.host_id
AND (w.ref_id = 'booking-' || b.id::text OR w.ref_id = b.id::text);
-- Existing paid reservations also need a voucher code for host admission.
UPDATE bookings SET reservation_code = upper(substr(md5(id::text || clock_timestamp()::text), 1, 20))
WHERE reservation_code IS NULL AND payment_status = 'paid' AND status IN ('confirmed', 'completed');
CREATE UNIQUE INDEX IF NOT EXISTS bookings_reservation_code_uq ON bookings(reservation_code);

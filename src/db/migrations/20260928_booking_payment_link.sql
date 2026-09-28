ALTER TABLE orders
  ADD COLUMN IF NOT EXISTS booking_id integer REFERENCES bookings(id);

CREATE INDEX IF NOT EXISTS orders_booking_id_idx ON orders(booking_id);

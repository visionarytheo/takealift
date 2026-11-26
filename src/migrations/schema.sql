-- Auth.js required tables
CREATE TABLE users (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  name TEXT,
  email TEXT UNIQUE NOT NULL,
  "emailVerified" TIMESTAMPTZ,
  image TEXT,
  role TEXT NOT NULL DEFAULT 'rider' CHECK (role IN ('rider', 'driver'))
);

CREATE TABLE accounts (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "userId" TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  provider TEXT NOT NULL,
  "providerAccountId" TEXT NOT NULL,
  refresh_token TEXT,
  access_token TEXT,
  expires_at BIGINT,
  token_type TEXT,
  scope TEXT,
  id_token TEXT,
  session_state TEXT,
  UNIQUE(provider, "providerAccountId")
);

CREATE TABLE sessions (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "sessionToken" TEXT UNIQUE NOT NULL,
  "userId" TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires TIMESTAMPTZ NOT NULL
);

-- Lightweight Ride-Hailing Table
CREATE TABLE rides (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  rider_id TEXT NOT NULL REFERENCES users(id),
  driver_id TEXT REFERENCES users(id),
  rider_phone TEXT,
  pickup_address TEXT NOT NULL,
  dropoff_address TEXT NOT NULL,
  pickup_lat DOUBLE PRECISION,
  pickup_lng DOUBLE PRECISION,
  dropoff_lat DOUBLE PRECISION,
  dropoff_lng DOUBLE PRECISION,
  seats INTEGER NOT NULL DEFAULT 1 CHECK (seats BETWEEN 1 AND 4),
  departure_time TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  fare DECIMAL(10, 2) NOT NULL,
  status TEXT NOT NULL DEFAULT 'requested'
    CHECK (status IN ('requested', 'accepted', 'in_progress', 'completed', 'cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS route_fares (
  id SERIAL PRIMARY KEY,
  origin_town TEXT NOT NULL,
  destination_town TEXT NOT NULL,
  price_per_seat NUMERIC(10, 2) NOT NULL,
  private_car_price NUMERIC(10, 2),
  active BOOLEAN NOT NULL DEFAULT TRUE,
  UNIQUE (origin_town, destination_town)
);

-- Seed preset routes (bi-directional)
INSERT INTO route_fares (origin_town, destination_town, price_per_seat, private_car_price)
VALUES
  ('Bethlehem', 'Bethlehem', 25.00, 60.00),
  ('Bethlehem', 'Vereeniging', 300.00, 1200.00),
  ('Vereeniging', 'Bethlehem', 300.00, 1200.00),
  ('Bethlehem', 'Johannesburg', 400.00, 1600.00),
  ('Johannesburg', 'Bethlehem', 400.00, 1600.00),
  ('Bethlehem', 'Pretoria', 450.00, 1800.00),
  ('Pretoria', 'Bethlehem', 450.00, 1800.00)
ON CONFLICT (origin_town, destination_town) DO NOTHING;

CREATE INDEX idx_rides_status ON rides(status);
CREATE INDEX idx_rides_rider ON rides(rider_id);
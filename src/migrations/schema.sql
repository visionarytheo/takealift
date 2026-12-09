CREATE TYPE user_role AS ENUM ('RIDER', 'DRIVER', 'ADMIN', 'SUPERADMIN');
CREATE TYPE ride_status AS ENUM ('REQUESTED', 'ACCEPTED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED');
CREATE TYPE approval_status AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

CREATE OR REPLACE FUNCTION update_modified_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TABLE verification_token (
  identifier TEXT NOT NULL,
  expires TIMESTAMPTZ NOT NULL,
  token TEXT NOT NULL,
  PRIMARY KEY (identifier, token)
);

CREATE TABLE addresses (
  address_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  street_address VARCHAR(255) NOT NULL,
  building_name VARCHAR(100),
  suburb VARCHAR(100),
  city VARCHAR(100) NOT NULL,
  province VARCHAR(100) NOT NULL,
  postal_code VARCHAR(20) NOT NULL,
  country VARCHAR(100) DEFAULT 'South Africa',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_code TEXT NOT NULL,
  name TEXT,
  email TEXT NOT NULL,
  email_verified TIMESTAMPTZ,
  image TEXT,
  phone TEXT,
  address_id UUID REFERENCES addresses(address_id) ON DELETE SET NULL,
  role user_role DEFAULT 'RIDER',
  approval_status approval_status NOT NULL DEFAULT 'PENDING',
  invited_by uuid REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_login_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_users_email UNIQUE (email),
  CONSTRAINT uq_users_user_code UNIQUE (user_code),
  CONSTRAINT uq_users_phone UNIQUE (phone)
);

CREATE TABLE IF NOT EXISTS invites (
  token TEXT PRIMARY KEY,
  inviter_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  phone_number TEXT NOT NULL,
  used_by UUID REFERENCES users(id) ON DELETE SET NULL,
  used_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '48 hours'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE accounts (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "userId" UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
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
  UNIQUE (provider, "providerAccountId")
);

CREATE TABLE sessions (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  "sessionToken" TEXT UNIQUE NOT NULL,
  "userId" UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires TIMESTAMPTZ NOT NULL
);

CREATE TABLE rides (
  ride_id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  rider_id UUID NOT NULL REFERENCES users(id),
  driver_id UUID REFERENCES users(id),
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
  status ride_status NOT NULL DEFAULT 'REQUESTED',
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

INSERT INTO route_fares (origin_town, destination_town, price_per_seat, private_car_price)
VALUES
  ('Bethlehem', 'Bethlehem', 25.00, 60.00),
  ('Bethlehem', 'Vereeniging', 300.00, 1200.00),
  ('Vereeniging', 'Bethlehem', 300.00, 1200.00),
  ('Bethlehem', 'Johannesburg', 400.00, 1600.00),
  ('Johannesburg', 'Bethlehem', 400.00, 1600.00),
  ('Bethlehem', 'Pretoria', 450.00, 1800.00),
  ('Pretoria', 'Bethlehem', 450.00, 1800.00),
  ('Reitz', 'Pretoria', 450.00, 1800.00),
  ('Pretoria', 'Reitz', 450.00, 1800.00),
  ('Reitz', 'Johannesburg', 400.00, 1600.00),
  ('Johannesburg', 'Reitz', 400.00, 1600.00),
  ('Reitz', 'Vereeniging', 300.00, 1200.00),
  ('Vereeniging', 'Reitz', 300.00, 1200.00),
  ('Reitz', 'Bethlehem', 100.00, 400.00),
  ('Bethlehem', 'Reitz', 100.00, 400.00)
ON CONFLICT (origin_town, destination_town) DO NOTHING;

CREATE TRIGGER update_addresses_modtime
BEFORE UPDATE ON addresses
FOR EACH ROW EXECUTE FUNCTION update_modified_column();

CREATE TRIGGER update_users_modtime
BEFORE UPDATE ON users
FOR EACH ROW EXECUTE FUNCTION update_modified_column();

CREATE TRIGGER update_rides_modtime
BEFORE UPDATE ON rides
FOR EACH ROW EXECUTE FUNCTION update_modified_column();

CREATE INDEX idx_rides_status ON rides (status);
CREATE INDEX idx_rides_rider ON rides (rider_id);
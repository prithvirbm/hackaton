-- ENUMS
DO $$ BEGIN
    CREATE TYPE user_role AS ENUM ('consumer', 'provider', 'super_admin');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE charger_status AS ENUM ('available', 'busy', 'offline', 'pending');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE booking_status AS ENUM ('pending', 'active', 'completed', 'cancelled');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE connector_type AS ENUM ('TYPE2', 'CCS2', 'CHADEMO', 'BHARAT_AC_001');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- USERS TABLE
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    auth_id UUID UNIQUE,
    username VARCHAR(100) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role user_role DEFAULT 'consumer',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- CHARGERS TABLE (Locations & Hardware)
CREATE TABLE IF NOT EXISTS chargers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    provider_id UUID REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    address TEXT NOT NULL,
    area VARCHAR(100) NOT NULL,
    lat DOUBLE PRECISION NOT NULL,
    lng DOUBLE PRECISION NOT NULL,
    connector connector_type NOT NULL,
    power_kw DECIMAL(5,2) NOT NULL,
    base_rate DECIMAL(10,2) NOT NULL,
    status charger_status DEFAULT 'pending',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- TRANSACTIONS TABLE
CREATE TABLE IF NOT EXISTS transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    consumer_id UUID REFERENCES users(id),
    charger_id UUID REFERENCES chargers(id),
    start_time TIMESTAMPTZ NOT NULL,
    end_time TIMESTAMPTZ NOT NULL,
    total_price DECIMAL(10,2) NOT NULL,
    status booking_status DEFAULT 'pending',
    payment_method VARCHAR(50) DEFAULT 'UPI',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- REVIEWS TABLE (Bad/Good comments)
CREATE TABLE IF NOT EXISTS reviews (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    transaction_id UUID REFERENCES transactions(id),
    reviewer_id UUID REFERENCES users(id),
    charger_id UUID REFERENCES chargers(id),
    rating INTEGER CHECK (rating >= 1 AND rating <= 5),
    comment TEXT,
    is_bad_review BOOLEAN GENERATED ALWAYS AS (rating <= 2) STORED,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- RLS POLICIES (Disabled for demo purposes)
ALTER TABLE users DISABLE ROW LEVEL SECURITY;
ALTER TABLE chargers DISABLE ROW LEVEL SECURITY;
ALTER TABLE transactions DISABLE ROW LEVEL SECURITY;
ALTER TABLE reviews DISABLE ROW LEVEL SECURITY;

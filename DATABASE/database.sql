```sql
-- ==========================================
-- MEDIBOX - AKILLI İLAÇ KUTUSU
-- SUPABASE DATABASE SCHEMA
-- ==========================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ==========================================
-- 1. SERVO COMMANDS
-- ==========================================

CREATE TABLE IF NOT EXISTS public.servo_commands (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    command_id UUID NOT NULL DEFAULT gen_random_uuid() UNIQUE,

    command TEXT NOT NULL
        CHECK (command IN ('morning', 'evening')),

    status TEXT NOT NULL DEFAULT 'pending'
        CHECK (status IN (
            'pending',
            'processing',
            'completed',
            'failed'
        )),

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    processed_at TIMESTAMPTZ,
    error_message TEXT
);

-- ==========================================
-- 2. DEVICE STATUS
-- ==========================================

CREATE TABLE IF NOT EXISTS public.device_status (
    id INTEGER PRIMARY KEY CHECK (id = 1),

    is_online BOOLEAN NOT NULL DEFAULT FALSE,

    servo_position TEXT NOT NULL DEFAULT 'center'
        CHECK (servo_position IN (
            'center',
            'morning',
            'evening'
        )),

    last_seen TIMESTAMPTZ,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO public.device_status (id)
VALUES (1)
ON CONFLICT (id) DO NOTHING;

-- ==========================================
-- 3. SENSOR LOGS
-- ==========================================

CREATE TABLE IF NOT EXISTS public.sensor_logs (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    detected BOOLEAN NOT NULL,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ==========================================
-- 4. MEDICATION SCHEDULE
-- ==========================================

CREATE TABLE IF NOT EXISTS public.medication_schedule (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    morning_time TIME NOT NULL,
    evening_time TIME NOT NULL,

    enabled BOOLEAN NOT NULL DEFAULT TRUE,

    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Tek aktif zamanlama
CREATE UNIQUE INDEX IF NOT EXISTS
medication_schedule_single_enabled
ON public.medication_schedule (enabled)
WHERE enabled = TRUE;

-- ==========================================
-- 5. INDEXES
-- ==========================================

CREATE INDEX IF NOT EXISTS
idx_servo_commands_status
ON public.servo_commands (status, created_at);

CREATE INDEX IF NOT EXISTS
idx_sensor_logs_created_at
ON public.sensor_logs (created_at DESC);

-- ==========================================
-- 6. ROW LEVEL SECURITY
-- ==========================================

ALTER TABLE public.servo_commands
ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.device_status
ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.sensor_logs
ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.medication_schedule
ENABLE ROW LEVEL SECURITY;

-- ==========================================
-- MEDIBOX DATABASE READY
-- ==========================================
```

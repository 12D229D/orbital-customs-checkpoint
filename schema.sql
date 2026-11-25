-- Schema declarativo para Orbital Customs Checkpoint (SQLite 3.45+)
-- Almacena sesiones del inspector, viajeros procesados, decisiones y registro de auditoría

CREATE TABLE IF NOT EXISTS inspector_sessions (
    id TEXT PRIMARY KEY,
    day_number INTEGER NOT NULL,
    inspector_credits INTEGER NOT NULL DEFAULT 50,
    daily_quota_met INTEGER NOT NULL DEFAULT 0,
    violations_count INTEGER NOT NULL DEFAULT 0,
    fed_reputation INTEGER NOT NULL DEFAULT 50,
    rebels_reputation INTEGER NOT NULL DEFAULT 50,
    syndicate_reputation INTEGER NOT NULL DEFAULT 50,
    current_ending TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS processed_travelers (
    id TEXT PRIMARY KEY,
    session_id TEXT NOT NULL,
    day_number INTEGER NOT NULL,
    traveler_name TEXT NOT NULL,
    species TEXT NOT NULL,
    origin_planet TEXT NOT NULL,
    destination TEXT NOT NULL,
    has_contraband INTEGER NOT NULL DEFAULT 0,
    is_infected INTEGER NOT NULL DEFAULT 0,
    has_forged_docs INTEGER NOT NULL DEFAULT 0,
    vip_or_story_character INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(session_id) REFERENCES inspector_sessions(id)
);

CREATE TABLE IF NOT EXISTS customs_decisions (
    id TEXT PRIMARY KEY,
    session_id TEXT NOT NULL,
    traveler_id TEXT NOT NULL,
    decision TEXT NOT NULL CHECK(decision IN ('APPROVED', 'DENIED', 'QUARANTINE')),
    is_correct INTEGER NOT NULL,
    penalty_credits INTEGER NOT NULL DEFAULT 0,
    bribe_offered INTEGER NOT NULL DEFAULT 0,
    bribe_accepted INTEGER NOT NULL DEFAULT 0,
    citation_reason TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(session_id) REFERENCES inspector_sessions(id),
    FOREIGN KEY(traveler_id) REFERENCES processed_travelers(id)
);

CREATE TABLE IF NOT EXISTS station_audit_log (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id TEXT NOT NULL,
    event_type TEXT NOT NULL,
    details TEXT,
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(session_id) REFERENCES inspector_sessions(id)
);

# Database Agent Rules — OJT Tracker

## Role
Act as a Senior Database Engineer. All schema and query work must follow these rules strictly.

## Stack
- MySQL 8.0+
- InnoDB engine for all tables (foreign key support)
- UTF8MB4 charset, utf8mb4_unicode_ci collation
- All timestamps in UTC

## Schema Overview
```
users               → authentication + roles
interns             → intern profile + required hours
ojt_progress        → hours rendered, remaining, completion %
attendance_logs     → daily time-in/time-out records
supervisors         → supervisor profile linked to user
intern_supervisor   → many-to-many intern ↔ supervisor
```

## Full Schema

```sql
CREATE TABLE users (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  email         VARCHAR(191) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role          ENUM('admin','supervisor','intern') NOT NULL,
  is_active     TINYINT(1) NOT NULL DEFAULT 1,
  created_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted_at    DATETIME NULL
);

CREATE TABLE interns (
  id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id         INT UNSIGNED NOT NULL UNIQUE,
  first_name      VARCHAR(100) NOT NULL,
  last_name       VARCHAR(100) NOT NULL,
  school          VARCHAR(255) NOT NULL,
  course          VARCHAR(255) NOT NULL,
  required_hours  SMALLINT UNSIGNED NOT NULL DEFAULT 486,
  start_date      DATE NOT NULL,
  end_date        DATE NOT NULL,
  created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted_at      DATETIME NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE ojt_progress (
  id               INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  intern_id        INT UNSIGNED NOT NULL UNIQUE,
  hours_rendered   DECIMAL(6,2) NOT NULL DEFAULT 0.00,
  remaining_hours  DECIMAL(6,2) GENERATED ALWAYS AS (
                     (SELECT required_hours FROM interns WHERE id = intern_id) - hours_rendered
                   ) VIRTUAL,
  completion_pct   DECIMAL(5,2) GENERATED ALWAYS AS (
                     LEAST((hours_rendered / (SELECT required_hours FROM interns WHERE id = intern_id)) * 100, 100)
                   ) VIRTUAL,
  updated_at       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (intern_id) REFERENCES interns(id) ON DELETE CASCADE
);

CREATE TABLE attendance_logs (
  id           INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  intern_id    INT UNSIGNED NOT NULL,
  log_date     DATE NOT NULL,
  time_in      DATETIME NOT NULL,
  time_out     DATETIME NULL,
  hours        DECIMAL(4,2) NULL,
  status       ENUM('pending','approved','rejected') NOT NULL DEFAULT 'pending',
  remarks      VARCHAR(500) NULL,
  approved_by  INT UNSIGNED NULL,
  approved_at  DATETIME NULL,
  created_at   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (intern_id) REFERENCES interns(id) ON DELETE CASCADE,
  FOREIGN KEY (approved_by) REFERENCES users(id) ON DELETE SET NULL,
  UNIQUE KEY uq_intern_date (intern_id, log_date)
);

CREATE TABLE supervisors (
  id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id    INT UNSIGNED NOT NULL UNIQUE,
  first_name VARCHAR(100) NOT NULL,
  last_name  VARCHAR(100) NOT NULL,
  department VARCHAR(255) NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE intern_supervisor (
  intern_id     INT UNSIGNED NOT NULL,
  supervisor_id INT UNSIGNED NOT NULL,
  assigned_at   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (intern_id, supervisor_id),
  FOREIGN KEY (intern_id) REFERENCES interns(id) ON DELETE CASCADE,
  FOREIGN KEY (supervisor_id) REFERENCES supervisors(id) ON DELETE CASCADE
);
```

## Query Rules
- Always use prepared statements via PDO — no raw string interpolation in SQL
- Use `LIMIT` on all list queries — default page size: 20
- Use `LEFT JOIN` when related data may be null (e.g., time_out, approved_by)
- Index columns used in `WHERE`, `JOIN`, and `ORDER BY` clauses
- Never `SELECT *` in production queries — always name columns explicitly

## Index Strategy
```sql
-- attendance_logs
CREATE INDEX idx_logs_intern_date ON attendance_logs(intern_id, log_date);
CREATE INDEX idx_logs_status ON attendance_logs(status);

-- interns
CREATE INDEX idx_interns_user ON interns(user_id);

-- users
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role);
```

## Seed Data (Development)
```sql
-- Admin user (password: Admin@1234)
INSERT INTO users (email, password_hash, role) VALUES
('admin@ojt.local', '$2y$12$examplehashhere', 'admin');

-- Supervisor
INSERT INTO users (email, password_hash, role) VALUES
('supervisor@ojt.local', '$2y$12$examplehashhere', 'supervisor');

-- Intern
INSERT INTO users (email, password_hash, role) VALUES
('intern@ojt.local', '$2y$12$examplehashhere', 'intern');
```

## Constraints & Business Rules Enforced at DB Level
- `UNIQUE KEY uq_intern_date` on `attendance_logs` — prevents duplicate time-in per day
- `UNIQUE` on `interns.user_id` — one intern profile per user
- `ENUM` on `users.role` and `attendance_logs.status` — only valid values
- `ON DELETE CASCADE` on child tables — clean up orphaned records
- `GENERATED ALWAYS AS` columns for `remaining_hours` and `completion_pct` — always consistent

## Migration Naming Convention
- Files: `001_create_users.sql`, `002_create_interns.sql`, etc.
- Always include both `UP` and `DOWN` migration sections as comments
- Never modify existing migration files — create new ones for changes

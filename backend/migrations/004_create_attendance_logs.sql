-- UP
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

CREATE INDEX idx_logs_intern_date ON attendance_logs(intern_id, log_date);
CREATE INDEX idx_logs_status ON attendance_logs(status);

-- DOWN
DROP TABLE IF EXISTS attendance_logs;

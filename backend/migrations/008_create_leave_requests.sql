CREATE TABLE IF NOT EXISTS leave_requests (
  id           INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  intern_id    INT UNSIGNED NOT NULL,
  request_date DATE NOT NULL,
  reason       VARCHAR(1000) NOT NULL,
  status       ENUM('pending','approved','rejected') NOT NULL DEFAULT 'pending',
  remarks      VARCHAR(500) NULL,
  reviewed_by  INT UNSIGNED NULL,
  reviewed_at  DATETIME NULL,
  created_at   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (intern_id)   REFERENCES interns(id)  ON DELETE CASCADE,
  FOREIGN KEY (reviewed_by) REFERENCES users(id)    ON DELETE SET NULL
);

CREATE INDEX idx_leave_intern ON leave_requests(intern_id);
CREATE INDEX idx_leave_status ON leave_requests(status);

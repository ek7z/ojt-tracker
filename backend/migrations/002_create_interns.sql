-- UP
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

CREATE INDEX idx_interns_user ON interns(user_id);

-- DOWN
DROP TABLE IF EXISTS interns;

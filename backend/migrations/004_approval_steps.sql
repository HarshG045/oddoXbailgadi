CREATE TABLE IF NOT EXISTS approval_steps (
  id INT AUTO_INCREMENT PRIMARY KEY,
  expense_id INT NOT NULL,
  approver_id INT NOT NULL,
  sequence INT NOT NULL,
  status ENUM('waiting','approved','rejected') DEFAULT 'waiting',
  comment TEXT,
  acted_at TIMESTAMP NULL DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_approval_steps_expense FOREIGN KEY (expense_id) REFERENCES expenses(id) ON DELETE CASCADE,
  CONSTRAINT fk_approval_steps_approver FOREIGN KEY (approver_id) REFERENCES users(id) ON DELETE CASCADE
);

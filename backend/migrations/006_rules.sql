CREATE TABLE IF NOT EXISTS rules (
  id INT AUTO_INCREMENT PRIMARY KEY,
  company_id INT NOT NULL,
  name VARCHAR(255),
  type ENUM('sequential','percentage','specific','hybrid'),
  threshold INT DEFAULT NULL,
  specific_approver_id INT DEFAULT NULL,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_rules_company FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
  CONSTRAINT fk_rules_specific_approver FOREIGN KEY (specific_approver_id) REFERENCES users(id) ON DELETE SET NULL
);

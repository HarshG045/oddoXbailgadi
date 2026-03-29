CREATE TABLE IF NOT EXISTS expenses (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  company_id INT NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  currency_code VARCHAR(10) NOT NULL,
  amount_in_base DECIMAL(10,2),
  category ENUM('travel','food','accommodation','equipment','other'),
  description TEXT,
  date DATE NOT NULL,
  receipt_text TEXT,
  status ENUM('pending','approved','rejected') DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_expenses_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_expenses_company FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE
);

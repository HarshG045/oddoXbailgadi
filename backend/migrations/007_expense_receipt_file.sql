ALTER TABLE expenses
  ADD COLUMN receipt_file_path VARCHAR(512) NULL,
  ADD COLUMN receipt_original_name VARCHAR(255) NULL;

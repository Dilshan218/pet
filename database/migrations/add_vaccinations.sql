-- Run this if you already have pet_clinic DB and only need to add the vaccinations table.
USE pet_clinic;

CREATE TABLE IF NOT EXISTS vaccinations (
  id INT AUTO_INCREMENT PRIMARY KEY,
  pet_name VARCHAR(255) NOT NULL,
  vaccine_name VARCHAR(255) NOT NULL,
  vaccination_date DATE NOT NULL,
  amount DECIMAL(10, 2) NOT NULL DEFAULT 0,
  bill_id INT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (bill_id) REFERENCES bills(id) ON DELETE SET NULL
);

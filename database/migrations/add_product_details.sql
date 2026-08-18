ALTER TABLE products
ADD COLUMN category VARCHAR(50) DEFAULT 'Pet Foods',
ADD COLUMN manufacturing_date DATE,
ADD COLUMN expiry_date DATE;

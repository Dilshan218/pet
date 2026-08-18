-- Add amount column to vaccinations (for existing DBs that already have vaccinations table).
USE pet_clinic;

ALTER TABLE vaccinations ADD COLUMN amount DECIMAL(10, 2) NOT NULL DEFAULT 0 AFTER vaccination_date;

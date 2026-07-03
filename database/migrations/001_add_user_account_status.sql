USE unicycle_marketplace;

ALTER TABLE users
ADD COLUMN account_status ENUM('Active', 'Blocked', 'Deactivated') NOT NULL DEFAULT 'Active' AFTER role;

CREATE INDEX idx_users_account_status ON users(account_status);

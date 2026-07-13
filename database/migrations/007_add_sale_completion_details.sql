-- Explicit sale completion details. Existing sold listings remain NULL because
-- their buyer and payment details cannot be reconstructed reliably.
ALTER TABLE listings
    ADD COLUMN sold_to_user_id INT NULL AFTER sold_at,
    ADD COLUMN payment_status ENUM('Paid', 'Pending') NULL AFTER sold_to_user_id,
    ADD COLUMN payment_method ENUM('Cash', 'E-Transfer', 'Venmo', 'Cash App', 'Trade / Swap', 'Other') NULL AFTER payment_status,
    ADD COLUMN payment_method_other VARCHAR(60) NULL AFTER payment_method,
    ADD CONSTRAINT fk_listings_sold_to_user
        FOREIGN KEY (sold_to_user_id) REFERENCES users(id) ON DELETE SET NULL;

CREATE INDEX idx_listings_sold_to_user ON listings(sold_to_user_id);

ALTER TABLE listing_status_events
    ADD COLUMN buyer_id INT NULL AFTER sale_price,
    ADD COLUMN payment_status ENUM('Paid', 'Pending') NULL AFTER buyer_id,
    ADD COLUMN payment_method ENUM('Cash', 'E-Transfer', 'Venmo', 'Cash App', 'Trade / Swap', 'Other') NULL AFTER payment_status,
    ADD COLUMN payment_method_other VARCHAR(60) NULL AFTER payment_method,
    ADD CONSTRAINT fk_listing_status_events_buyer
        FOREIGN KEY (buyer_id) REFERENCES users(id) ON DELETE SET NULL;

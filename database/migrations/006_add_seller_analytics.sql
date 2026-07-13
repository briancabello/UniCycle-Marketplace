-- Accurate sale tracking. Existing sold listings intentionally remain NULL:
-- their historical actual sale price and sale time are not known reliably.
ALTER TABLE listings
    ADD COLUMN sale_price DECIMAL(10, 2) NULL AFTER asking_price,
    ADD COLUMN sold_at DATETIME NULL AFTER status,
    ADD CONSTRAINT chk_listings_sale_price CHECK (sale_price IS NULL OR sale_price >= 0);

-- Trustworthy status-transition timestamps for weekly seller metrics.
CREATE TABLE listing_status_events (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    listing_id INT NOT NULL,
    from_status ENUM('Draft', 'Pending', 'Active', 'Sold', 'Private', 'Rejected') NOT NULL,
    to_status ENUM('Draft', 'Pending', 'Active', 'Sold', 'Private', 'Rejected') NOT NULL,
    changed_by INT NULL,
    sale_price DECIMAL(10, 2) NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_listing_status_events_listing FOREIGN KEY (listing_id) REFERENCES listings(id) ON DELETE CASCADE,
    CONSTRAINT fk_listing_status_events_user FOREIGN KEY (changed_by) REFERENCES users(id) ON DELETE SET NULL,
    CONSTRAINT chk_listing_status_event_sale_price CHECK (sale_price IS NULL OR sale_price >= 0)
);

CREATE INDEX idx_listing_status_events_listing_created
    ON listing_status_events(listing_id, created_at);
CREATE INDEX idx_listing_status_events_status_created
    ON listing_status_events(to_status, created_at);

-- Durable seller activity. Unlike current favorites or aggregate view totals,
-- these rows remain available for an accurate 30-day time series.
CREATE TABLE listing_activity_events (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    listing_id INT NOT NULL,
    event_type ENUM('View', 'Save', 'Inquiry') NOT NULL,
    actor_id INT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_listing_activity_events_listing FOREIGN KEY (listing_id) REFERENCES listings(id) ON DELETE CASCADE,
    CONSTRAINT fk_listing_activity_events_actor FOREIGN KEY (actor_id) REFERENCES users(id) ON DELETE SET NULL
);

CREATE INDEX idx_listing_activity_events_listing_created
    ON listing_activity_events(listing_id, created_at);
CREATE INDEX idx_listing_activity_events_type_created
    ON listing_activity_events(event_type, created_at);

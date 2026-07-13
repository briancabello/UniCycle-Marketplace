-- Part A: listing-linked reports.
-- Reports reference the listing they concern; deleting a listing keeps the
-- report but clears the link (moderation history survives).
ALTER TABLE inquiries
    MODIFY COLUMN inquiry_type ENUM('General Info', 'Technical Support', 'Listing Report') NOT NULL DEFAULT 'General Info';

ALTER TABLE inquiries
    ADD COLUMN listing_id INT NULL,
    ADD CONSTRAINT fk_inquiries_listing FOREIGN KEY (listing_id) REFERENCES listings(id) ON DELETE SET NULL;

-- Part B: two-way support conversations.
-- Admin replies are visible to the requester; internal notes stay in
-- inquiries.admin_note and never appear here.
CREATE TABLE inquiry_replies (
    id INT AUTO_INCREMENT PRIMARY KEY,
    inquiry_id INT NOT NULL,
    sender_id INT NOT NULL,
    is_admin TINYINT(1) NOT NULL DEFAULT 0,
    body VARCHAR(2000) NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_inquiry_replies_inquiry FOREIGN KEY (inquiry_id) REFERENCES inquiries(id) ON DELETE CASCADE,
    CONSTRAINT fk_inquiry_replies_sender FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX idx_inquiry_replies_inquiry ON inquiry_replies(inquiry_id, created_at);

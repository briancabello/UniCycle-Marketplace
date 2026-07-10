-- Persistent notification center for portal users. Notifications are scoped to
-- one recipient, may point at polymorphic targets, and use read_at for state.
CREATE TABLE notifications (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    type VARCHAR(50) NOT NULL,
    actor_id INT NULL,
    target_type VARCHAR(50) NOT NULL,
    target_id INT NOT NULL,
    message VARCHAR(255) NOT NULL,
    read_at DATETIME NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_notifications_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_notifications_actor FOREIGN KEY (actor_id) REFERENCES users(id) ON DELETE SET NULL
);

CREATE INDEX idx_notifications_user_read_created ON notifications(user_id, read_at, created_at);
CREATE INDEX idx_notifications_target ON notifications(target_type, target_id);

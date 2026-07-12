-- Per-user conversation pins keep inbox organization private to each participant.
CREATE TABLE message_thread_pins (
    thread_id INT NOT NULL,
    user_id INT NOT NULL,
    pinned_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (thread_id, user_id),
    CONSTRAINT fk_message_thread_pins_thread FOREIGN KEY (thread_id) REFERENCES message_threads(id) ON DELETE CASCADE,
    CONSTRAINT fk_message_thread_pins_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

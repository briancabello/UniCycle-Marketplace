CREATE DATABASE IF NOT EXISTS unicycle_marketplace;
USE unicycle_marketplace;

CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    first_name VARCHAR(50) NOT NULL,
    middle_name VARCHAR(50) NULL,
    last_name VARCHAR(50) NOT NULL,
    username VARCHAR(20) NOT NULL UNIQUE,
    email VARCHAR(120) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    role ENUM('student', 'admin') NOT NULL DEFAULT 'student',
    account_status ENUM('Active', 'Blocked', 'Deactivated') NOT NULL DEFAULT 'Active',
    date_of_birth DATE NOT NULL,
    phone_number VARCHAR(20) NOT NULL,
    street VARCHAR(100) NOT NULL,
    city VARCHAR(50) NOT NULL,
    state VARCHAR(50) NOT NULL,
    zip_code VARCHAR(10) NOT NULL,
    avatar VARCHAR(255) NOT NULL DEFAULT '/img/default-avatar.png',
    bio VARCHAR(500) NOT NULL DEFAULT '',
    last_login DATETIME NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE categories (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(50) NOT NULL UNIQUE,
    description VARCHAR(300) NOT NULL DEFAULT '',
    icon VARCHAR(100) NOT NULL DEFAULT 'bi bi-tag',
    status ENUM('Active', 'Proposed', 'Hidden') NOT NULL DEFAULT 'Active',
    created_by INT NOT NULL,
    approved_by INT NULL,
    approved_at DATETIME NULL,
    pending_name VARCHAR(50) NULL UNIQUE,
    pending_description VARCHAR(300) NULL,
    pending_icon VARCHAR(100) NULL,
    pending_status ENUM('None', 'Pending Review', 'Rejected') NOT NULL DEFAULT 'None',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_categories_created_by FOREIGN KEY (created_by) REFERENCES users(id),
    CONSTRAINT fk_categories_approved_by FOREIGN KEY (approved_by) REFERENCES users(id)
);

CREATE TABLE listings (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(100) NOT NULL,
    description TEXT NOT NULL,
    category_id INT NOT NULL,
    owner_id INT NOT NULL,
    retail_price DECIMAL(10, 2) NOT NULL,
    asking_price DECIMAL(10, 2) NOT NULL,
    item_condition ENUM('New', 'Like New', 'Good', 'Fair', 'Poor') NOT NULL DEFAULT 'Good',
    status ENUM('Draft', 'Pending', 'Active', 'Sold', 'Private', 'Rejected') NOT NULL DEFAULT 'Draft',
    views INT NOT NULL DEFAULT 0,
    meetup_location VARCHAR(200) NOT NULL DEFAULT 'Campus Center',
    moderated_by INT NULL,
    moderated_at DATETIME NULL,
    rejection_reason VARCHAR(500) NULL,
    pending_title VARCHAR(100) NULL,
    pending_description TEXT NULL,
    pending_category_id INT NULL,
    pending_retail_price DECIMAL(10, 2) NULL,
    pending_asking_price DECIMAL(10, 2) NULL,
    pending_condition ENUM('New', 'Like New', 'Good', 'Fair', 'Poor') NULL,
    pending_meetup_location VARCHAR(200) NULL,
    pending_status ENUM('None', 'Pending Review', 'Rejected') NOT NULL DEFAULT 'None',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_listings_category FOREIGN KEY (category_id) REFERENCES categories(id),
    CONSTRAINT fk_listings_owner FOREIGN KEY (owner_id) REFERENCES users(id),
    CONSTRAINT fk_listings_moderated_by FOREIGN KEY (moderated_by) REFERENCES users(id),
    CONSTRAINT fk_listings_pending_category FOREIGN KEY (pending_category_id) REFERENCES categories(id),
    CONSTRAINT chk_listings_retail_price CHECK (retail_price >= 0),
    CONSTRAINT chk_listings_asking_price CHECK (asking_price >= 0)
);

CREATE TABLE listing_images (
    id INT AUTO_INCREMENT PRIMARY KEY,
    listing_id INT NOT NULL,
    path VARCHAR(255) NOT NULL,
    filename VARCHAR(255) NULL,
    is_approved BOOLEAN NOT NULL DEFAULT FALSE,
    is_pending BOOLEAN NOT NULL DEFAULT FALSE,
    uploaded_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_listing_images_listing FOREIGN KEY (listing_id) REFERENCES listings(id) ON DELETE CASCADE
);

CREATE TABLE listing_favorites (
    listing_id INT NOT NULL,
    user_id INT NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (listing_id, user_id),
    CONSTRAINT fk_listing_favorites_listing FOREIGN KEY (listing_id) REFERENCES listings(id) ON DELETE CASCADE,
    CONSTRAINT fk_listing_favorites_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE sessions (
    sid VARCHAR(128) PRIMARY KEY,
    expires_at DATETIME NOT NULL,
    data TEXT NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_username ON users(username);
CREATE INDEX idx_users_account_status ON users(account_status);
CREATE INDEX idx_categories_status ON categories(status);
CREATE INDEX idx_listings_status_created_at ON listings(status, created_at);
CREATE INDEX idx_listings_owner_status ON listings(owner_id, status);
CREATE INDEX idx_listings_category_status ON listings(category_id, status);
CREATE INDEX idx_sessions_expires_at ON sessions(expires_at);

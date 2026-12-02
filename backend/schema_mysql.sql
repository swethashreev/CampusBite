-- CampusBite - College Canteen Pre-Order System (MySQL Schema)
CREATE DATABASE IF NOT EXISTS campusbite CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE campusbite;

CREATE TABLE IF NOT EXISTS Users (
    user_id INT AUTO_INCREMENT PRIMARY KEY,
    register_number VARCHAR(50) NOT NULL UNIQUE,
    name VARCHAR(120) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('student', 'admin') NOT NULL DEFAULT 'student',
    department VARCHAR(100) NULL,
    year VARCHAR(30) NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    phone VARCHAR(25) NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    notify_order_updates BOOLEAN NOT NULL DEFAULT TRUE,
    notify_ready_alert BOOLEAN NOT NULL DEFAULT TRUE,
    notify_promos BOOLEAN NOT NULL DEFAULT FALSE,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS Food_Items (
    food_id INT AUTO_INCREMENT PRIMARY KEY,
    food_name VARCHAR(120) NOT NULL,
    description TEXT NULL,
    image VARCHAR(500) NULL,
    category VARCHAR(60) NOT NULL,
    price DECIMAL(10, 2) NOT NULL,
    available_quantity INT NOT NULL DEFAULT 0,
    availability_status ENUM('Available', 'Out of Stock', 'Unavailable') NOT NULL DEFAULT 'Available',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS Orders (
    order_id INT AUTO_INCREMENT PRIMARY KEY,
    order_code VARCHAR(40) NOT NULL UNIQUE,
    user_id INT NOT NULL,
    order_date DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    total_amount DECIMAL(10, 2) NOT NULL,
    payment_method ENUM('Online Payment', 'Pay at Canteen') NOT NULL,
    payment_status ENUM('Paid', 'Unpaid', 'Pending', 'Failed', 'Refunded') NOT NULL DEFAULT 'Unpaid',
    order_status ENUM('Pending', 'Accepted', 'Preparing', 'Ready for Pickup', 'Completed', 'Cancelled') NOT NULL DEFAULT 'Pending',
    notes VARCHAR(300) NULL,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_orders_user FOREIGN KEY (user_id) REFERENCES Users(user_id) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS Order_Items (
    order_item_id INT AUTO_INCREMENT PRIMARY KEY,
    order_id INT NOT NULL,
    food_id INT NULL,
    food_name_snapshot VARCHAR(120) NOT NULL,
    category_snapshot VARCHAR(60) NULL,
    quantity INT NOT NULL,
    unit_price DECIMAL(10, 2) NOT NULL,
    subtotal DECIMAL(10, 2) NOT NULL,
    CONSTRAINT fk_order_items_order FOREIGN KEY (order_id) REFERENCES Orders(order_id) ON DELETE CASCADE,
    CONSTRAINT fk_order_items_food FOREIGN KEY (food_id) REFERENCES Food_Items(food_id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS Payments (
    payment_id INT AUTO_INCREMENT PRIMARY KEY,
    order_id INT NOT NULL,
    payment_method ENUM('Online Payment', 'Pay at Canteen') NOT NULL,
    transaction_id VARCHAR(120) NULL,
    gateway_order_id VARCHAR(120) NULL,
    amount DECIMAL(10, 2) NOT NULL,
    payment_status ENUM('Paid', 'Unpaid', 'Pending', 'Failed', 'Refunded') NOT NULL DEFAULT 'Unpaid',
    payment_date DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    verified_by VARCHAR(100) NULL,
    CONSTRAINT fk_payments_order FOREIGN KEY (order_id) REFERENCES Orders(order_id) ON DELETE CASCADE
) ENGINE=InnoDB;

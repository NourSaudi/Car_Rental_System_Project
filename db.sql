-- Car Rental System Database

CREATE DATABASE IF NOT EXISTS car_rental;
USE car_rental;

-- Offices Table
CREATE TABLE offices (
    office_id INT PRIMARY KEY AUTO_INCREMENT,
    office_location VARCHAR(255) NOT NULL
);

-- Cars Table
CREATE TABLE cars (
    id INT PRIMARY KEY AUTO_INCREMENT,
    model VARCHAR(100) NOT NULL,
    brand VARCHAR(100) NOT NULL,
    plate_id VARCHAR(20) UNIQUE NOT NULL,
    status ENUM('active', 'rented', 'out of service') DEFAULT 'active',
    price_per_day DECIMAL(10,2) NOT NULL,
    office_id INT,
    FOREIGN KEY (office_id) REFERENCES offices(office_id)
);

-- Customers Table
CREATE TABLE customers (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL
);

-- Reservations Table
CREATE TABLE reservations (
    reservation_id INT PRIMARY KEY AUTO_INCREMENT,
    car_id INT NOT NULL,
    customer_id INT NOT NULL,
    total_amount DECIMAL(10,2) NOT NULL,
    rent_start_date DATE NOT NULL,
    rent_end_date DATE NOT NULL,
    status ENUM('reserved', 'picked_up', 'returned', 'cancelled') DEFAULT 'reserved',
    FOREIGN KEY (car_id) REFERENCES cars(id),
    FOREIGN KEY (customer_id) REFERENCES customers(id)
);

-- Payments Table
CREATE TABLE payments (
    payment_id INT PRIMARY KEY AUTO_INCREMENT,
    reservation_id INT NOT NULL,
    amount DECIMAL(10,2) NOT NULL,
    payment_method ENUM('cash', 'card', 'online') DEFAULT 'cash',
    payment_date DATE NOT NULL,
    FOREIGN KEY (reservation_id) REFERENCES reservations(reservation_id)
);

-- Admin Table
CREATE TABLE admin (
    admin_id INT PRIMARY KEY AUTO_INCREMENT,
    username VARCHAR(50) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL
);

-- Sample Data
INSERT INTO offices (office_location) VALUES 
('Downtown'), ('Airport'), ('Mall'), ('Station');

INSERT INTO cars (model, brand, plate_id, status, price_per_day, office_id) VALUES
('Camry', 'Toyota', 'ABC-123', 'active', 50.00, 1),
('Civic', 'Honda', 'XYZ-456', 'active', 45.00, 2),
('Model 3', 'Tesla', 'TES-789', 'rented', 120.00, 1),
('Mustang', 'Ford', 'MUS-111', 'active', 100.00, 3),
('Accord', 'Honda', 'ACC-222', 'active', 55.00, 2),
('Corolla', 'Toyota', 'COR-333', 'out of service', 40.00, 4);

INSERT INTO customers (name, email, password) VALUES
('Ahmed Ali', 'ahmed@test.com', 'ahmed'),
('Sara Mohamed', 'sara@test.com', 'sara'),
('Omar Hassan', 'omar@test.com', 'omar');

INSERT INTO reservations (car_id, customer_id, total_amount, rent_start_date, rent_end_date, status) VALUES
(3, 1, 360.00, '2024-12-20', '2024-12-23', 'picked_up'),
(1, 2, 150.00, '2024-12-25', '2024-12-28', 'reserved');

INSERT INTO payments (reservation_id, amount, payment_method, payment_date) VALUES
(1, 360.00, 'card', '2024-12-20');

INSERT INTO admin (username, password) VALUES
('admin', '$2y$10$ItNUnTP0k2gwoH7tgA4BAOGjQBDO9YWgmon5XxdTg3kBaxxO7poqi');

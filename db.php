<?php
// Database Connection
define('DB_HOST', 'localhost');
define('DB_NAME', 'database-project-s3-main');
define('DB_USER', 'root');
define('DB_PASS', '');

function getDbConnection()
{
    try {
        $pdo = new PDO("mysql:host=" . DB_HOST . ";dbname=" . DB_NAME . ";charset=utf8mb4", DB_USER, DB_PASS);
        $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
        $pdo->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);
        return $pdo;
    } catch (PDOException $e) {
        die(json_encode(['error' => 'Database connection failed']));
    }
}

session_start();
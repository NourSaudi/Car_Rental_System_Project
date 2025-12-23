<?php
require_once 'db.php';
header('Content-Type: application/json');

$action = $_GET['action'] ?? '';
$data = json_decode(file_get_contents('php://input'), true);

switch ($action) {
    case 'login':
        $email = $data['email'] ?? '';
        $password = $data['password'] ?? '';

        $db = getDbConnection();
        $stmt = $db->prepare("SELECT id, name, email, password FROM customers WHERE email = ?");
        $stmt->execute([$email]);
        $user = $stmt->fetch();

        // Support both plain text (demo data) and hashed passwords
        if ($user) {
            $validPassword = ($user['password'] === $password) || password_verify($password, $user['password']);
            if ($validPassword) {
                echo json_encode(['success' => true, 'customer_id' => $user['id'], 'full_name' => $user['name'], 'email' => $user['email']]);
            } else {
                http_response_code(401);
                echo json_encode(['error' => 'Invalid email or password']);
            }
        } else {
            http_response_code(401);
            echo json_encode(['error' => 'Invalid email or password']);
        }
        break;

    case 'register':
        $name = $data['full_name'] ?? '';
        $email = $data['email'] ?? '';
        $password = $data['password'] ?? '';

        $db = getDbConnection();
        $stmt = $db->prepare("SELECT id FROM customers WHERE email = ?");
        $stmt->execute([$email]);

        if ($stmt->fetch()) {
            http_response_code(400);
            echo json_encode(['error' => 'Email already exists']);
        } else {
            $hash = password_hash($password, PASSWORD_DEFAULT);
            $stmt = $db->prepare("INSERT INTO customers (name, email, password) VALUES (?, ?, ?)");
            $stmt->execute([$name, $email, $hash]);
            echo json_encode(['success' => true]);
        }
        break;

    case 'admin_login':
        $username = $data['username'] ?? '';
        $password = $data['password'] ?? '';

        $db = getDbConnection();
        $stmt = $db->prepare("SELECT * FROM admin WHERE username = ?");
        $stmt->execute([$username]);
        $admin = $stmt->fetch();

        if ($admin) {
            $validPassword = ($admin['password'] === $password) || password_verify($password, $admin['password']);
            if ($validPassword) {
                echo json_encode(['success' => true, 'admin_id' => $admin['admin_id'], 'full_name' => 'Admin']);
            } else {
                http_response_code(401);
                echo json_encode(['error' => 'Invalid credentials']);
            }
        } else {
            http_response_code(401);
            echo json_encode(['error' => 'Invalid credentials']);
        }
        break;

    default:
        echo json_encode(['error' => 'Invalid action']);
}
<?php
require_once 'db.php';
header('Content-Type: application/json');

$action = $_GET['action'] ?? '';
$data = json_decode(file_get_contents('php://input'), true);
$db = getDbConnection();

switch ($action) {

    // Get all cars or filter by status
    case 'get_cars':
        $status = $_GET['status'] ?? null;
        $limit = $_GET['limit'] ?? null;

        $sql = "SELECT c.*, c.id as car_id, o.office_location as office_name FROM cars c LEFT JOIN offices o ON c.office_id = o.office_id";
        if ($status)
            $sql .= " WHERE c.status = '$status'";
        $sql .= " ORDER BY c.id DESC";
        if ($limit)
            $sql .= " LIMIT $limit";

        $stmt = $db->query($sql);
        echo json_encode($stmt->fetchAll());
        break;

    // Search cars with filters
    case 'search_cars':
        $where = ["status = 'active'"];
        if (!empty($_GET['brand']))
            $where[] = "brand LIKE '%" . $_GET['brand'] . "%'";
        if (!empty($_GET['model']))
            $where[] = "model LIKE '%" . $_GET['model'] . "%'";
        if (!empty($_GET['office_id']))
            $where[] = "office_id = " . $_GET['office_id'];
        if (!empty($_GET['min_price']))
            $where[] = "price_per_day >= " . $_GET['min_price'];
        if (!empty($_GET['max_price']))
            $where[] = "price_per_day <= " . $_GET['max_price'];

        $sql = "SELECT c.*, c.id as car_id, o.office_location as office_name FROM cars c LEFT JOIN offices o ON c.office_id = o.office_id WHERE " . implode(' AND ', $where);
        $stmt = $db->query($sql);
        echo json_encode($stmt->fetchAll());
        break;

    // Get offices
    case 'get_offices':
        $stmt = $db->query("SELECT office_id, office_location as name, office_location as location FROM offices");
        echo json_encode($stmt->fetchAll());
        break;

    // Get customers
    case 'get_customers':
        $stmt = $db->query("SELECT id as customer_id, name as full_name, email FROM customers");
        echo json_encode($stmt->fetchAll());
        break;

    // Create reservation
    case 'create_reservation':
        $car_id = $data['car_id'];
        $customer_id = $data['customer_id'];
        $pickup = $data['pickup_date'];
        $return = $data['return_date'];

        $stmt = $db->prepare("SELECT price_per_day, status FROM cars WHERE id = ?");
        $stmt->execute([$car_id]);
        $car = $stmt->fetch();

        if (!$car || $car['status'] != 'active') {
            echo json_encode(['error' => 'Car not available']);
            break;
        }

        $days = max(1, (strtotime($return) - strtotime($pickup)) / 86400);
        $total = $days * $car['price_per_day'];

        $stmt = $db->prepare("INSERT INTO reservations (car_id, customer_id, total_amount, rent_start_date, rent_end_date) VALUES (?, ?, ?, ?, ?)");
        $stmt->execute([$car_id, $customer_id, $total, $pickup, $return]);
        echo json_encode(['success' => true, 'reservation_id' => $db->lastInsertId(), 'total_cost' => $total]);
        break;

    // Get customer reservations
    case 'get_customer_reservations':
        $id = $_GET['customer_id'];
        $stmt = $db->prepare("SELECT r.*, c.brand as car_brand, c.model as car_model, c.plate_id, o.office_location as pickup_office_name 
            FROM reservations r 
            JOIN cars c ON r.car_id = c.id 
            LEFT JOIN offices o ON c.office_id = o.office_id 
            WHERE r.customer_id = ? ORDER BY r.reservation_id DESC");
        $stmt->execute([$id]);

        $results = $stmt->fetchAll();
        foreach ($results as &$row) {
            $row['pickup_date'] = $row['rent_start_date'];
            $row['return_date'] = $row['rent_end_date'];
            $row['total_cost'] = $row['total_amount'];
        }
        echo json_encode($results);
        break;

    // Get all reservations
    case 'get_all_reservations':
        $stmt = $db->query("SELECT r.*, cu.name as customer_name, c.brand as car_brand, c.model as car_model, c.plate_id, p.payment_id
            FROM reservations r 
            JOIN customers cu ON r.customer_id = cu.id 
            JOIN cars c ON r.car_id = c.id 
            LEFT JOIN payments p ON r.reservation_id = p.reservation_id 
            ORDER BY r.reservation_id DESC");

        $results = $stmt->fetchAll();
        foreach ($results as &$row) {
            $row['pickup_date'] = $row['rent_start_date'];
            $row['return_date'] = $row['rent_end_date'];
            $row['total_cost'] = $row['total_amount'];
        }
        echo json_encode($results);
        break;

    // Cancel reservation
    case 'cancel_reservation':
        $stmt = $db->prepare("UPDATE reservations SET status = 'cancelled' WHERE reservation_id = ?");
        $stmt->execute([$data['reservation_id']]);
        echo json_encode(['success' => true]);
        break;

    // Process pickup
    case 'process_pickup':
        $stmt = $db->prepare("SELECT car_id FROM reservations WHERE reservation_id = ?");
        $stmt->execute([$data['reservation_id']]);
        $res = $stmt->fetch();

        $db->prepare("UPDATE reservations SET status = 'picked_up' WHERE reservation_id = ?")->execute([$data['reservation_id']]);
        $db->prepare("UPDATE cars SET status = 'rented' WHERE id = ?")->execute([$res['car_id']]);
        echo json_encode(['success' => true]);
        break;

    // Process return
    case 'process_return':
        $stmt = $db->prepare("SELECT car_id FROM reservations WHERE reservation_id = ?");
        $stmt->execute([$data['reservation_id']]);
        $res = $stmt->fetch();

        $db->prepare("UPDATE reservations SET status = 'returned' WHERE reservation_id = ?")->execute([$data['reservation_id']]);
        $db->prepare("UPDATE cars SET status = 'active' WHERE id = ?")->execute([$res['car_id']]);
        echo json_encode(['success' => true]);
        break;

    // Add car
    case 'add_car':
        $stmt = $db->prepare("INSERT INTO cars (plate_id, brand, model, price_per_day, office_id) VALUES (?, ?, ?, ?, ?)");
        $stmt->execute([$data['plate_id'], $data['brand'], $data['model'], $data['price_per_day'], $data['office_id']]);
        echo json_encode(['success' => true]);
        break;

    // Update car status
    case 'update_car_status':
        $stmt = $db->prepare("UPDATE cars SET status = ? WHERE id = ?");
        $stmt->execute([strtolower($data['status']), $data['car_id']]);
        echo json_encode(['success' => true]);
        break;

    // Create payment
    case 'create_payment':
        $stmt = $db->prepare("INSERT INTO payments (reservation_id, amount, payment_method, payment_date) VALUES (?, ?, ?, CURDATE())");
        $stmt->execute([$data['reservation_id'], $data['amount'], strtolower($data['payment_method'])]);
        echo json_encode(['success' => true]);
        break;

    // Get stats
    case 'get_stats':
        $cars = $db->query("SELECT COUNT(*) as c FROM cars")->fetch()['c'];
        $active = $db->query("SELECT COUNT(*) as c FROM reservations WHERE status IN ('reserved','picked_up')")->fetch()['c'];
        $customers = $db->query("SELECT COUNT(*) as c FROM customers")->fetch()['c'];
        $revenue = $db->query("SELECT IFNULL(SUM(amount),0) as c FROM payments")->fetch()['c'];
        echo json_encode(['total_cars' => $cars, 'active_reservations' => $active, 'total_customers' => $customers, 'total_revenue' => $revenue]);
        break;

    default:
        echo json_encode(['error' => 'Invalid action']);
}
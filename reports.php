<?php
require_once 'db.php';
header('Content-Type: application/json');

$type = $_GET['type'] ?? '';
$db = getDbConnection();

switch ($type) {

    // Reservations report
    case 'reservations':
        $from = $_GET['from'];
        $to = $_GET['to'];
        $stmt = $db->prepare("SELECT r.*, cu.name as customer_name, cu.email as customer_email, c.brand as car_brand, c.model as car_model, c.plate_id, r.total_amount as total_cost, r.rent_start_date as pickup_date, r.rent_end_date as return_date
            FROM reservations r 
            JOIN customers cu ON r.customer_id = cu.id 
            JOIN cars c ON r.car_id = c.id 
            WHERE r.rent_start_date BETWEEN ? AND ?");
        $stmt->execute([$from, $to]);
        echo json_encode($stmt->fetchAll());
        break;

    // Car status report
    case 'car_status':
        $date = $_GET['date'];
        $stmt = $db->query("SELECT c.*, o.office_location as office_name FROM cars c LEFT JOIN offices o ON c.office_id = o.office_id");
        $cars = $stmt->fetchAll();

        $summary = ['available' => 0, 'rented' => 0, 'maintenance' => 0, 'out_of_service' => 0];
        foreach ($cars as &$car) {
            if ($car['status'] == 'active') {
                $car['status'] = 'Available';
                $summary['available']++;
            } elseif ($car['status'] == 'rented') {
                $car['status'] = 'Rented';
                $summary['rented']++;
            } else {
                $car['status'] = 'Out of Service';
                $summary['out_of_service']++;
            }
        }
        echo json_encode(['summary' => $summary, 'cars' => $cars]);
        break;

    // Customer report
    case 'customer':
        $id = $_GET['customer_id'];
        $stmt = $db->prepare("SELECT id as customer_id, name as full_name, email, '' as phone, '' as driving_license_number FROM customers WHERE id = ?");
        $stmt->execute([$id]);
        $customer = $stmt->fetch();

        $stmt = $db->prepare("SELECT r.*, c.brand as car_brand, c.model as car_model, c.plate_id, r.total_amount as total_cost, r.rent_start_date as pickup_date, r.rent_end_date as return_date
            FROM reservations r JOIN cars c ON r.car_id = c.id WHERE r.customer_id = ?");
        $stmt->execute([$id]);
        $reservations = $stmt->fetchAll();

        echo json_encode(['customer' => $customer, 'reservations' => $reservations]);
        break;

    // Payments report
    case 'payments':
        $from = $_GET['from'];
        $to = $_GET['to'];
        $stmt = $db->prepare("SELECT p.*, cu.name as customer_name FROM payments p 
            JOIN reservations r ON p.reservation_id = r.reservation_id 
            JOIN customers cu ON r.customer_id = cu.id 
            WHERE p.payment_date BETWEEN ? AND ?");
        $stmt->execute([$from, $to]);
        $payments = $stmt->fetchAll();
        $total = array_sum(array_column($payments, 'amount'));
        echo json_encode(['total' => $total, 'payments' => $payments]);
        break;

    default:
        echo json_encode(['error' => 'Invalid type']);
}
<?php
header('Content-Type: application/json; charset=utf-8');
require_once 'config.php';

function getPostData() {
    $data = file_get_contents('php://input');
    return json_decode($data, true) ?? [];
}

$method = $_SERVER['REQUEST_METHOD'];
$id = isset($_GET['id']) ? $_GET['id'] : 0;

if ($method == 'GET') {
    $result = $conn->query("SELECT * FROM products ORDER BY id DESC");
    $products = [];
    
    while ($row = $result->fetch_assoc()) {
        $products[] = [
            'id' => $row['id'],
            'name' => $row['name'],
            'sku' => $row['sku'],
            'quantity' => (int)$row['quantity'],
            'unit_price' => number_format((float)$row['unit_price'], 2, '.', '')
        ];
    }

    $total = $conn->query("SELECT SUM(quantity * unit_price) as total FROM products");
    $total_value = $total->fetch_assoc()['total'] ?? 0;

    echo json_encode([
        'success' => true,
        'items' => $products,
        'total_value' => (float)number_format($total_value, 2, '.', '')
    ]);
}

else if ($method == 'POST') {
    $data = getPostData();
    
    if (empty($data['name']) || empty($data['sku']) || 
        empty($data['quantity']) || empty($data['unit_price'])) {
        echo json_encode([
            'success' => false,
            'message' => 'All fields are required'
        ]);
        exit;
    }

    $check = $conn->prepare("SELECT id FROM products WHERE sku = ?");
    $check->bind_param('s', $data['sku']);
    $check->execute();
    $result = $check->get_result();
    
    if ($result->num_rows > 0) {
        echo json_encode([
            'success' => false,
            'message' => 'SKU already exists'
        ]);
        exit;
    }

    $sql = "INSERT INTO products (name, sku, quantity, unit_price) VALUES (?, ?, ?, ?)";
    $stmt = $conn->prepare($sql);
    $stmt->bind_param('ssid', 
        $data['name'],
        $data['sku'],
        $data['quantity'],
        $data['unit_price']
    );

    if ($stmt->execute()) {
        echo json_encode([
            'success' => true,
            'message' => 'Product added successfullyyy'
        ]);
    } else {
        echo json_encode([
            'success' => false,
            'message' => 'Could not add product'
        ]);
    }
}

else if ($method == 'PUT') {
    if (!$id) {
        echo json_encode([
            'success' => false,
            'message' => 'No product ID provided'
        ]);
        exit;
    }

    $data = getPostData();

    if (empty($data['name']) || empty($data['sku']) || 
        empty($data['quantity']) || empty($data['unit_price'])) {
        echo json_encode([
            'success' => false,
            'message' => 'All fields are required'
        ]);
        exit;
    }


    $check = $conn->prepare("SELECT id FROM products WHERE sku = ? AND id != ?");
    $check->bind_param('si', $data['sku'], $id);
    $check->execute();
    $result = $check->get_result();
    
    if ($result->num_rows > 0) {
        echo json_encode([
            'success' => false,
            'message' => 'SKU already exists'
        ]);
        exit;
    }

    $sql = "UPDATE products SET name=?, sku=?, quantity=?, unit_price=? WHERE id=?";
    $stmt = $conn->prepare($sql);
    $stmt->bind_param('ssidi',
        $data['name'],
        $data['sku'],
        $data['quantity'],
        $data['unit_price'],
        $id
    );

    if ($stmt->execute()) {
        echo json_encode([
            'success' => true,
            'message' => 'Product updated successfully'
        ]);
    } else {
        echo json_encode([
            'success' => false,
            'message' => 'Could not update product'
        ]);
    }
}

else if ($method == 'DELETE') {
    if (!$id) {
        echo json_encode([
            'success' => false,
            'message' => 'No product ID provided'
        ]);
        exit;
    }

    $sql = "DELETE FROM products WHERE id = ?";
    $stmt = $conn->prepare($sql);
    $stmt->bind_param('i', $id);

    if ($stmt->execute()) {
        echo json_encode([
            'success' => true,
            'message' => 'Product deleted successfully'
        ]);
    } else {
        echo json_encode([
            'success' => false,
            'message' => 'Could not delete product'
        ]);
    }
}

else {
    echo json_encode([
        'success' => false,
        'message' => 'Invalid request method'
    ]);
}

$conn->close();
?>

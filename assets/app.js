const api = 'api/products.php';

function loadProducts() {
    fetch(api)
        .then(function(response) {
            return response.json();
        })
        .then(function(data) {
            if (data.success) {
                showProducts(data.items);
                updateTotalValue(data.total_value);
            } else {
                alert('Could not load products');
            }
        })
        .catch(function(error) {
            alert('Error loading products');
        });
}

function formatPrice(number) {
    return '$' + Number(number).toFixed(2);
}

function updateTotalValue(total) {
    document.getElementById('totalValue').textContent = formatPrice(total);
}

function showProducts(products) {
    const tbody = document.querySelector('#productTable tbody');
    tbody.innerHTML = '';

    products.forEach(function(product) {
        const row = document.createElement('tr');
        
        const safeName = makeTextSafe(product.name);
        const safeSku = makeTextSafe(product.sku);
        
        row.innerHTML = `
            <td>${product.id}</td>
            <td>${safeName}</td>
            <td>${safeSku}</td>
            <td>${product.quantity}</td>
            <td>${formatPrice(product.unit_price)}</td>
            <td>
                <button class="action-btn edit" data-id="${product.id}">Edit</button>
                <button class="action-btn del" data-id="${product.id}">Delete</button>
            </td>
        `;
        tbody.appendChild(row);
    });

    enableSorting();
}

function makeTextSafe(text) {
    return String(text)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
}

const form = document.getElementById('productForm');
form.onsubmit = function(event) {
    event.preventDefault();
    
    const productId = document.getElementById('productId').value;
    const name = document.getElementById('name').value.trim();
    const sku = document.getElementById('sku').value.trim();
    const quantity = Number(document.getElementById('quantity').value);
    const price = Number(document.getElementById('unit_price').value);
    
    if (!name || !sku || quantity < 1 || price < 0.01) {
        alert('Please fill all fields correctly');
        return;
    }
    
    const productData = {
        name: name,
        sku: sku,
        quantity: quantity,
        unit_price: price
    };
    
    if (productId) {
        updateProduct(productId, productData);
    } else {
        createProduct(productData);
    }
};

function createProduct(productData) {
    fetch(api, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify(productData)
    })
    .then(function(response) {
        return response.json();
    })
    .then(function(data) {
        alert(data.message);
        if (data.success) {
            clearForm();
            loadProducts();
        } else {
            alert(data.message || 'Could not create product');
        }
    });
}

function updateProduct(id, productData) {
    fetch(api + '?id=' + id, {
        method: 'PUT',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify(productData)
    })
    .then(function(response) {
        return response.json();
    })
    .then(function(data) {
        alert(data.message);
        if (data.success) {
            clearForm();
            loadProducts();
        } else {
            alert(data.message || 'Could not update product');
        }
    });
}

function clearForm() {
    document.getElementById('productId').value = '';
    form.reset();
}

document.getElementById('cancelBtn').onclick = clearForm;

document.querySelector('#productTable').onclick = function(event) {
    const button = event.target;
    if (!button.matches('button')) return;
    
    const id = button.dataset.id;
    
    if (button.classList.contains('edit')) {
        editProduct(id);
    } else if (button.classList.contains('del')) {
        deleteProduct(id);
    }
};

function editProduct(id) {
    fetch(api)
        .then(function(response) {
            return response.json();
        })
        .then(function(data) {
            const product = data.items.find(function(item) {
                return item.id == id;
            });
            
            if (product) {
                fillForm(product);
                window.scrollTo(0, 0);
            } else {
                alert('Product not found');
            }
        });
}

function fillForm(product) {
    document.getElementById('productId').value = product.id;
    document.getElementById('name').value = product.name;
    document.getElementById('sku').value = product.sku;
    document.getElementById('quantity').value = product.quantity;
    document.getElementById('unit_price').value = product.unit_price;
}

function deleteProduct(id) {
    if (!confirm('Are you sure you want to delete this product?')) {
        return;
    }
    
    fetch(api + '?id=' + id, {
        method: 'DELETE'
    })
    .then(function(response) {
        return response.json();
    })
    .then(function(data) {
        alert(data.message);
        if (data.success) {
            loadProducts();
        } else {
            alert('Could not delete product');
        }
    });
}

loadProducts();

let currentSort = { column: null, order: 'asc' };

function enableSorting() {
    document.querySelectorAll('#productTable th').forEach((header, index) => {
        header.style.cursor = 'pointer';
        header.onclick = () => sortTable(index);
    });
}

function sortTable(columnIndex) {
    const tbody = document.querySelector('#productTable tbody');
    const rows = Array.from(tbody.rows);

    if (currentSort.column === columnIndex) {
        currentSort.order = currentSort.order === 'asc' ? 'desc' : 'asc';
    } else {
        currentSort.column = columnIndex;
        currentSort.order = 'asc';
    }

    rows.sort((a, b) => {
        let valA = a.cells[columnIndex].innerText.trim().replace('$', '');
        let valB = b.cells[columnIndex].innerText.trim().replace('$', '');

        const isNumber = !isNaN(valA) && !isNaN(valB);
        if (isNumber) {
            return currentSort.order === 'asc' ? valA - valB : valB - valA;
        }
        return currentSort.order === 'asc'
            ? valA.localeCompare(valB)
            : valB.localeCompare(valA);
    });

    tbody.innerHTML = '';
    rows.forEach(row => tbody.appendChild(row));
}

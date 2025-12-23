/**
 * Car Rental System - Main JavaScript
 */

// API Base URL
const API_BASE = '';

// ============================================
// Utility Functions
// ============================================

// Show notification
function showNotification(message, type = 'info') {
    const existing = document.querySelector('.notification');
    if (existing) existing.remove();
    
    const notification = document.createElement('div');
    notification.className = `notification alert alert-${type}`;
    notification.style.cssText = 'position: fixed; top: 20px; right: 20px; z-index: 9999; min-width: 300px; animation: slideIn 0.3s ease;';
    notification.innerHTML = `
        <span>${message}</span>
        <button onclick="this.parentElement.remove()" style="background: none; border: none; color: inherit; cursor: pointer; margin-left: 10px;">&times;</button>
    `;
    document.body.appendChild(notification);
    
    setTimeout(() => notification.remove(), 5000);
}

// Format currency
function formatCurrency(amount) {
    return '$' + parseFloat(amount).toFixed(2);
}

// Format date
function formatDate(dateStr) {
    if (!dateStr) return '-';
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}

// Format datetime
function formatDateTime(dateStr) {
    if (!dateStr) return '-';
    const date = new Date(dateStr);
    return date.toLocaleString('en-US', { 
        year: 'numeric', month: 'short', day: 'numeric',
        hour: '2-digit', minute: '2-digit'
    });
}

// Get status badge class
function getStatusBadge(status) {
    const s = (status || '').toLowerCase();
    const statusMap = {
        'active': 'badge-active',
        'available': 'badge-available',
        'rented': 'badge-rented',
        'out of service': 'badge-out-of-service',
        'reserved': 'badge-reserved',
        'picked_up': 'badge-picked-up',
        'returned': 'badge-returned',
        'cancelled': 'badge-cancelled'
    };
    return statusMap[s] || 'badge-info';
}

// API call wrapper
async function apiCall(endpoint, method = 'GET', data = null) {
    const options = {
        method,
        headers: {
            'Content-Type': 'application/json',
        }
    };
    
    if (data && method !== 'GET') {
        options.body = JSON.stringify(data);
    }
    
    try {
        const response = await fetch(endpoint, options);
        const result = await response.json();
        
        if (!response.ok) {
            throw new Error(result.error || 'Request failed');
        }
        
        return result;
    } catch (error) {
        console.error('API Error:', error);
        throw error;
    }
}

// Check if user is logged in
function isLoggedIn() {
    return sessionStorage.getItem('customer_id') !== null;
}

// Get current user
function getCurrentUser() {
    return {
        id: sessionStorage.getItem('customer_id'),
        name: sessionStorage.getItem('customer_name'),
        email: sessionStorage.getItem('customer_email')
    };
}

// Logout
function logout() {
    sessionStorage.clear();
    window.location.href = 'index.html';
}

// ============================================
// Page Initialization
// ============================================

document.addEventListener('DOMContentLoaded', function() {
    updateNavigation();
    initializePage();
});

// Update navigation based on login status
function updateNavigation() {
    const navAuth = document.querySelector('.nav-auth');
    if (!navAuth) return;
    
    if (isLoggedIn()) {
        const user = getCurrentUser();
        navAuth.innerHTML = `
            <span style="color: var(--text-secondary);">Welcome, ${user.name}</span>
            <a href="my_reservations.html" class="btn btn-secondary btn-sm">My Reservations</a>
            <button onclick="logout()" class="btn btn-outline btn-sm">Logout</button>
        `;
    } else {
        navAuth.innerHTML = `
            <a href="login.html" class="btn btn-secondary btn-sm">Login</a>
            <a href="register.html" class="btn btn-primary btn-sm">Register</a>
        `;
    }
}

// Initialize page-specific functionality
function initializePage() {
    const path = window.location.pathname;
    
    if (path.includes('search.html')) {
        initSearchPage();
    } else if (path.includes('reserve.html')) {
        initReservePage();
    } else if (path.includes('my_reservations.html')) {
        initMyReservationsPage();
    } else if (path.includes('admin.html')) {
        initAdminPage();
    } else if (path.includes('reports.html')) {
        initReportsPage();
    } else if (path.includes('index.html') || path.endsWith('/')) {
        initHomePage();
    }
}

// ============================================
// Home Page
// ============================================

async function initHomePage() {
    loadFeaturedCars();
    loadOffices();
}

async function loadFeaturedCars() {
    const container = document.getElementById('featured-cars');
    if (!container) return;
    
    try {
        const cars = await apiCall('api.php?action=get_cars&status=active&limit=6');
        
        if (cars.length === 0) {
            container.innerHTML = '<p class="text-center text-muted">No cars available at the moment.</p>';
            return;
        }
        
        container.innerHTML = cars.map(car => `
            <div class="car-card">
                <div class="car-image">🚗</div>
                <div class="car-details">
                    <h4 class="car-title">${car.brand} ${car.model}</h4>
                    <p class="text-muted">Plate: ${car.plate_id}</p>
                    <div class="flex-between">
                        <div class="car-price">${formatCurrency(car.price_per_day)} <span>/ day</span></div>
                        <a href="reserve.html?car_id=${car.car_id}" class="btn btn-primary btn-sm">Reserve</a>
                    </div>
                </div>
            </div>
        `).join('');
    } catch (error) {
        container.innerHTML = '<p class="text-center text-danger">Failed to load cars.</p>';
    }
}

async function loadOffices() {
    const container = document.getElementById('offices-list');
    if (!container) return;
    
    try {
        const offices = await apiCall('api.php?action=get_offices');
        
        container.innerHTML = offices.map(office => `
            <div class="card">
                <div class="card-body">
                    <h4>${office.name}</h4>
                    <p style="margin-bottom: 0;">📍 ${office.location}</p>
                </div>
            </div>
        `).join('');
    } catch (error) {
        container.innerHTML = '<p class="text-center text-danger">Failed to load offices.</p>';
    }
}

// ============================================
// Search Page
// ============================================

async function initSearchPage() {
    await loadSearchFilters();
    await searchCars();
}

async function loadSearchFilters() {
    // Load offices for filter
    try {
        const offices = await apiCall('api.php?action=get_offices');
        const officeSelect = document.getElementById('filter-office');
        if (officeSelect) {
            officeSelect.innerHTML = '<option value="">All Offices</option>' +
                offices.map(o => `<option value="${o.office_id}">${o.name}</option>`).join('');
        }
    } catch (error) {
        console.error('Failed to load offices:', error);
    }
}

async function searchCars() {
    const container = document.getElementById('search-results');
    if (!container) return;
    
    container.innerHTML = '<div class="flex-center"><div class="spinner"></div></div>';
    
    const params = new URLSearchParams();
    params.append('action', 'search_cars');
    
    const brand = document.getElementById('filter-brand')?.value;
    const model = document.getElementById('filter-model')?.value;
    const category = document.getElementById('filter-category')?.value;
    const office = document.getElementById('filter-office')?.value;
    const minPrice = document.getElementById('filter-min-price')?.value;
    const maxPrice = document.getElementById('filter-max-price')?.value;
    const year = document.getElementById('filter-year')?.value;
    
    if (brand) params.append('brand', brand);
    if (model) params.append('model', model);
    if (category) params.append('category', category);
    if (office) params.append('office_id', office);
    if (minPrice) params.append('min_price', minPrice);
    if (maxPrice) params.append('max_price', maxPrice);
    if (year) params.append('year', year);
    
    try {
        const cars = await apiCall(`api.php?${params.toString()}`);
        
        if (cars.length === 0) {
            container.innerHTML = '<p class="text-center text-muted">No cars found matching your criteria.</p>';
            return;
        }
        
        container.innerHTML = `
            <div class="grid grid-3">
                ${cars.map(car => `
                    <div class="car-card">
                        <div class="car-image">🚗</div>
                        <div class="car-details">
                            <h4 class="car-title">${car.brand} ${car.model}</h4>
                            <p class="text-muted mb-2">📍 ${car.office_name || 'N/A'}</p>
                            <p class="text-muted mb-2">Plate: ${car.plate_id}</p>
                            <span class="badge ${getStatusBadge(car.status)}">${car.status}</span>
                            <div class="flex-between mt-3">
                                <div class="car-price">${formatCurrency(car.price_per_day)} <span>/ day</span></div>
                                ${car.status === 'active' ? 
                                    `<a href="reserve.html?car_id=${car.car_id}" class="btn btn-primary btn-sm">Reserve</a>` : 
                                    '<span class="text-muted">Not Available</span>'}
                            </div>
                        </div>
                    </div>
                `).join('')}
            </div>
        `;
    } catch (error) {
        container.innerHTML = '<p class="text-center text-danger">Failed to search cars.</p>';
    }
}

function clearFilters() {
    document.querySelectorAll('.search-filters input, .search-filters select').forEach(el => {
        el.value = '';
    });
    searchCars();
}

// ============================================
// Reserve Page
// ============================================

async function initReservePage() {
    if (!isLoggedIn()) {
        showNotification('Please login to make a reservation', 'warning');
        setTimeout(() => window.location.href = 'login.html', 2000);
        return;
    }
    
    await loadReserveData();
}

async function loadReserveData() {
    try {
        // Load offices
        const offices = await apiCall('api.php?action=get_offices');
        const pickupOffice = document.getElementById('pickup_office');
        const dropoffOffice = document.getElementById('dropoff_office');
        
        const officeOptions = offices.map(o => `<option value="${o.office_id}">${o.name}</option>`).join('');
        if (pickupOffice) pickupOffice.innerHTML = '<option value="">Select Office</option>' + officeOptions;
        if (dropoffOffice) dropoffOffice.innerHTML = '<option value="">Select Office</option>' + officeOptions;
        
        // Load available cars
        const cars = await apiCall('api.php?action=get_cars&status=active');
        const carSelect = document.getElementById('car_id');
        if (carSelect) {
            carSelect.innerHTML = '<option value="">Select a Car</option>' +
                cars.map(c => `<option value="${c.car_id}" data-price="${c.price_per_day}">${c.brand} ${c.model} - ${formatCurrency(c.price_per_day)}/day</option>`).join('');
        }
        
        // Check URL params for pre-selected car
        const urlParams = new URLSearchParams(window.location.search);
        const carId = urlParams.get('car_id');
        if (carId && carSelect) {
            carSelect.value = carId;
        }
        
        // Set min dates
        const today = new Date().toISOString().split('T')[0];
        document.getElementById('pickup_date')?.setAttribute('min', today);
        document.getElementById('return_date')?.setAttribute('min', today);
        
    } catch (error) {
        showNotification('Failed to load reservation data', 'danger');
    }
}

function calculateTotal() {
    const carSelect = document.getElementById('car_id');
    const pickupDate = document.getElementById('pickup_date')?.value;
    const returnDate = document.getElementById('return_date')?.value;
    const totalDisplay = document.getElementById('total_cost');
    
    if (!carSelect || !pickupDate || !returnDate || !totalDisplay) return;
    
    const selectedOption = carSelect.options[carSelect.selectedIndex];
    const pricePerDay = parseFloat(selectedOption?.dataset.price || 0);
    
    if (pricePerDay && pickupDate && returnDate) {
        const days = Math.ceil((new Date(returnDate) - new Date(pickupDate)) / (1000 * 60 * 60 * 24));
        if (days > 0) {
            const total = days * pricePerDay;
            totalDisplay.textContent = `Total: ${formatCurrency(total)} (${days} days)`;
        } else {
            totalDisplay.textContent = 'Invalid dates';
        }
    }
}

async function createReservation(event) {
    event.preventDefault();
    
    const formData = {
        customer_id: getCurrentUser().id,
        car_id: document.getElementById('car_id').value,
        pickup_date: document.getElementById('pickup_date').value,
        return_date: document.getElementById('return_date').value,
        pickup_office_id: document.getElementById('pickup_office').value,
        dropoff_office_id: document.getElementById('dropoff_office').value
    };
    
    // Validation
    if (!formData.car_id || !formData.pickup_date || !formData.return_date || 
        !formData.pickup_office_id || !formData.dropoff_office_id) {
        showNotification('Please fill in all fields', 'danger');
        return;
    }
    
    if (new Date(formData.return_date) <= new Date(formData.pickup_date)) {
        showNotification('Return date must be after pickup date', 'danger');
        return;
    }
    
    try {
        const result = await apiCall('api.php?action=create_reservation', 'POST', formData);
        showNotification('Reservation created successfully!', 'success');
        setTimeout(() => window.location.href = 'my_reservations.html', 2000);
    } catch (error) {
        showNotification(error.message || 'Failed to create reservation', 'danger');
    }
}

// ============================================
// My Reservations Page
// ============================================

async function initMyReservationsPage() {
    if (!isLoggedIn()) {
        showNotification('Please login to view your reservations', 'warning');
        setTimeout(() => window.location.href = 'login.html', 2000);
        return;
    }
    
    await loadMyReservations();
}

async function loadMyReservations() {
    const container = document.getElementById('reservations-list');
    if (!container) return;
    
    container.innerHTML = '<div class="flex-center"><div class="spinner"></div></div>';
    
    try {
        const reservations = await apiCall(`api.php?action=get_customer_reservations&customer_id=${getCurrentUser().id}`);
        
        if (reservations.length === 0) {
            container.innerHTML = `
                <div class="text-center" style="padding: 3rem;">
                    <p class="text-muted">You don't have any reservations yet.</p>
                    <a href="search.html" class="btn btn-primary">Find a Car</a>
                </div>
            `;
            return;
        }
        
        container.innerHTML = `
            <div class="table-container">
                <table>
                    <thead>
                        <tr>
                            <th>ID</th>
                            <th>Car</th>
                            <th>Pickup Date</th>
                            <th>Return Date</th>
                            <th>Pickup Office</th>
                            <th>Status</th>
                            <th>Total Cost</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${reservations.map(r => `
                            <tr>
                                <td>#${r.reservation_id}</td>
                                <td>${r.car_brand} ${r.car_model}</td>
                                <td>${formatDate(r.pickup_date)}</td>
                                <td>${formatDate(r.return_date)}</td>
                                <td>${r.pickup_office_name}</td>
                                <td><span class="badge ${getStatusBadge(r.status)}">${r.status}</span></td>
                                <td>${formatCurrency(r.total_cost)}</td>
                                <td>
                                    ${r.status === 'Reserved' ? `
                                        <button onclick="cancelReservation(${r.reservation_id})" class="btn btn-danger btn-sm">Cancel</button>
                                    ` : '-'}
                                </td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        `;
    } catch (error) {
        container.innerHTML = '<p class="text-center text-danger">Failed to load reservations.</p>';
    }
}

async function cancelReservation(reservationId) {
    if (!confirm('Are you sure you want to cancel this reservation?')) return;
    
    try {
        await apiCall('api.php?action=cancel_reservation', 'POST', { reservation_id: reservationId });
        showNotification('Reservation cancelled successfully', 'success');
        loadMyReservations();
    } catch (error) {
        showNotification(error.message || 'Failed to cancel reservation', 'danger');
    }
}

// ============================================
// Authentication
// ============================================

async function handleLogin(event) {
    event.preventDefault();
    
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    
    try {
        const result = await apiCall('auth.php?action=login', 'POST', { email, password });
        
        sessionStorage.setItem('customer_id', result.customer_id);
        sessionStorage.setItem('customer_name', result.full_name);
        sessionStorage.setItem('customer_email', result.email);
        
        showNotification('Login successful!', 'success');
        setTimeout(() => window.location.href = 'index.html', 1000);
    } catch (error) {
        showNotification(error.message || 'Login failed', 'danger');
    }
}

async function handleRegister(event) {
    event.preventDefault();
    
    const formData = {
        full_name: document.getElementById('full_name').value,
        email: document.getElementById('email').value,
        password: document.getElementById('password').value
    };
    
    const confirmPassword = document.getElementById('confirm_password').value;
    
    if (formData.password !== confirmPassword) {
        showNotification('Passwords do not match', 'danger');
        return;
    }
    
    try {
        const result = await apiCall('auth.php?action=register', 'POST', formData);
        showNotification('Registration successful! Please login.', 'success');
        setTimeout(() => window.location.href = 'login.html', 2000);
    } catch (error) {
        showNotification(error.message || 'Registration failed', 'danger');
    }
}

// ============================================
// Admin Page
// ============================================

async function initAdminPage() {
    // Check admin login
    const adminId = sessionStorage.getItem('admin_id');
    if (!adminId) {
        document.getElementById('admin-login-form')?.classList.remove('hidden');
        document.getElementById('admin-dashboard')?.classList.add('hidden');
        return;
    }
    
    document.getElementById('admin-login-form')?.classList.add('hidden');
    document.getElementById('admin-dashboard')?.classList.remove('hidden');
    
    await loadAdminDashboard();
}

async function handleAdminLogin(event) {
    event.preventDefault();
    
    const username = document.getElementById('admin_username').value;
    const password = document.getElementById('admin_password').value;
    
    try {
        const result = await apiCall('auth.php?action=admin_login', 'POST', { username, password });
        
        sessionStorage.setItem('admin_id', result.admin_id);
        sessionStorage.setItem('admin_name', result.full_name);
        
        showNotification('Admin login successful!', 'success');
        initAdminPage();
    } catch (error) {
        showNotification(error.message || 'Login failed', 'danger');
    }
}

function adminLogout() {
    sessionStorage.removeItem('admin_id');
    sessionStorage.removeItem('admin_name');
    window.location.reload();
}

async function loadAdminDashboard() {
    await Promise.all([
        loadAdminStats(),
        loadAdminCars(),
        loadAdminReservations()
    ]);
}

async function loadAdminStats() {
    try {
        const stats = await apiCall('api.php?action=get_stats');
        
        document.getElementById('stat-total-cars').textContent = stats.total_cars || 0;
        document.getElementById('stat-active-reservations').textContent = stats.active_reservations || 0;
        document.getElementById('stat-total-customers').textContent = stats.total_customers || 0;
        document.getElementById('stat-total-revenue').textContent = formatCurrency(stats.total_revenue || 0);
    } catch (error) {
        console.error('Failed to load stats:', error);
    }
}

async function loadAdminCars() {
    const container = document.getElementById('admin-cars-table');
    if (!container) return;
    
    try {
        const cars = await apiCall('api.php?action=get_cars');
        
        container.innerHTML = `
            <table>
                <thead>
                    <tr>
                        <th>ID</th>
                        <th>Plate</th>
                        <th>Brand</th>
                        <th>Model</th>
                        <th>Price/Day</th>
                        <th>Status</th>
                        <th>Office</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody>
                    ${cars.map(car => `
                        <tr>
                            <td>${car.car_id}</td>
                            <td>${car.plate_id}</td>
                            <td>${car.brand}</td>
                            <td>${car.model}</td>
                            <td>${formatCurrency(car.price_per_day)}</td>
                            <td><span class="badge ${getStatusBadge(car.status)}">${car.status}</span></td>
                            <td>${car.office_name || '-'}</td>
                            <td>
                                <select onchange="updateCarStatus(${car.car_id}, this.value)" class="form-control" style="width: auto; padding: 0.25rem;">
                                    <option value="active" ${car.status === 'active' ? 'selected' : ''}>Active</option>
                                    <option value="rented" ${car.status === 'rented' ? 'selected' : ''}>Rented</option>
                                    <option value="out of service" ${car.status === 'out of service' ? 'selected' : ''}>Out of Service</option>
                                </select>
                            </td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        `;
    } catch (error) {
        container.innerHTML = '<p class="text-danger">Failed to load cars.</p>';
    }
}

async function loadAdminReservations() {
    const container = document.getElementById('admin-reservations-table');
    if (!container) return;
    
    try {
        const reservations = await apiCall('api.php?action=get_all_reservations');
        
        container.innerHTML = `
            <table>
                <thead>
                    <tr>
                        <th>ID</th>
                        <th>Customer</th>
                        <th>Car</th>
                        <th>Pickup</th>
                        <th>Return</th>
                        <th>Status</th>
                        <th>Total</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody>
                    ${reservations.map(r => `
                        <tr>
                            <td>#${r.reservation_id}</td>
                            <td>${r.customer_name}</td>
                            <td>${r.car_brand} ${r.car_model}</td>
                            <td>${formatDate(r.pickup_date)}</td>
                            <td>${formatDate(r.return_date)}</td>
                            <td><span class="badge ${getStatusBadge(r.status)}">${r.status}</span></td>
                            <td>${formatCurrency(r.total_cost)}</td>
                            <td>
                                ${r.status === 'Reserved' ? `
                                    <button onclick="processPickup(${r.reservation_id})" class="btn btn-sm btn-primary">Pickup</button>
                                ` : ''}
                                ${r.status === 'Picked Up' ? `
                                    <button onclick="processReturn(${r.reservation_id})" class="btn btn-sm btn-success">Return</button>
                                ` : ''}
                                ${r.status === 'Returned' && !hasPayment(r) ? `
                                    <button onclick="openPaymentModal(${r.reservation_id}, ${r.total_cost})" class="btn btn-sm btn-secondary">Payment</button>
                                ` : ''}
                            </td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        `;
    } catch (error) {
        container.innerHTML = '<p class="text-danger">Failed to load reservations.</p>';
    }
}

async function updateCarStatus(carId, status) {
    try {
        await apiCall('api.php?action=update_car_status', 'POST', { car_id: carId, status });
        showNotification('Car status updated', 'success');
    } catch (error) {
        showNotification(error.message || 'Failed to update status', 'danger');
        loadAdminCars();
    }
}

async function processPickup(reservationId) {
    try {
        await apiCall('api.php?action=process_pickup', 'POST', { reservation_id: reservationId });
        showNotification('Pickup processed successfully', 'success');
        loadAdminReservations();
        loadAdminCars();
    } catch (error) {
        showNotification(error.message || 'Failed to process pickup', 'danger');
    }
}

async function processReturn(reservationId) {
    try {
        await apiCall('api.php?action=process_return', 'POST', { reservation_id: reservationId });
        showNotification('Return processed successfully', 'success');
        loadAdminReservations();
        loadAdminCars();
    } catch (error) {
        showNotification(error.message || 'Failed to process return', 'danger');
    }
}

function openPaymentModal(reservationId, amount) {
    document.getElementById('payment_reservation_id').value = reservationId;
    document.getElementById('payment_amount').value = amount;
    document.getElementById('payment-modal').classList.add('active');
}

function closePaymentModal() {
    document.getElementById('payment-modal').classList.remove('active');
}

async function processPayment(event) {
    event.preventDefault();
    
    const formData = {
        reservation_id: document.getElementById('payment_reservation_id').value,
        amount: document.getElementById('payment_amount').value,
        payment_method: document.getElementById('payment_method').value
    };
    
    try {
        await apiCall('api.php?action=create_payment', 'POST', formData);
        showNotification('Payment recorded successfully', 'success');
        closePaymentModal();
        loadAdminReservations();
    } catch (error) {
        showNotification(error.message || 'Failed to process payment', 'danger');
    }
}

function hasPayment(reservation) {
    return reservation.payment_id != null;
}

// Show Add Car Modal
function showAddCarModal() {
    loadOfficesForCarForm();
    document.getElementById('add-car-modal').classList.add('active');
}

function closeAddCarModal() {
    document.getElementById('add-car-modal').classList.remove('active');
}

async function loadOfficesForCarForm() {
    try {
        const offices = await apiCall('api.php?action=get_offices');
        const select = document.getElementById('car_office_id');
        if (select) {
            select.innerHTML = '<option value="">Select Office</option>' +
                offices.map(o => `<option value="${o.office_id}">${o.name}</option>`).join('');
        }
    } catch (error) {
        console.error('Failed to load offices:', error);
    }
}

async function addCar(event) {
    event.preventDefault();
    
    const formData = {
        plate_id: document.getElementById('car_plate_id').value,
        brand: document.getElementById('car_brand').value,
        model: document.getElementById('car_model').value,
        year: document.getElementById('car_year').value,
        color: document.getElementById('car_color').value,
        category: document.getElementById('car_category').value,
        price_per_day: document.getElementById('car_price').value,
        office_id: document.getElementById('car_office_id').value
    };
    
    try {
        await apiCall('api.php?action=add_car', 'POST', formData);
        showNotification('Car added successfully', 'success');
        closeAddCarModal();
        loadAdminCars();
    } catch (error) {
        showNotification(error.message || 'Failed to add car', 'danger');
    }
}

// ============================================
// Reports Page
// ============================================

async function initReportsPage() {
    const adminId = sessionStorage.getItem('admin_id');
    if (!adminId) {
        window.location.href = 'admin.html';
        return;
    }
    
    // Set default dates
    const today = new Date().toISOString().split('T')[0];
    const lastMonth = new Date();
    lastMonth.setMonth(lastMonth.getMonth() - 1);
    
    document.querySelectorAll('input[type="date"]').forEach(input => {
        if (input.id.includes('from')) {
            input.value = lastMonth.toISOString().split('T')[0];
        } else {
            input.value = today;
        }
    });
    
    // Load customers for report
    await loadCustomersForReport();
}

async function loadCustomersForReport() {
    try {
        const customers = await apiCall('api.php?action=get_customers');
        const select = document.getElementById('report-customer');
        if (select) {
            select.innerHTML = '<option value="">Select Customer</option>' +
                customers.map(c => `<option value="${c.customer_id}">${c.full_name} (${c.email})</option>`).join('');
        }
    } catch (error) {
        console.error('Failed to load customers:', error);
    }
}

async function generateReservationsReport() {
    const fromDate = document.getElementById('reservations-from').value;
    const toDate = document.getElementById('reservations-to').value;
    const container = document.getElementById('reservations-report-result');
    
    if (!fromDate || !toDate) {
        showNotification('Please select date range', 'warning');
        return;
    }
    
    container.innerHTML = '<div class="flex-center"><div class="spinner"></div></div>';
    
    try {
        const data = await apiCall(`reports.php?type=reservations&from=${fromDate}&to=${toDate}`);
        
        if (data.length === 0) {
            container.innerHTML = '<p class="text-muted">No reservations found for this period.</p>';
            return;
        }
        
        container.innerHTML = `
            <div class="table-container">
                <table>
                    <thead>
                        <tr>
                            <th>ID</th>
                            <th>Customer</th>
                            <th>Car</th>
                            <th>Plate</th>
                            <th>Pickup Date</th>
                            <th>Return Date</th>
                            <th>Status</th>
                            <th>Total Cost</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${data.map(r => `
                            <tr>
                                <td>#${r.reservation_id}</td>
                                <td>${r.customer_name}<br><small class="text-muted">${r.customer_email}</small></td>
                                <td>${r.car_brand} ${r.car_model}</td>
                                <td>${r.plate_id}</td>
                                <td>${formatDate(r.pickup_date)}</td>
                                <td>${formatDate(r.return_date)}</td>
                                <td><span class="badge ${getStatusBadge(r.status)}">${r.status}</span></td>
                                <td>${formatCurrency(r.total_cost)}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
            <div class="mt-3 text-right">
                <strong>Total: ${formatCurrency(data.reduce((sum, r) => sum + parseFloat(r.total_cost), 0))}</strong>
            </div>
        `;
    } catch (error) {
        container.innerHTML = '<p class="text-danger">Failed to generate report.</p>';
    }
}

async function generateCarStatusReport() {
    const date = document.getElementById('car-status-date').value;
    const container = document.getElementById('car-status-report-result');
    
    if (!date) {
        showNotification('Please select a date', 'warning');
        return;
    }
    
    container.innerHTML = '<div class="flex-center"><div class="spinner"></div></div>';
    
    try {
        const data = await apiCall(`reports.php?type=car_status&date=${date}`);
        
        container.innerHTML = `
            <div class="stats-grid mb-3">
                <div class="stat-card">
                    <div class="stat-value">${data.summary.available}</div>
                    <div class="stat-label">Available</div>
                </div>
                <div class="stat-card">
                    <div class="stat-value">${data.summary.rented}</div>
                    <div class="stat-label">Rented</div>
                </div>
                <div class="stat-card">
                    <div class="stat-value">${data.summary.maintenance}</div>
                    <div class="stat-label">Maintenance</div>
                </div>
                <div class="stat-card">
                    <div class="stat-value">${data.summary.out_of_service}</div>
                    <div class="stat-label">Out of Service</div>
                </div>
            </div>
            <div class="table-container">
                <table>
                    <thead>
                        <tr>
                            <th>Car</th>
                            <th>Plate</th>
                            <th>Office</th>
                            <th>Status</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${data.cars.map(car => `
                            <tr>
                                <td>${car.brand} ${car.model} (${car.year})</td>
                                <td>${car.plate_id}</td>
                                <td>${car.office_name}</td>
                                <td><span class="badge ${getStatusBadge(car.status)}">${car.status}</span></td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        `;
    } catch (error) {
        container.innerHTML = '<p class="text-danger">Failed to generate report.</p>';
    }
}

async function generateCustomerReport() {
    const customerId = document.getElementById('report-customer').value;
    const container = document.getElementById('customer-report-result');
    
    if (!customerId) {
        showNotification('Please select a customer', 'warning');
        return;
    }
    
    container.innerHTML = '<div class="flex-center"><div class="spinner"></div></div>';
    
    try {
        const data = await apiCall(`reports.php?type=customer&customer_id=${customerId}`);
        
        container.innerHTML = `
            <div class="card mb-3">
                <div class="card-body">
                    <h4>${data.customer.full_name}</h4>
                    <p class="mb-1">📧 ${data.customer.email}</p>
                    <p class="mb-1">📞 ${data.customer.phone}</p>
                    <p class="mb-0">🪪 License: ${data.customer.driving_license_number}</p>
                </div>
            </div>
            ${data.reservations.length === 0 ? '<p class="text-muted">No reservations found.</p>' : `
                <div class="table-container">
                    <table>
                        <thead>
                            <tr>
                                <th>ID</th>
                                <th>Car</th>
                                <th>Plate</th>
                                <th>Pickup</th>
                                <th>Return</th>
                                <th>Status</th>
                                <th>Total</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${data.reservations.map(r => `
                                <tr>
                                    <td>#${r.reservation_id}</td>
                                    <td>${r.car_brand} ${r.car_model}</td>
                                    <td>${r.plate_id}</td>
                                    <td>${formatDate(r.pickup_date)}</td>
                                    <td>${formatDate(r.return_date)}</td>
                                    <td><span class="badge ${getStatusBadge(r.status)}">${r.status}</span></td>
                                    <td>${formatCurrency(r.total_cost)}</td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
            `}
        `;
    } catch (error) {
        container.innerHTML = '<p class="text-danger">Failed to generate report.</p>';
    }
}

async function generatePaymentsReport() {
    const fromDate = document.getElementById('payments-from').value;
    const toDate = document.getElementById('payments-to').value;
    const container = document.getElementById('payments-report-result');
    
    if (!fromDate || !toDate) {
        showNotification('Please select date range', 'warning');
        return;
    }
    
    container.innerHTML = '<div class="flex-center"><div class="spinner"></div></div>';
    
    try {
        const data = await apiCall(`reports.php?type=payments&from=${fromDate}&to=${toDate}`);
        
        if (data.payments.length === 0) {
            container.innerHTML = '<p class="text-muted">No payments found for this period.</p>';
            return;
        }
        
        container.innerHTML = `
            <div class="stats-grid mb-3">
                <div class="stat-card">
                    <div class="stat-value">${formatCurrency(data.total)}</div>
                    <div class="stat-label">Total Collected</div>
                </div>
                <div class="stat-card">
                    <div class="stat-value">${data.payments.length}</div>
                    <div class="stat-label">Transactions</div>
                </div>
            </div>
            <div class="table-container">
                <table>
                    <thead>
                        <tr>
                            <th>Payment ID</th>
                            <th>Date</th>
                            <th>Reservation</th>
                            <th>Customer</th>
                            <th>Method</th>
                            <th>Amount</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${data.payments.map(p => `
                            <tr>
                                <td>#${p.payment_id}</td>
                                <td>${formatDateTime(p.payment_date)}</td>
                                <td>#${p.reservation_id}</td>
                                <td>${p.customer_name}</td>
                                <td>${p.payment_method}</td>
                                <td>${formatCurrency(p.amount)}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        `;
    } catch (error) {
        container.innerHTML = '<p class="text-danger">Failed to generate report.</p>';
    }
}

// Tab switching
function switchTab(tabName) {
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.remove('active');
        if (btn.dataset.tab === tabName) btn.classList.add('active');
    });
    
    document.querySelectorAll('.tab-content').forEach(content => {
        content.classList.remove('active');
        if (content.id === tabName) content.classList.add('active');
    });
}

// Print report
function printReport(sectionId) {
    const content = document.getElementById(sectionId);
    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
        <html>
        <head>
            <title>Report</title>
            <link rel="stylesheet" href="style.css">
            <style>
                body { background: white; color: black; padding: 20px; }
                .badge { padding: 2px 8px; border-radius: 4px; }
            </style>
        </head>
        <body>${content.innerHTML}</body>
        </html>
    `);
    printWindow.document.close();
    printWindow.print();
}

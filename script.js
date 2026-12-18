




"use strict";

// =====================================
// GADGET POS - ZAMBOANGA CITY
// =====================================


// LOGIN ACCOUNTS (DEMO) - Admin has full access, Staff has limited access
const USERS = [
    {username: "admin", password: "admin123", role: "Admin", name: "Administrator"},
    {username: "staff", password: "staff123", role: "Staff", name: "Staff"}
];


// DEFAULT PRODUCTS
const defaultProducts = [
    {id: 1, barcode: "100001", name: "Samsung A15", category: "Cellphone", price: 8500, stock: 10},
    {id: 2, barcode: "100002", name: "iPhone 13", category: "Cellphone", price: 22000, stock: 5},
    {id: 3, barcode: "100003", name: "Redmi Note 13", category: "Cellphone", price: 9500, stock: 8},
    {id: 4, barcode: "100004", name: "Bluetooth Earphones", category: "Accessories", price: 500, stock: 20},
    {id: 5, barcode: "100005", name: "Power Bank", category: "Accessories", price: 850, stock: 15},
    {id: 6, barcode: "100006", name: "Charger", category: "Accessories", price: 250, stock: 30},
    {id: 7, barcode: "100007", name: "Smart Watch", category: "Gadgets", price: 1500, stock: 12}
];

// STORAGE
function loadData(key, fallback) {
    try {
        const data = localStorage.getItem(key);
        return data ? JSON.parse(data) : fallback;
    } catch (error) {
        console.error("Storage error:", error);
        return fallback;
    }
}

let products = loadData("gadget_products", defaultProducts);
let customers = loadData("gadget_customers", []);
let sales = loadData("gadget_sales", []);
let cart = [];

// SAVE
function saveData() {
    try {
        localStorage.setItem("gadget_products", JSON.stringify(products));
        localStorage.setItem("gadget_customers", JSON.stringify(customers));
        localStorage.setItem("gadget_sales", JSON.stringify(sales));
        return true;
    } catch (error) {
        alert("Unable to save data. Browser storage may be full.");
        console.error(error);
        return false;
    }
}

// MONEY FORMAT
function money(amount) {
    return "₱" + Number(amount).toLocaleString("en-PH", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
}

// SAFE HTML
function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, c => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[c]);
}


// =====================================
// LOGIN SYSTEM (ADMIN / STAFF)
// =====================================

let currentUser = null;

function isAdmin() {
    return currentUser !== null && currentUser.role === "Admin";
}

function requireAdmin() {
    if (isAdmin()) return true;
    alert("Only the Admin can do this.");
    return false;
}

document.getElementById("loginForm").addEventListener("submit", function(e) {
    e.preventDefault();

    const username = document.getElementById("username").value.trim().toLowerCase();
    const password = document.getElementById("password").value;

    const user = USERS.find(u => u.username === username && u.password === password);

    if (user) {
        sessionStorage.setItem("gadget_user", user.username);
        document.getElementById("loginError").textContent = "";
        openSystem(user);
    } else {
        document.getElementById("loginError").textContent =
            "Incorrect username or password!";
    }
});

function openSystem(user) {
    currentUser = user;

    document.body.classList.toggle("role-admin", user.role === "Admin");
    document.body.classList.toggle("role-staff", user.role === "Staff");

    document.getElementById("loginPage").classList.add("hidden");
    document.getElementById("app").classList.remove("hidden");

    document.getElementById("userName").textContent = user.name;
    document.getElementById("userRole").textContent = user.role;

    document.getElementById("currentDate").textContent =
        new Date().toLocaleDateString("en-PH", {
            year: "numeric",
            month: "long",
            day: "numeric"
        });

    showSection("dashboard", document.querySelector(".sidebar button"));
    initializePOS();
}

function logout() {
    sessionStorage.removeItem("gadget_user");
    currentUser = null;
    cart = [];

    document.body.classList.remove("role-admin", "role-staff");
    document.getElementById("app").classList.add("hidden");
    document.getElementById("loginPage").classList.remove("hidden");
    document.getElementById("loginForm").reset();
}

const savedUser = USERS.find(u => u.username === sessionStorage.getItem("gadget_user"));
if (savedUser) {
    openSystem(savedUser);
}

// =====================================
// NAVIGATION
// =====================================

function showSection(sectionId, button) {
    const target = document.getElementById(sectionId);

    if (target.classList.contains("admin-only") && !isAdmin()) {
        alert("This section is for the Admin only.");
        return;
    }

    document.querySelectorAll(".section").forEach(section => {
        section.classList.add("hidden");
    });

    target.classList.remove("hidden");

    document.querySelectorAll(".sidebar button").forEach(btn => {
        btn.classList.remove("active");
    });

    if (button) button.classList.add("active");

    renderAll();
    if (sectionId === "reports") generateReport();
}

// =====================================
// PRODUCT MANAGEMENT
// =====================================

function addProduct() {
    if (!requireAdmin()) return;

    const barcode = document.getElementById("productBarcode").value.trim();
    const name = document.getElementById("productName").value.trim();
    const category = document.getElementById("productCategory").value.trim();
    const priceText = document.getElementById("productPrice").value;
    const stockText = document.getElementById("productStock").value;

    const price = Number(priceText);
    const stock = Number(stockText);

    if (!barcode || !name || !category ||
        priceText === "" || stockText === "" ||
        !Number.isFinite(price) || !Number.isInteger(stock) ||
        price <= 0 || stock < 0) {
        alert("Please enter valid product information.");
        return;
    }

    if (products.some(p => p.barcode === barcode)) {
        alert("Barcode already exists!");
        return;
    }

    products.push({
        id: Date.now(),
        barcode,
        name,
        category,
        price,
        stock
    });

    if (!saveData()) {
        products.pop();
        return;
    }

    document.getElementById("productBarcode").value = "";
    document.getElementById("productName").value = "";
    document.getElementById("productCategory").value = "";
    document.getElementById("productPrice").value = "";
    document.getElementById("productStock").value = "";

    renderAll();
    alert("Product successfully added!");
}

function renderProducts() {
    const table = document.getElementById("productTable");
    if (!table) return;

    const search = document.getElementById("productSearch").value.toLowerCase();

    table.innerHTML = products
        .filter(p =>
            p.name.toLowerCase().includes(search) ||
            p.category.toLowerCase().includes(search) ||
            p.barcode.includes(search)
        )
        .map(p => `
            <tr>
                <td>${escapeHTML(p.barcode)}</td>
                <td>${escapeHTML(p.name)}</td>
                <td>${escapeHTML(p.category)}</td>
                <td>${money(p.price)}</td>
                <td>${p.stock}</td>
                <td>
                    <button class="delete-btn"
                        onclick="deleteProduct(${p.id})">Delete</button>
                </td>
            </tr>
        `).join("");
}

function deleteProduct(id) {
    if (!requireAdmin()) return;

    if (cart.some(item => item.id === id)) {
        alert("Remove this product from the cart first.");
        return;
    }

    if (!confirm("Delete this product?")) return;

    const oldProducts = products;
    products = products.filter(p => p.id !== id);

    if (!saveData()) {
        products = oldProducts;
        return;
    }

    renderAll();
}

// =====================================
// BARCODE SCANNER
// =====================================

function scanBarcode() {
    const code = document.getElementById("barcodeInput").value.trim();

    if (!code) {
        alert("Please scan or enter a barcode.");
        return;
    }

    const product = products.find(p => p.barcode === code);

    if (!product) {
        alert("Product barcode not found!");
        return;
    }

    addToCart(product.id);

    document.getElementById("barcodeInput").value = "";
    document.getElementById("barcodeInput").focus();
}

document.getElementById("barcodeInput").addEventListener("keydown", function(e) {
    if (e.key === "Enter") {
        e.preventDefault();
        scanBarcode();
    }
});

// =====================================
// POINT OF SALE
// =====================================

function renderPOS() {
    const container = document.getElementById("posProducts");
    if (!container) return;

    const search = document.getElementById("posSearch").value.toLowerCase();

    container.innerHTML = products
        .filter(p =>
            p.name.toLowerCase().includes(search) ||
            p.category.toLowerCase().includes(search) ||
            p.barcode.includes(search)
        )
        .map(p => `
            <div class="product-card">
                <h3>${escapeHTML(p.name)}</h3>
                <p>${money(p.price)}</p>
                <small>Barcode: ${escapeHTML(p.barcode)}</small><br>
                <small>Stock: ${p.stock}</small>
                <button onclick="addToCart(${p.id})"
                    ${p.stock <= 0 ? "disabled" : ""}>
                    ${p.stock <= 0 ? "Out of Stock" : "Add to Cart"}
                </button>
            </div>
        `).join("");
}

function addToCart(id) {
    const product = products.find(p => p.id === id);

    if (!product || product.stock <= 0) {
        alert("Product is out of stock!");
        return;
    }

    const existing = cart.find(item => item.id === id);

    if (existing) {
        if (existing.quantity >= product.stock) {
            alert("Not enough stock!");
            return;
        }
        existing.quantity++;
    } else {
        cart.push({
            id: product.id,
            name: product.name,
            price: product.price,
            quantity: 1
        });
    }

    renderCart();
}

function renderCart() {
    const container = document.getElementById("cartItems");
    if (!container) return;

    container.innerHTML = cart.map(item => `
        <div class="cart-item">
            <div>
                <strong>${escapeHTML(item.name)}</strong><br>
                ${money(item.price)} x ${item.quantity}
            </div>
            <div>
                ${money(item.price * item.quantity)}
                <br>
                <button onclick="removeFromCart(${item.id})">Remove</button>
            </div>
        </div>
    `).join("");

    document.getElementById("cartTotal").textContent = money(getTotal());
    calculateChange();
}

function removeFromCart(id) {
    cart = cart.filter(item => item.id !== id);
    renderCart();
}

function getTotal() {
    return cart.reduce((sum, item) =>
        sum + item.price * item.quantity, 0
    );
}

function calculateChange() {
    const cashInput = document.getElementById("cashReceived");
    if (!cashInput) return;

    const cash = Number(cashInput.value) || 0;
    const change = cash - getTotal();

    document.getElementById("change").textContent =
        money(Math.max(0, change));
}

function clearCart() {
    cart = [];
    document.getElementById("cashReceived").value = "";
    renderCart();
}

// =====================================
// CUSTOMER MANAGEMENT
// =====================================

function addCustomer() {
    const name = document.getElementById("customerName").value.trim();
    const phone = document.getElementById("customerPhone").value.trim();
    const address = document.getElementById("customerAddress").value.trim();

    if (!name || !phone) {
        alert("Customer name and phone are required.");
        return;
    }

    customers.push({
        id: Date.now(),
        name,
        phone,
        address
    });

    if (!saveData()) {
        customers.pop();
        return;
    }

    document.getElementById("customerName").value = "";
    document.getElementById("customerPhone").value = "";
    document.getElementById("customerAddress").value = "";

    renderAll();
    alert("Customer added successfully!");
}

function renderCustomers() {
    const table = document.getElementById("customerTable");
    if (!table) return;

    table.innerHTML = customers.map(c => `
        <tr>
            <td>${escapeHTML(c.name)}</td>
            <td>${escapeHTML(c.phone)}</td>
            <td>${escapeHTML(c.address || "-")}</td>
            <td class="admin-only">
                <button class="delete-btn"
                    onclick="deleteCustomer(${c.id})">Delete</button>
            </td>
        </tr>
    `).join("");

    const select = document.getElementById("customerSelect");
    const selected = select.value;

    select.innerHTML = '<option value="">Walk-in Customer</option>' +
        customers.map(c =>
            `<option value="${c.id}">${escapeHTML(c.name)}</option>`
        ).join("");

    if (customers.some(c => String(c.id) === selected)) {
        select.value = selected;
    }
}

function deleteCustomer(id) {
    if (!requireAdmin()) return;

    if (!confirm("Delete this customer?")) return;

    const oldCustomers = customers;
    customers = customers.filter(c => c.id !== id);

    if (!saveData()) {
        customers = oldCustomers;
        return;
    }

    renderCustomers();
    updateDashboard();
}

// =====================================
// INVENTORY MANAGEMENT
// =====================================

function renderInventory() {
    const table = document.getElementById("inventoryTable");
    if (!table) return;

    table.innerHTML = products.map(p => {
        const low = p.stock <= 5;

        return `
            <tr>
                <td>${escapeHTML(p.barcode)}</td>
                <td>${escapeHTML(p.name)}</td>
                <td>${escapeHTML(p.category)}</td>
                <td>${p.stock}</td>
                <td class="${low ? "low-stock" : "available"}">
                    ${p.stock === 0 ? "OUT OF STOCK" :
                      low ? "LOW STOCK" : "AVAILABLE"}
                </td>
            </tr>
        `;
    }).join("");

    const select = document.getElementById("stockProduct");

    select.innerHTML = products.map(p =>
        `<option value="${p.id}">${escapeHTML(p.name)} - Stock: ${p.stock}</option>`
    ).join("");

    const lowProducts = products.filter(p => p.stock <= 5);

    document.getElementById("lowStockAlert").innerHTML =
        lowProducts.length
        ? `<div class="panel low-stock">
            Warning! ${lowProducts.length} product(s) have low stock.
           </div>`
        : "";
    
    document.getElementById("dashboardLowStock").innerHTML =
        lowProducts.length
        ? lowProducts.map(p =>
            `<p class="low-stock">${escapeHTML(p.name)} - ${p.stock} left</p>`
          ).join("")
        : "<p>All products have sufficient stock.</p>";
}

function addStock() {
    const id = Number(document.getElementById("stockProduct").value);
    const quantityText = document.getElementById("stockQuantity").value;
    const quantity = Number(quantityText);

    const product = products.find(p => p.id === id);

    if (!product || quantityText === "" ||
        !Number.isInteger(quantity) || quantity <= 0) {
        alert("Select a product and enter a valid quantity.");
        return;
    }

    const oldStock = product.stock;
    product.stock += quantity;

    if (!saveData()) {
        product.stock = oldStock;
        return;
    }

    document.getElementById("stockQuantity").value = "";

    renderAll();
    alert("Inventory successfully updated!");
}

// =====================================
// CHECKOUT AND RECEIPT
// =====================================

function checkout() {
    if (cart.length === 0) {
        alert("Your cart is empty!");
        return;
    }

    // Check inventory before payment
    for (const item of cart) {
        const product = products.find(p => p.id === item.id);

        if (!product || product.stock < item.quantity) {
            alert("Insufficient stock: " + item.name);
            return;
        }
    }

    const total = getTotal();
    const cash = Number(document.getElementById("cashReceived").value);

    if (!Number.isFinite(cash) || cash < total) {
        alert("Insufficient cash payment!");
        return;
    }

    const customerId = document.getElementById("customerSelect").value;
    const customer = customers.find(c => String(c.id) === customerId);

    const transaction = {
        id: "TRX-" + Date.now(),
        timestamp: new Date().toISOString(),
        date: new Date().toLocaleString("en-PH"),
        customer: customer ? customer.name : "Walk-in Customer",
        cashier: currentUser ? currentUser.name : "-",
        items: cart.map(item => ({...item})),
        total,
        cash,
        change: cash - total
    };

    const oldProducts = JSON.stringify(products);

    cart.forEach(item => {
        const product = products.find(p => p.id === item.id);
        product.stock -= item.quantity;
    });

    sales.push(transaction);

    if (!saveData()) {
        products = JSON.parse(oldProducts);
        sales.pop();
        return;
    }

    printReceipt(transaction);

    cart = [];
    document.getElementById("cashReceived").value = "";
    document.getElementById("customerSelect").value = "";

    renderCart();
    renderAll();

    alert("Payment successful!");
}

function printReceipt(transaction) {
    const receipt = window.open("", "_blank", "width=400,height=650");

    if (!receipt) {
        alert("Allow pop-ups to print the receipt.");
        return;
    }

    const rows = transaction.items.map(item => `
        <tr>
            <td>${escapeHTML(item.name)}</td>
            <td>${item.quantity}</td>
            <td>${money(item.price * item.quantity)}</td>
        </tr>
    `).join("");

    receipt.document.write(`
        <!DOCTYPE html>
        <html>
        <head>
            <title>Gadget POS Receipt</title>
            <style>
                body {font-family:Arial;padding:20px;color:black;}
                h2,p {text-align:center;}
                table {width:100%;border-collapse:collapse;}
                td,th {padding:8px 3px;border-bottom:1px dashed #aaa;text-align:left;}
                .right {text-align:right;}
                button {padding:10px;width:100%;margin-top:15px;}
            </style>
        </head>
        <body>
            <h2>GADGET POS</h2>
            <p>Zamboanga City</p>
            <hr>
            <p>Transaction: ${escapeHTML(transaction.id)}</p>
            <p>${escapeHTML(transaction.date)}</p>
            <p>Customer: ${escapeHTML(transaction.customer)}</p>
            <hr>
            <table>
                <tr><th>Product</th><th>Qty</th><th>Amount</th></tr>
                ${rows}
            </table>
            <hr>
            <p class="right">Total: ${money(transaction.total)}</p>
            <p class="right">Cash: ${money(transaction.cash)}</p>
            <p class="right">Change: ${money(transaction.change)}</p>
            <hr>
            <p>Thank you for shopping!</p>
            <p>Come Again!</p>
            <button onclick="window.print()">PRINT RECEIPT</button>
        </body>
        </html>
    `);

    receipt.document.close();
}

function reprintReceipt(id) {
    const transaction = sales.find(s => s.id === id);
    if (!transaction) return;

    printReceipt(transaction);
}

// =====================================
// SALES HISTORY
// =====================================

function renderSales() {
    const table = document.getElementById("salesTable");
    if (!table) return;

    table.innerHTML = [...sales].reverse().map(s => `
        <tr>
            <td>${escapeHTML(s.id)}</td>
            <td>${escapeHTML(s.date)}</td>
            <td>${escapeHTML(s.customer || "Walk-in Customer")}</td>
            <td>${escapeHTML(s.cashier || "-")}</td>
            <td>${money(s.total)}</td>
            <td>${money(s.cash)}</td>
            <td>${money(s.change)}</td>
            <td>
                <button onclick="reprintReceipt('${escapeHTML(s.id)}')">
                    Print
                </button>
            </td>
        </tr>
    `).join("");
}


// =====================================
// DATE AND SALES HELPERS
// =====================================

// Local date as YYYY-MM-DD (avoids the UTC shift for Philippine time)
function localDateKey(value) {
    return new Date(value).toLocaleDateString("en-CA");
}

function daysAgoKey(n) {
    const d = new Date();
    d.setDate(d.getDate() - n);
    return localDateKey(d);
}

function monthStartKey() {
    const d = new Date();
    return localDateKey(new Date(d.getFullYear(), d.getMonth(), 1));
}

function prettyDate(key) {
    return new Date(key + "T00:00:00").toLocaleDateString("en-PH", {
        month: "short", day: "numeric", year: "numeric"
    });
}

function salesBetween(start, end) {
    return sales.filter(s => {
        const d = localDateKey(s.timestamp);
        return (!start || d >= start) && (!end || d <= end);
    });
}

function sumIncome(list) {
    return list.reduce((sum, s) => sum + s.total, 0);
}

function countItems(list) {
    return list.reduce((sum, s) =>
        sum + s.items.reduce((n, item) => n + item.quantity, 0), 0);
}

function topProductsOf(list, limit) {
    const map = {};

    list.forEach(s => s.items.forEach(item => {
        if (!map[item.id]) map[item.id] = {name: item.name, qty: 0, income: 0};
        map[item.id].qty += item.quantity;
        map[item.id].income += item.price * item.quantity;
    }));

    return Object.values(map)
        .sort((a, b) => b.income - a.income)
        .slice(0, limit);
}

function shortMoney(n) {
    return n >= 1000 ? "₱" + (n / 1000).toFixed(1) + "k" : "₱" + Math.round(n);
}

function plural(n, word) {
    return n + " " + word + (n === 1 ? "" : "s");
}

function setText(id, value) {
    document.getElementById(id).textContent = value;
}

// =====================================
// SALES REPORTS
// =====================================

function setReportRange(type) {
    const today = localDateKey(new Date());
    let start = today, end = today;

    if (type === "week") start = daysAgoKey(6);
    if (type === "month") start = monthStartKey();
    if (type === "all") { start = ""; end = ""; }

    document.getElementById("reportStart").value = start;
    document.getElementById("reportEnd").value = end;
    generateReport();
}

function generateReport() {
    if (!isAdmin()) return;

    const start = document.getElementById("reportStart").value;
    const end = document.getElementById("reportEnd").value;

    if (start && end && start > end) {
        alert("Start date cannot be later than end date.");
        return;
    }

    const list = salesBetween(start, end);
    const total = sumIncome(list);

    setText("reportTotal", money(total));
    setText("reportTransactions", list.length);
    setText("reportItems", countItems(list));
    setText("reportAverage", money(list.length ? total / list.length : 0));

    setText("reportPeriod", "Period: " + (start || end
        ? (start ? prettyDate(start) : "Beginning") + " to " + (end ? prettyDate(end) : "Today")
        : "All Time"));

    // Daily income summary
    const byDay = {};
    list.forEach(s => {
        const k = localDateKey(s.timestamp);
        if (!byDay[k]) byDay[k] = {count: 0, items: 0, income: 0};
        byDay[k].count++;
        byDay[k].items += countItems([s]);
        byDay[k].income += s.total;
    });

    const days = Object.keys(byDay).sort().reverse();

    document.getElementById("reportDaily").innerHTML = days.length
        ? days.map(k => `
            <tr>
                <td>${prettyDate(k)}</td>
                <td>${byDay[k].count}</td>
                <td>${byDay[k].items}</td>
                <td>${money(byDay[k].income)}</td>
            </tr>`).join("")
        : '<tr><td colspan="4">No sales for this period.</td></tr>';

    // Best-selling products
    const top = topProductsOf(list, 10);

    document.getElementById("reportProducts").innerHTML = top.length
        ? top.map(p => `
            <tr>
                <td>${escapeHTML(p.name)}</td>
                <td>${p.qty}</td>
                <td>${money(p.income)}</td>
            </tr>`).join("")
        : '<tr><td colspan="3">No sales for this period.</td></tr>';

    // Transaction details
    document.getElementById("reportTable").innerHTML = list.length
        ? [...list].reverse().map(s => `
            <tr>
                <td>${escapeHTML(s.date)}</td>
                <td>${escapeHTML(s.id)}</td>
                <td>${escapeHTML(s.customer || "Walk-in Customer")}</td>
                <td>${escapeHTML(s.cashier || "-")}</td>
                <td>${money(s.total)}</td>
            </tr>`).join("")
        : '<tr><td colspan="5">No sales for this period.</td></tr>';
}

function printReport() {
    if (!requireAdmin()) return;

    const content = document.getElementById("reports").innerHTML;
    const reportWindow = window.open("", "_blank", "width=900,height=700");

    if (!reportWindow) {
        alert("Please allow pop-ups to print the report.");
        return;
    }

    reportWindow.document.write(`
        <!DOCTYPE html>
        <html>
        <head>
            <title>Gadget POS Sales Report</title>
            <style>
                body {font-family:Arial;padding:25px;}
                h1,h2,h3 {margin-bottom:12px;}
                .panel {margin-bottom:20px;}
                table {width:100%;border-collapse:collapse;}
                th,td {border:1px solid #ccc;padding:8px;text-align:left;}
                th {background:#eee;}
                button,input,select,.no-print {display:none;}
                .stats {display:flex;gap:15px;flex-wrap:wrap;margin-bottom:15px;}
                .stat-card {padding:10px;border:1px solid #ccc;min-width:150px;}
                .stat-card small {display:none;}
            </style>
        </head>
        <body>
            <h1>GADGET POS - ZAMBOANGA CITY</h1>
            ${content}
            <p>Generated: ${new Date().toLocaleString("en-PH")} by ${escapeHTML(currentUser.name)}</p>
        </body>
        </html>
    `);

    reportWindow.document.close();
    reportWindow.onload = () => reportWindow.print();
}

// =====================================
// DASHBOARD
// =====================================

function updateDashboard() {
    const today = localDateKey(new Date());
    const todaySales = salesBetween(today, today);

    setText("totalProducts", products.length);
    setText("totalTransactions", sales.length);
    setText("totalCustomers", customers.length);
    setText("todayTransactions", todaySales.length);

    const recent = [...sales].reverse().slice(0, 5);

    document.getElementById("recentSales").innerHTML = recent.length
        ? recent.map(s => `
            <tr>
                <td>${escapeHTML(s.date)}</td>
                <td>${escapeHTML(s.customer || "Walk-in Customer")}</td>
                <td>${money(s.total)}</td>
            </tr>`).join("")
        : '<tr><td colspan="3">No transactions yet.</td></tr>';

    // Income overview is for the Admin only
    if (!isAdmin()) return;

    const week = salesBetween(daysAgoKey(6), today);
    const month = salesBetween(monthStartKey(), today);

    setText("incomeToday", money(sumIncome(todaySales)));
    setText("incomeTodayNote", plural(todaySales.length, "transaction"));
    setText("incomeWeek", money(sumIncome(week)));
    setText("incomeWeekNote", plural(week.length, "transaction"));
    setText("incomeMonth", money(sumIncome(month)));
    setText("incomeMonthNote", plural(month.length, "transaction"));
    setText("incomeTotal", money(sumIncome(sales)));
    setText("incomeTotalNote", plural(sales.length, "transaction"));

    renderIncomeChart();
    renderTopProducts();
}

function renderIncomeChart() {
    const days = [];
    for (let i = 6; i >= 0; i--) days.push(daysAgoKey(i));

    const totals = days.map(k => sumIncome(salesBetween(k, k)));
    const max = Math.max(...totals, 1);

    document.getElementById("incomeChart").innerHTML = days.map((k, i) => `
        <div class="bar-col" title="${prettyDate(k)}: ${money(totals[i])}">
            <span class="bar-value">${totals[i] ? shortMoney(totals[i]) : ""}</span>
            <div class="bar-track">
                <div class="bar" style="height:${Math.round(totals[i] / max * 100)}%"></div>
            </div>
            <span class="bar-label">${new Date(k + "T00:00:00").toLocaleDateString("en-PH", {weekday: "short", day: "numeric"})}</span>
        </div>
    `).join("");
}

function renderTopProducts() {
    const top = topProductsOf(sales, 5);
    const max = top.length ? top[0].income : 1;

    document.getElementById("topProducts").innerHTML = top.length
        ? top.map(p => `
            <div class="rank-row">
                <div class="rank-info">
                    <strong>${escapeHTML(p.name)}</strong>
                    <span>${p.qty} sold &middot; ${money(p.income)}</span>
                </div>
                <div class="rank-bar"><div style="width:${Math.round(p.income / max * 100)}%"></div></div>
            </div>`).join("")
        : "<p>No sales yet.</p>";
}

// =====================================
// INITIALIZATION
// =====================================

function renderAll() {
    updateDashboard();
    renderProducts();
    renderPOS();
    renderCart();
    renderCustomers();
    renderInventory();
    renderSales();
}

function initializePOS() {
    renderAll();

    // Default report: current month
    document.getElementById("reportStart").value = monthStartKey();
    document.getElementById("reportEnd").value = localDateKey(new Date());

    generateReport();
}
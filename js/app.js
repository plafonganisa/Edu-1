"use strict";

/*
 * POS Siang Malam - Aplikasi latihan PWA
 * Penyimpanan menggunakan localStorage pada perangkat masing-masing.
 * Data tidak otomatis tersinkronisasi ke perangkat lain.
 */

const MENU = [
  { id: 1, name: "Nasi Rendang", price: 25000 },
  { id: 2, name: "Nasi Ayam Pop", price: 23000 },
  { id: 3, name: "Nasi Ayam Gulai", price: 23000 },
  { id: 4, name: "Nasi Dendeng", price: 27000 },
  { id: 5, name: "Nasi Telur Balado", price: 18000 },
  { id: 6, name: "Es Teh Manis", price: 6000 },
  { id: 7, name: "Es Jeruk", price: 8000 },
  { id: 8, name: "Air Mineral", price: 5000 }
];

const STORAGE_KEY = "pos-siang-malam-orders-v1";

let cart = [];

const rupiah = amount =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0
  }).format(amount);

function getOrders() {
  try {
    const data = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(data) ? data : [];
  } catch (error) {
    console.error("Gagal membaca data pesanan:", error);
    return [];
  }
}

function saveOrders(orders) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(orders));
}

function renderMenu() {
  const menuContainer = document.getElementById("menuList");

  if (!menuContainer) return;

  menuContainer.innerHTML = MENU.map(item => `
    <article class="menu-card">
      <h3>${item.name}</h3>
      <div class="price">${rupiah(item.price)}</div>
      <button
        class="btn btn-primary"
        type="button"
        data-add-menu="${item.id}">
        Tambahkan
      </button>
    </article>
  `).join("");
}

function addToCart(menuId) {
  const menu = MENU.find(item => item.id === menuId);
  if (!menu) return;

  const existing = cart.find(item => item.id === menuId);

  if (existing) {
    existing.qty += 1;
  } else {
    cart.push({
      id: menu.id,
      name: menu.name,
      price: menu.price,
      qty: 1
    });
  }

  renderCart();
}

function changeQuantity(menuId, change) {
  const item = cart.find(row => row.id === menuId);
  if (!item) return;

  item.qty += change;

  if (item.qty <= 0) {
    cart = cart.filter(row => row.id !== menuId);
  }

  renderCart();
}

function calculateTotal() {
  return cart.reduce(
    (total, item) => total + item.price * item.qty,
    0
  );
}

function renderCart() {
  const cartContainer = document.getElementById("cartList");
  const totalElement = document.getElementById("totalPrice");

  if (!cartContainer || !totalElement) return;

  if (cart.length === 0) {
    cartContainer.innerHTML =
      '<li class="empty-state">Belum ada pesanan.</li>';
  } else {
    cartContainer.innerHTML = cart.map(item => `
      <li class="cart-item">
        <div>
          <strong>${item.name}</strong>
          <small>${rupiah(item.price)} × ${item.qty}</small>
        </div>

        <div class="cart-controls">
          <button
            type="button"
            aria-label="Kurangi ${item.name}"
            data-change-id="${item.id}"
            data-change="-1">−</button>

          <span>${item.qty}</span>

          <button
            type="button"
            aria-label="Tambah ${item.name}"
            data-change-id="${item.id}"
            data-change="1">+</button>
        </div>
      </li>
    `).join("");
  }

  totalElement.textContent = rupiah(calculateTotal());
}

function checkout() {
  if (cart.length === 0) {
    alert("Keranjang masih kosong. Silakan pilih menu terlebih dahulu.");
    return;
  }

  const customerInput = document.getElementById("customerName");
  const customer = customerInput
    ? customerInput.value.trim()
    : "";

  const order = {
    id: Date.now(),
    customer: customer || "Pelanggan",
    date: new Date().toISOString(),
    items: cart.map(item => ({ ...item })),
    total: calculateTotal()
  };

  const orders = getOrders();
  orders.unshift(order);

  try {
    saveOrders(orders);
  } catch (error) {
    alert("Pesanan gagal disimpan. Penyimpanan perangkat mungkin penuh.");
    console.error(error);
    return;
  }

  cart = [];

  if (customerInput) {
    customerInput.value = "";
  }

  renderCart();
  renderHistory();

  alert("Pesanan berhasil disimpan pada perangkat ini.");
}

function renderHistory() {
  const historyContainer = document.getElementById("orderHistory");
  if (!historyContainer) return;

  const orders = getOrders();

  if (orders.length === 0) {
    historyContainer.innerHTML =
      '<p class="empty-state">Belum ada riwayat pesanan.</p>';
    return;
  }

  historyContainer.innerHTML = orders.slice(0, 20).map(order => {
    const date = new Date(order.date).toLocaleString("id-ID");

    return `
      <div class="history-item">
        <div>
          <strong>${order.customer}</strong>
          <div><small>${date}</small></div>
          <small>${order.items.length} jenis menu</small>
        </div>
        <strong>${rupiah(order.total)}</strong>
      </div>
    `;
  }).join("");
}

function clearCart() {
  cart = [];
  renderCart();
}

function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) {
    console.warn("Browser ini belum mendukung Service Worker.");
    return;
  }

  window.addEventListener("load", async () => {
    try {
      await navigator.serviceWorker.register("./sw.js");
      console.log("Service Worker berhasil didaftarkan.");
    } catch (error) {
      console.error("Service Worker gagal didaftarkan:", error);
    }
  });
}

function initializeApp() {
  renderMenu();
  renderCart();
  renderHistory();

  document.addEventListener("click", event => {
    const addButton = event.target.closest("[data-add-menu]");

    if (addButton) {
      addToCart(Number(addButton.dataset.addMenu));
      return;
    }

    const changeButton = event.target.closest("[data-change-id]");

    if (changeButton) {
      changeQuantity(
        Number(changeButton.dataset.changeId),
        Number(changeButton.dataset.change)
      );
    }
  });

  const checkoutButton = document.getElementById("checkoutButton");
  if (checkoutButton) {
    checkoutButton.addEventListener("click", checkout);
  }

  const clearButton = document.getElementById("clearCartButton");
  if (clearButton) {
    clearButton.addEventListener("click", clearCart);
  }

  registerServiceWorker();
}

document.addEventListener("DOMContentLoaded", initializeApp);

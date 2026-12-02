import { addToBag, bag, bagItemCount, clearBag, removeFromBag, updateQuantity } from "./cart.js";
import { formatPrice, formatRateNote, getRateState, loadExchangeRate } from "./currency.js";
import { copyText, createBagOrder, INSTAGRAM_PROFILE, openWhatsApp, productInquiry } from "./orders.js";
import { initAnimations } from "./animations.js";

const grid = document.querySelector("#product-grid");
const searchInput = document.querySelector("#product-search");
const categoryFilter = document.querySelector("#category-filter");
const sortSelect = document.querySelector("#product-sort");
const currencySelect = document.querySelector("#currency-select");
const currencyNote = document.querySelector("#currency-note");
const bagDrawer = document.querySelector("#bag-drawer");
const drawerBackdrop = document.querySelector("#drawer-backdrop");
const productDialog = document.querySelector("#product-dialog");
const toast = document.querySelector("#toast");
let products = [];
let currentCurrency = "NGN";
let selectedProduct = null;
let toastTimer;

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[character]);
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("is-visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("is-visible"), 2800);
}

function productPrice(product) {
  return formatPrice(product.priceNGN, currentCurrency);
}

function buildCategories() {
  const categories = [...new Set(products.map((product) => product.category))].sort((a, b) => a.localeCompare(b));
  for (const category of categories) {
    const option = document.createElement("option");
    option.value = category;
    option.textContent = category;
    categoryFilter.append(option);
  }
}

function productCard(product) {
  const safeName = escapeHTML(product.name);
  const safeCategory = escapeHTML(product.category);
  const availabilityLabel = product.available === false
    ? "Unavailable"
    : product.available === true
      ? Number.isFinite(product.priceNGN) ? "Available to order" : "Price to confirm"
      : "Availability to confirm";
  return `<article class="product-card">
    <div class="product-photo">
      <img src="${escapeHTML(product.image)}" alt="${safeName}" loading="lazy">
      <span class="product-status">${availabilityLabel}</span>
      <button class="quick-view" type="button" data-open-product="${escapeHTML(product.id)}" aria-label="View details for ${safeName}">View details</button>
    </div>
    <div class="product-copy">
      <div class="product-meta"><h3 class="product-name">${safeName}</h3></div>
      <p class="product-category">${safeCategory}</p>
      <p class="product-price">${escapeHTML(productPrice(product))}</p>
      <button class="text-link product-inquire" type="button" data-inquire-product="${escapeHTML(product.id)}">Ask about this piece <span aria-hidden="true">↗</span></button>
    </div>
  </article>`;
}

function renderProducts() {
  const query = searchInput.value.trim().toLowerCase();
  const category = categoryFilter.value;
  let result = products.filter((product) => {
    const matchesCategory = category === "all" || product.category === category;
    const searchable = `${product.name} ${product.category} ${product.description} ${product.colors.join(" ")}`.toLowerCase();
    return matchesCategory && searchable.includes(query);
  });
  if (sortSelect.value === "name") result = [...result].sort((a, b) => a.name.localeCompare(b.name));
  else result = [...result].sort((a, b) => Number(b.featured) - Number(a.featured));
  grid.innerHTML = result.length ? result.map(productCard).join("") : '<p class="catalogue-state">No pieces match that search. Try another word or category.</p>';
  grid.setAttribute("aria-busy", "false");
  updateCurrencyNote();
}

function updateCurrencyNote() {
  const pricesApproved = products.some((product) => Number.isFinite(product.priceNGN));
  currencyNote.textContent = formatRateNote(currentCurrency, pricesApproved);
}

function updateBagView() {
  const count = bagItemCount();
  document.querySelector(".bag-count").textContent = String(count);
  document.querySelector(".drawer-count").textContent = `(${count})`;
  const bagItems = document.querySelector("#bag-items");
  const empty = document.querySelector("#bag-empty");
  const validItems = bag.map((item) => ({ item, product: products.find((product) => product.id === item.id) }))
    .filter(({ product }) => product);
  const hasItems = validItems.length > 0;
  empty.hidden = hasItems;
  bagItems.innerHTML = validItems.map(({ item, product }) => `<article class="bag-item">
    <img src="${escapeHTML(product.image)}" alt="">
    <div>
      <h3>${escapeHTML(product.name)}</h3>
      <p>${escapeHTML(productPrice(product))}</p>
      <div class="quantity-control" aria-label="Quantity for ${escapeHTML(product.name)}">
        <button type="button" data-quantity="${escapeHTML(product.id)}" data-delta="-1" aria-label="Decrease quantity">−</button>
        <span>${item.quantity}</span>
        <button type="button" data-quantity="${escapeHTML(product.id)}" data-delta="1" aria-label="Increase quantity">+</button>
      </div>
    </div>
    <button class="remove-item" type="button" data-remove="${escapeHTML(product.id)}">Remove</button>
  </article>`).join("");
  const subtotal = validItems.reduce((total, { item, product }) => total + (Number.isFinite(product.priceNGN) ? product.priceNGN * item.quantity : 0), 0);
  document.querySelector("#bag-subtotal").textContent = hasItems && validItems.every(({ product }) => Number.isFinite(product.priceNGN))
    ? formatPrice(subtotal, currentCurrency)
    : currentCurrency === "USD" && !getRateState().rate ? "USD estimate unavailable" : "To be confirmed";
  document.querySelector("#bag-price-note").textContent = hasItems
    ? "Orders are confirmed with Risa's Kiddies. No payment is taken on this website."
    : "The bag is ready when product prices are confirmed.";
  const orderButton = document.querySelector("#bag-order");
  orderButton.disabled = !hasItems || validItems.length !== bag.length
    || validItems.some(({ product }) => product.available !== true || !Number.isFinite(product.priceNGN));
  orderButton.textContent = orderButton.disabled ? "Prices and availability to confirm" : "Order on WhatsApp";
}

function openBag() {
  drawerBackdrop.hidden = false;
  requestAnimationFrame(() => drawerBackdrop.classList.add("is-visible"));
  bagDrawer.classList.add("is-open");
  bagDrawer.setAttribute("aria-hidden", "false");
  bagDrawer.removeAttribute("inert");
  document.querySelector(".bag-trigger").setAttribute("aria-expanded", "true");
  document.body.classList.add("drawer-open");
  document.querySelector(".bag-close").focus();
}

function closeBag() {
  drawerBackdrop.classList.remove("is-visible");
  bagDrawer.classList.remove("is-open");
  bagDrawer.setAttribute("aria-hidden", "true");
  bagDrawer.setAttribute("inert", "");
  document.querySelector(".bag-trigger").setAttribute("aria-expanded", "false");
  document.body.classList.remove("drawer-open");
  setTimeout(() => { drawerBackdrop.hidden = true; }, 300);
  document.querySelector(".bag-trigger").focus();
}

function openProduct(productId) {
  const product = products.find((entry) => entry.id === productId);
  if (!product) return;
  selectedProduct = product;
  const colors = product.colors.length ? `<p class="dialog-description">Colour: ${escapeHTML(product.colors.join(", "))}</p>` : "";
  const canAdd = product.available === true && Number.isFinite(product.priceNGN) && product.priceNGN >= 0;
  document.querySelector("#dialog-content").innerHTML = `<img class="dialog-image" src="${escapeHTML(product.image)}" alt="${escapeHTML(product.name)}">
    <div class="dialog-details">
      <p class="eyebrow">A Risa's Kiddies find</p>
      <h2 id="dialog-product-name">${escapeHTML(product.name)}</h2>
      <p class="dialog-category">${escapeHTML(product.category)}</p>
      <p class="dialog-price">${escapeHTML(productPrice(product))}</p>
      <p class="dialog-description">${escapeHTML(product.description)}</p>
      ${colors}
      <p class="detail-note">Please ask us to confirm the price, size options and current availability before ordering.</p>
      <div class="dialog-actions">
        <button class="button button-dark" type="button" data-dialog-whatsapp>Ask on WhatsApp</button>
        <button class="button button-light" type="button" data-dialog-instagram>Copy details &amp; open Instagram</button>
        <button class="button button-light" type="button" data-dialog-add ${canAdd ? "" : "disabled"}>${canAdd ? "Add to bag" : "Add to bag after price and stock approval"}</button>
      </div>
    </div>`;
  productDialog.showModal();
  document.body.classList.add("dialog-open");
}

function closeProduct() {
  if (productDialog.open) productDialog.close();
  document.body.classList.remove("dialog-open");
  selectedProduct = null;
}

function handleInstagramInquiry(product) {
  const message = productInquiry(product);
  window.open(INSTAGRAM_PROFILE, "_blank", "noopener,noreferrer");
  copyText(message).then(() => {
    showToast("Details copied. Paste them into a message on Instagram.");
  }).catch((error) => {
    console.error("Could not copy Instagram inquiry.", error);
    showToast("Could not copy details. Please try WhatsApp instead.");
  });
}

grid.addEventListener("click", (event) => {
  const inquire = event.target.closest("[data-inquire-product]");
  if (inquire) {
    const product = products.find((entry) => entry.id === inquire.dataset.inquireProduct);
    if (product) openWhatsApp(productInquiry(product));
    return;
  }
  const target = event.target.closest("[data-open-product]");
  if (target) openProduct(target.dataset.openProduct);
});
searchInput.addEventListener("input", renderProducts);
categoryFilter.addEventListener("change", renderProducts);
sortSelect.addEventListener("change", renderProducts);
currencySelect.addEventListener("change", () => {
  currentCurrency = currencySelect.value;
  renderProducts();
  updateBagView();
});

document.querySelectorAll(".category-tile").forEach((tile) => tile.addEventListener("click", () => {
  const category = tile.dataset.category;
  categoryFilter.value = [...categoryFilter.options].some((option) => option.value === category) ? category : "all";
  searchInput.value = "";
  renderProducts();
  document.querySelector("#shop").scrollIntoView({ behavior: "smooth" });
}));

document.querySelector(".bag-trigger").addEventListener("click", openBag);
document.querySelector(".bag-close").addEventListener("click", closeBag);
document.querySelector(".continue-shopping").addEventListener("click", closeBag);
drawerBackdrop.addEventListener("click", closeBag);
document.querySelector("#clear-bag").addEventListener("click", () => {
  const cleared = clearBag();
  updateBagView();
  showToast(cleared ? "Your bag has been cleared." : "Could not save your bag changes. Check this browser's storage settings.");
});
document.querySelector("#bag-items").addEventListener("click", (event) => {
  const quantityButton = event.target.closest("[data-quantity]");
  const removeButton = event.target.closest("[data-remove]");
  let saved = true;
  if (quantityButton) saved = updateQuantity(quantityButton.dataset.quantity, Number(quantityButton.dataset.delta));
  if (removeButton) saved = removeFromBag(removeButton.dataset.remove);
  updateBagView();
  if (!saved) showToast("Could not save your bag changes. Check this browser's storage settings.");
});
document.querySelector("#bag-order").addEventListener("click", () => {
  const order = createBagOrder(bag, products, currentCurrency, getRateState().rate);
  if (!order) {
    showToast("Order details are unavailable until prices and stock are confirmed.");
    return;
  }
  openWhatsApp(order.message);
});

productDialog.addEventListener("click", (event) => {
  if (event.target === productDialog) closeProduct();
});
productDialog.addEventListener("close", () => document.body.classList.remove("dialog-open"));
document.querySelector(".dialog-close").addEventListener("click", closeProduct);
document.querySelector("#dialog-content").addEventListener("click", (event) => {
  if (!selectedProduct) return;
  if (event.target.closest("[data-dialog-whatsapp]")) openWhatsApp(productInquiry(selectedProduct));
  if (event.target.closest("[data-dialog-instagram]")) handleInstagramInquiry(selectedProduct);
  if (event.target.closest("[data-dialog-add]")) {
    const result = addToBag(selectedProduct);
    if (result === "added") {
      document.querySelector(".bag-count").classList.remove("bump");
      void document.querySelector(".bag-count").offsetWidth;
      document.querySelector(".bag-count").classList.add("bump");
      updateBagView();
      showToast("Added to your bag.");
    } else if (result === "storage-error") {
      showToast("Could not save your bag. Check this browser's storage settings.");
    } else {
      showToast("This piece cannot be added until its price and availability are confirmed.");
    }
  }
});

const menuToggle = document.querySelector(".menu-toggle");
const primaryNav = document.querySelector("#primary-nav");
const mobileMenuMedia = window.matchMedia("(max-width: 680px)");
function updateMenuInert() {
  primaryNav.toggleAttribute("inert", mobileMenuMedia.matches && menuToggle.getAttribute("aria-expanded") !== "true");
}
updateMenuInert();
mobileMenuMedia.addEventListener("change", updateMenuInert);
menuToggle.addEventListener("click", () => {
  const isOpen = menuToggle.getAttribute("aria-expanded") === "true";
  menuToggle.setAttribute("aria-expanded", String(!isOpen));
  menuToggle.querySelector(".menu-toggle-text").textContent = isOpen ? "Menu" : "Close";
  primaryNav.classList.toggle("is-open", !isOpen);
  updateMenuInert();
});
primaryNav.addEventListener("click", (event) => {
  if (!event.target.closest("a")) return;
  menuToggle.setAttribute("aria-expanded", "false");
  menuToggle.querySelector(".menu-toggle-text").textContent = "Menu";
  primaryNav.classList.remove("is-open");
  updateMenuInert();
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && bagDrawer.classList.contains("is-open")) closeBag();
});

document.querySelector("#copyright-year").textContent = String(new Date().getFullYear());
updateBagView();
loadExchangeRate().then(() => {
  updateCurrencyNote();
  updateBagView();
});
fetch("data/products.json")
  .then((response) => {
    if (!response.ok) throw new Error(`Catalogue request returned ${response.status}`);
    return response.json();
  })
  .then((data) => {
    if (!Array.isArray(data)) throw new Error("Product catalogue must be a JSON array.");
    products = data;
    buildCategories();
    renderProducts();
    updateBagView();
  })
  .catch((error) => {
    console.error("Could not load the product catalogue.", error);
    grid.innerHTML = '<p class="catalogue-state">The collection could not be loaded. Please refresh the page or contact Risa’s Kiddies.</p>';
    grid.setAttribute("aria-busy", "false");
  });

initAnimations();

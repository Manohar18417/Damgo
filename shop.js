const SHOP_CART_KEY = 'damgoShopCartV1';
const SHOP_FREE_DELIVERY = 1000;
const SHOP_DELIVERY_FEE = 49;
const SHOP_MAX_QTY = 10;
const SHOP_WHATSAPP = '918500097080';

const SHOP_PRODUCTS = [
 {
  id: 'organic-bio-pesticide',
  name: 'Organic Bio-Pesticide',
  category: 'Crop Care',
  price: 450,
  unit: 'bottle',
  image: '/products/bio-pesticide.jpg',
  badge: 'Eco-friendly',
  short: 'Eco-friendly pest control solution',
  description: 'Eco-friendly pest control for common sucking pests and caterpillars. Use it as part of a regular scouting and spraying plan, following the label dose for your crop.',
  benefits: ['Eco-friendly formulation', 'For vegetables, fruits and field crops', 'Follow the label dose for your crop']
 },
 {
  id: 'premium-hybrid-seeds',
  name: 'Premium Hybrid Seeds',
  category: 'Seeds',
  price: 200,
  unit: 'kg',
  image: '/products/hybrid-seeds.jpg',
  badge: 'High-yield',
  short: 'High-yield certified seeds',
  description: 'Certified hybrid seed selected for strong germination and a healthy crop stand. Suitable for the current season; follow the recommended sowing rate for your field.',
  benefits: ['Certified seed lot', 'Selected for strong germination', 'Follow the recommended sowing rate']
 },
 {
  id: 'smart-farming-tools',
  name: 'Smart Farming Tools',
  category: 'Tools',
  price: 1500,
  unit: 'set',
  image: '/products/tool-kit.jpg',
  badge: 'Professional kit',
  short: 'Professional tool kit',
  description: 'A practical set of farming tools for everyday field and garden work. The kit is packed as one set so you have the common tools ready when you need them.',
  benefits: ['Useful everyday field tools', 'Supplied as one complete set', 'Sturdy working construction']
 },
 {
  id: 'vermicompost-booster',
  name: 'Vermicompost Booster',
  category: 'Soil Health',
  price: 350,
  unit: '25 kg',
  image: '/products/vermicompost.jpg',
  badge: 'Organic',
  short: 'Nutrient-rich organic compost',
  description: 'Vermicompost made from fully decomposed organic matter that improves soil structure and adds slow-release nutrients. Mix it into the soil or top-dress around the root zone.',
  benefits: ['25 kg bag of organic compost', 'Improves soil structure and water holding', 'Suitable for vegetables, fruits and field crops']
 },
 {
  id: 'drip-irrigation-kit',
  name: 'Drip Irrigation Starter Set',
  category: 'Irrigation',
  price: 2400,
  unit: 'kit',
  image: '/products/drip-kit.jpg',
  badge: 'Water saving',
  short: 'Drippers and connectors for about a quarter acre',
  description: 'A starter set for laying a drip line on roughly a quarter acre. Includes the basic drippers and connectors; the layout is planned the same way as the drip guide in the Academy.',
  benefits: ['Covers about a quarter acre', 'Includes drippers and connectors', 'Cuts evaporation losses compared with flood irrigation']
 },
 {
  id: 'seedling-nursery-trays',
  name: 'Seedling Nursery Trays',
  category: 'Seeds',
  price: 180,
  unit: 'pack of 5',
  image: '/products/nursery-trays.jpg',
  badge: 'Nursery',
  short: 'Sturdy trays for healthy transplants',
  description: 'Reusable cell trays for raising healthy vegetable and flower transplants before moving them to the field. Clean them between batches to reduce damping-off.',
  benefits: ['Pack of 5 reusable trays', 'Even germination in every cell', 'Easy to transplant without root damage']
 }
];

// Catalog category filter chips; keep this list beside the products so both stay in step.
const SHOP_CATEGORIES = ['All', 'Seeds', 'Crop Care', 'Soil Health', 'Irrigation', 'Tools'];

// Products opened on their own get a short, later-aligned line like the store listings.
const SHOP_MINOR_NOTES = {
 'organic-bio-pesticide': 'Safe for beneficial insects',
 'premium-hybrid-seeds': 'Strong germination rates',
 'smart-farming-tools': 'For daily field and orchard work',
 'vermicompost-booster': 'Rebuilds soil health',
 'drip-irrigation-kit': 'Covers about a quarter acre',
 'seedling-nursery-trays': 'For healthy transplants at home'
};

let shopInitialized = false;
let shopNotify = null;
let shopCart = [];
let shopCategory = 'All';
let shopQuery = '';
let activeProductId = null;
let activeProductQty = 1;
let pendingOrder = null;
let shopToolbarVisible = false;

export function syncShopVisibility() {
 updateCartBadges();
}

export function initializeShop(showNotification) {
 if (shopInitialized) return;
 const section = document.getElementById('buy-products-section');
 if (!section) return;

 shopInitialized = true;
 shopNotify = typeof showNotification === 'function' ? showNotification : function (message) {
  if (window.console) window.console.log('[shop] ' + message);
 };
 shopCart = readCart();
 updateCartBadges();
 bindShopEvents();
 renderShopFilters();
 renderProductGrid();
}

function bindShopEvents() {
 document.addEventListener('click', handleShopClick);

 const search = document.getElementById('shopSearch');
 if (search) {
  search.addEventListener('input', function () {
   renderProductGrid();
  });
 }

 const filters = document.getElementById('shopFilters');
 if (filters) {
  filters.addEventListener('click', function (event) {
   const button = event.target.closest('[data-category]');
   if (!button) return;
   shopCategory = button.getAttribute('data-category');
   updateFilterButtons();
   renderProductGrid();
  });
 }

 const productDialog = document.getElementById('productDialog');
 if (productDialog) {
  productDialog.addEventListener('click', handleProductDialogClick);
  productDialog.addEventListener('close', syncShopBodyLock);
 }

 const cartDialog = document.getElementById('cartDialog');
 if (cartDialog) {
  cartDialog.addEventListener('click', handleCartDialogClick);
  cartDialog.addEventListener('submit', handleCheckoutSubmit);
  cartDialog.addEventListener('close', syncShopBodyLock);
 }

 const toolbar = document.querySelector('.shop-toolbar');
 if (toolbar && 'IntersectionObserver' in window) {
  const toolbarObserver = new IntersectionObserver(function (entries) {
   shopToolbarVisible = Boolean(entries[0] && entries[0].isIntersecting);
   updateCartBadges();
  }, { threshold: 0 });
  toolbarObserver.observe(toolbar);
 }
}

function handleShopClick(event) {
 if (!(event.target instanceof Element)) return;

 const cartButton = event.target.closest('[data-cart-open]');
 if (cartButton) {
  event.preventDefault();
  openCartDialog();
  return;
 }

 const addButton = event.target.closest('[data-shop-add]');
 if (addButton) {
  event.preventDefault();
  if (addToCart(addButton.getAttribute('data-shop-add'), 1)) showAddFeedback(addButton);
  return;
 }

 const viewButton = event.target.closest('[data-shop-view]');
 if (viewButton) {
  event.preventDefault();
  openProductDialog(viewButton.getAttribute('data-shop-view'));
  return;
 }

 const resetButton = event.target.closest('[data-shop-reset]');
 if (resetButton) {
  event.preventDefault();
  resetShopFilters();
 }
}

function renderShopFilters() {
 const filters = document.getElementById('shopFilters');
 if (!filters) return;
 filters.textContent = '';
 SHOP_CATEGORIES.forEach(function (category) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'shop-filter';
  button.setAttribute('data-category', category);
  button.textContent = category;
  if (category === shopCategory) button.classList.add('active');
  filters.appendChild(button);
 });
}

function renderProductGrid() {
 const grid = document.getElementById('shopProductGrid');
 if (!grid) return;

 // The search box and filter chips are static markup, so read their live state first.
 const searchBox = document.getElementById('shopSearch');
 if (searchBox) shopQuery = searchBox.value || '';

 const query = shopQuery.trim().toLowerCase();
 const filtered = SHOP_PRODUCTS.filter(function (product) {
  const categoryMatch = shopCategory === 'All' || product.category === shopCategory;
  if (!categoryMatch) return false;
  if (!query) return true;
  const haystack = [product.name, product.category, product.short, product.description, product.badge].join(' ').toLowerCase();
  return haystack.indexOf(query) !== -1;
 });

 grid.innerHTML = filtered.map(productCardHtml).join('');

 const count = document.getElementById('shopResultCount');
 if (count) count.textContent = filtered.length + (filtered.length === 1 ? ' product' : ' products');

 const empty = document.getElementById('shopEmpty');
 if (empty) empty.hidden = filtered.length !== 0;

 updateFilterButtons();
}

function productCardHtml(product) {
 const inCart = cartQuantity(product.id);
 return '<article class="product-card shop-product-card">' +
  '<div class="product-image shop-product-image">' +
   '<img src="' + product.image + '" alt="' + escapeHtml(product.name) + '" loading="lazy">' +
   '<span class="shop-badge">' + escapeHtml(product.badge) + '</span>' +
  '</div>' +
  '<div class="shop-card-body">' +
   '<span class="shop-category">' + escapeHtml(product.category) + '</span>' +
   '<div class="shop-price-row">' +
    '<p class="price">' + money(product.price) + ' <span>/ ' + escapeHtml(product.unit) + '</span></p>' +
    (inCart ? '<span class="shop-in-cart">' + inCart + ' in cart</span>' : '') +
   '</div>' +
   '<h3>' + escapeHtml(product.name) + '</h3>' +
   '<p class="shop-product-summary">' + escapeHtml(product.short) + '</p>' +
   '<div class="shop-card-actions">' +
    '<button type="button" class="shop-add-btn shop-card-add" data-shop-view="' + product.id + '">' +
     '<i class="fas fa-cart-plus" aria-hidden="true"></i> Add to order' +
    '</button>' +
   '</div>' +
  '</div>' +
 '</article>';
}

function updateFilterButtons() {
 const filters = document.querySelectorAll('.shop-filter');
 filters.forEach(function (button) {
  button.classList.toggle('active', button.getAttribute('data-category') === shopCategory);
 });
}

function resetShopFilters() {
 shopCategory = 'All';
 shopQuery = '';
 const search = document.getElementById('shopSearch');
 if (search) search.value = '';
 renderProductGrid();
}

function openProductDialog(productId) {
 const product = findProduct(productId);
 const dialog = document.getElementById('productDialog');
 if (!product || !dialog) return;

 activeProductId = productId;
 activeProductQty = 1;

 const image = document.getElementById('productDialogImage');
 const badge = document.getElementById('productDialogBadge');
 const category = document.getElementById('productDialogCategory');
 const title = document.getElementById('productDialogTitle');
 const price = document.getElementById('productDialogPrice');
 const description = document.getElementById('productDialogDescription');
 const benefits = document.getElementById('productDialogBenefits');

 if (image) {
  image.src = product.image;
  image.alt = product.name;
 }
 if (badge) badge.textContent = product.badge;
 if (category) category.textContent = product.category;
 if (title) title.textContent = product.name;
 if (price) price.innerHTML = money(product.price) + ' <span>/ ' + escapeHtml(product.unit) + '</span>';
 if (description) description.textContent = product.description;
 if (benefits) {
  benefits.innerHTML = product.benefits.map(function (benefit) {
   return '<li><i class="fas fa-check" aria-hidden="true"></i><span>' + escapeHtml(benefit) + '</span></li>';
  }).join('');
 }

 updateProductQuantityUi();

 if (!dialog.open) dialog.showModal();
 document.body.classList.add('shop-dialog-open');
 const closeButton = dialog.querySelector('[data-product-close]');
 if (closeButton) closeButton.focus({ preventScroll: true });
}

function handleProductDialogClick(event) {
 const dialog = document.getElementById('productDialog');
 if (!dialog) return;
 if (!(event.target instanceof Element)) return;

 if (event.target.closest('[data-product-close]')) {
  dialog.close();
  syncShopBodyLock();
  return;
 }

 const qtyButton = event.target.closest('[data-product-qty]');
 if (qtyButton) {
  const delta = Number(qtyButton.getAttribute('data-product-qty'));
  activeProductQty = Math.max(1, Math.min(SHOP_MAX_QTY, activeProductQty + delta));
  updateProductQuantityUi();
  return;
 }

 if (event.target.closest('[data-product-add]')) {
  if (activeProductId && addToCart(activeProductId, activeProductQty)) {
   dialog.close();
   syncShopBodyLock();
  }
  return;
 }

 if (event.target.closest('[data-product-buy-now]')) {
  if (activeProductId && addToCart(activeProductId, activeProductQty)) {
   dialog.close();
   openCartDialog();
  }
  return;
 }

 if (event.target === dialog) {
  dialog.close();
  syncShopBodyLock();
 }
}

function updateProductQuantityUi() {
 const value = document.getElementById('productQtyValue');
 if (value) value.textContent = String(activeProductQty);

 const dialog = document.getElementById('productDialog');
 if (!dialog) return;
 const buttons = dialog.querySelectorAll('[data-product-qty]');
 buttons.forEach(function (button) {
  const delta = Number(button.getAttribute('data-product-qty'));
  button.disabled = (delta < 0 && activeProductQty <= 1) || (delta > 0 && activeProductQty >= SHOP_MAX_QTY);
 });
}

const addFeedbackTimers = new WeakMap();

function showAddFeedback(button) {
 const label = button.querySelector('[data-add-label]') || button;
 const icon = button.querySelector('i');
 let original = button.getAttribute('data-add-label-original');
 if (original === null) {
  original = label.textContent;
  button.setAttribute('data-add-label-original', original);
 }

 if (addFeedbackTimers.has(button)) window.clearTimeout(addFeedbackTimers.get(button));
 button.classList.add('is-added');
 label.textContent = 'Added to Cart';
 if (icon) icon.className = 'fas fa-check';

 const timer = window.setTimeout(function () {
  button.classList.remove('is-added');
  label.textContent = original;
  if (icon) icon.className = 'fas fa-cart-plus';
  addFeedbackTimers.delete(button);
 }, 1600);
 addFeedbackTimers.set(button, timer);
}

function addToCart(productId, quantity) {
 const product = findProduct(productId);
 if (!product) return false;

 const amount = Math.max(1, Math.min(SHOP_MAX_QTY, Math.floor(quantity) || 1));
 const existing = shopCart.find(function (item) { return item.id === productId; });
 if (existing) {
  if (existing.qty >= SHOP_MAX_QTY) {
   shopNotify('Maximum ' + SHOP_MAX_QTY + ' units allowed for ' + product.name + '.', 'warning');
   return false;
  }
  existing.qty = Math.min(SHOP_MAX_QTY, existing.qty + amount);
 } else {
  shopCart.push({ id: productId, qty: amount });
 }

 saveCart();
 updateCartBadges();
 renderProductGrid();
 shopNotify(product.name + ' added to your cart.', 'success');
 return true;
}

function cartQuantity(productId) {
 const item = shopCart.find(function (entry) { return entry.id === productId; });
 return item ? item.qty : 0;
}

function cartCount() {
 return shopCart.reduce(function (total, item) { return total + item.qty; }, 0);
}

function cartSubtotal() {
 return shopCart.reduce(function (total, item) {
  const product = findProduct(item.id);
  return total + (product ? product.price * item.qty : 0);
 }, 0);
}

function openCartDialog() {
 const dialog = document.getElementById('cartDialog');
 if (!dialog) return;

 const productDialog = document.getElementById('productDialog');
 if (productDialog && productDialog.open) productDialog.close();

 pendingOrder = null;
 renderCart();
 if (!dialog.open) dialog.showModal();
 document.body.classList.add('shop-dialog-open');

 const closeButton = dialog.querySelector('[data-cart-close]');
 if (closeButton) closeButton.focus({ preventScroll: true });
}

function renderCart() {
 const content = document.getElementById('cartDialogContent');
 if (!content) return;

 const count = cartCount();
 const subtotal = cartSubtotal();
 const delivery = count ? (subtotal >= SHOP_FREE_DELIVERY ? 0 : SHOP_DELIVERY_FEE) : 0;
 const total = subtotal + delivery;

 let html = cartHeaderHtml('Your cart', count);
 html += '<div class="cart-body">';
 if (shopCart.length) {
  html += '<div class="cart-items">' + shopCart.map(cartItemHtml).join('') + '</div>';
 } else {
  html += emptyCartHtml();
 }
 html += '</div>';

 if (shopCart.length) {
  html += cartTotalsFooterHtml(subtotal, delivery, total);
 }
 content.innerHTML = html;
}

function cartHeaderHtml(title, count) {
 return '<div class="cart-header">' +
  '<div class="cart-heading">' +
   '<span class="cart-eyebrow">DAMGO Agri Store</span>' +
   '<h2 id="cartDialogTitle">' + title + (count ? ' <span class="cart-heading-count">' + count + (count === 1 ? ' item' : ' items') + '</span>' : '') + '</h2>' +
  '</div>' +
  '<button type="button" class="cart-close" data-cart-close aria-label="Close cart"><i class="fas fa-times" aria-hidden="true"></i></button>' +
 '</div>';
}

function emptyCartHtml() {
 return '<div class="cart-empty">' +
  '<span class="cart-empty-icon"><i class="fas fa-shopping-bag" aria-hidden="true"></i></span>' +
  '<h3>Your cart is empty</h3>' +
  '<p>Add seeds, crop care or tools to get started.</p>' +
  '<button type="button" class="cart-shop-btn" data-cart-close>Browse products</button>' +
 '</div>';
}

function cartItemHtml(item) {
 const product = findProduct(item.id);
 if (!product) return '';
 const lineTotal = product.price * item.qty;

 return '<div class="cart-item">' +
  '<img src="' + product.image + '" alt="' + escapeHtml(product.name) + '" loading="lazy">' +
  '<div class="cart-item-info">' +
   '<h3>' + escapeHtml(product.name) + '</h3>' +
   '<p>Per ' + escapeHtml(product.unit) + '</p>' +
   '<div class="cart-item-actions">' +
    '<div class="cart-qty">' +
     '<button type="button" data-cart-qty="' + product.id + '" data-cart-delta="-1" aria-label="Decrease quantity for ' + escapeHtml(product.name) + '"' + (item.qty <= 1 ? ' disabled' : '') + '>−</button>' +
     '<span>' + item.qty + '</span>' +
     '<button type="button" data-cart-qty="' + product.id + '" data-cart-delta="1" aria-label="Increase quantity for ' + escapeHtml(product.name) + '"' + (item.qty >= SHOP_MAX_QTY ? ' disabled' : '') + '>+</button>' +
    '</div>' +
    '<button type="button" class="cart-remove" data-cart-remove="' + product.id + '">Remove</button>' +
   '</div>' +
  '</div>' +
  '<strong class="cart-line-total">' + money(lineTotal) + '</strong>' +
 '</div>';
}

function cartTotalsFooterHtml(subtotal, delivery, total) {
 return '<div class="cart-footer">' +
  '<div class="cart-totals">' +
   '<div class="cart-total-line"><span>Subtotal</span><strong>' + money(subtotal) + '</strong></div>' +
   '<div class="cart-total-line"><span>Delivery</span><strong>' + (delivery === 0 ? 'Free' : money(delivery)) + '</strong></div>' +
   '<div class="cart-total-line cart-grand-total"><span>Total</span><strong>' + money(total) + '</strong></div>' +
  '</div>' +
  '<p class="cart-delivery-note">' + (subtotal >= SHOP_FREE_DELIVERY ? '<i class="fas fa-check" aria-hidden="true"></i> Free delivery applied.' : 'Add ' + money(SHOP_FREE_DELIVERY - subtotal) + ' more for free delivery.') + '</p>' +
  '<button type="button" class="cart-checkout-btn" data-shop-checkout>Checkout <i class="fas fa-arrow-right" aria-hidden="true"></i></button>' +
  '<p class="cart-payment-note"><i class="fas fa-lock" aria-hidden="true"></i> No online payment. Pay on delivery.</p>' +
 '</div>';
}

function handleCartDialogClick(event) {
 const dialog = document.getElementById('cartDialog');
 if (!dialog) return;
 if (!(event.target instanceof Element)) return;

 if (event.target.closest('[data-cart-close]')) {
  dialog.close();
  syncShopBodyLock();
  return;
 }

 if (event.target.closest('[data-checkout-back]')) {
  renderCart();
  return;
 }

 const qtyButton = event.target.closest('[data-cart-qty]');
 if (qtyButton) {
  changeCartQuantity(qtyButton.getAttribute('data-cart-qty'), Number(qtyButton.getAttribute('data-cart-delta')));
  return;
 }

 const removeButton = event.target.closest('[data-cart-remove]');
 if (removeButton) {
  removeCartItem(removeButton.getAttribute('data-cart-remove'));
  return;
 }

 if (event.target.closest('[data-shop-checkout]')) {
  renderCheckout();
  return;
 }

 if (event.target.closest('[data-order-send]')) {
  shopCart = [];
  saveCart();
  updateCartBadges();
  shopNotify('WhatsApp opened. Send the message to confirm your order.', 'success');
  return;
 }

 if (event.target.closest('[data-order-done]')) {
  shopCart = [];
  pendingOrder = null;
  saveCart();
  updateCartBadges();
  dialog.close();
  syncShopBodyLock();
  return;
 }

 if (event.target === dialog) {
  dialog.close();
  syncShopBodyLock();
 }
}

function changeCartQuantity(productId, delta) {
 const item = shopCart.find(function (entry) { return entry.id === productId; });
 if (!item) return;
 const next = Math.max(1, Math.min(SHOP_MAX_QTY, item.qty + delta));
 if (next === item.qty) return;
 item.qty = next;
 saveCart();
 updateCartBadges();
 renderCart();
}

function removeCartItem(productId) {
 const product = findProduct(productId);
 shopCart = shopCart.filter(function (item) { return item.id !== productId; });
 saveCart();
 updateCartBadges();
 renderCart();
 renderProductGrid();
 if (product) shopNotify(product.name + ' removed from your cart.', 'info');
}

function renderCheckout() {
 const content = document.getElementById('cartDialogContent');
 if (!content || !shopCart.length) {
  renderCart();
  return;
 }

 const subtotal = cartSubtotal();
 const delivery = subtotal >= SHOP_FREE_DELIVERY ? 0 : SHOP_DELIVERY_FEE;
 const total = subtotal + delivery;

 const summaryItems = shopCart.map(function (item) {
  const product = findProduct(item.id);
  if (!product) return '';
  return '<div class="checkout-summary-item"><span>' + item.qty + ' × ' + escapeHtml(product.name) + '</span><strong>' + money(product.price * item.qty) + '</strong></div>';
 }).join('');

 const html = '<div class="cart-header checkout-header">' +
  '<button type="button" class="cart-back" data-checkout-back aria-label="Back to cart"><i class="fas fa-arrow-left" aria-hidden="true"></i></button>' +
  '<div class="cart-heading">' +
   '<span class="cart-eyebrow">DAMGO Agri Store</span>' +
   '<h2 id="cartDialogTitle">Checkout</h2>' +
  '</div>' +
  '<button type="button" class="cart-close" data-cart-close aria-label="Close checkout"><i class="fas fa-times" aria-hidden="true"></i></button>' +
 '</div>' +
 '<form id="shopCheckoutForm" class="checkout-form">' +
  '<div class="checkout-body">' +
   '<div class="checkout-section">' +
    '<h3>Delivery details</h3>' +
    '<div class="checkout-field"><label for="checkoutName">Full name</label><input id="checkoutName" name="name" type="text" autocomplete="name" placeholder="Your name" required></div>' +
    '<div class="checkout-row">' +
     '<div class="checkout-field"><label for="checkoutPhone">Mobile number</label><input id="checkoutPhone" name="phone" type="tel" inputmode="numeric" autocomplete="tel" maxlength="10" pattern="[0-9]{10}" title="Enter a 10-digit mobile number" placeholder="10-digit mobile" required></div>' +
     '<div class="checkout-field"><label for="checkoutPincode">PIN code</label><input id="checkoutPincode" name="pincode" type="text" inputmode="numeric" autocomplete="postal-code" maxlength="6" pattern="[0-9]{6}" title="Enter a 6-digit PIN code" placeholder="6-digit PIN" required></div>' +
    '</div>' +
    '<div class="checkout-field"><label for="checkoutAddress">Full address</label><textarea id="checkoutAddress" name="address" rows="2" autocomplete="street-address" placeholder="House / street / village" required></textarea></div>' +
    '<div class="checkout-row">' +
     '<div class="checkout-field"><label for="checkoutCity">Village or city</label><input id="checkoutCity" name="city" type="text" autocomplete="address-level2" placeholder="Village or city" required></div>' +
     '<div class="checkout-field"><label for="checkoutState">State</label><input id="checkoutState" name="state" type="text" autocomplete="address-level1" placeholder="State" required></div>' +
    '</div>' +
   '</div>' +
   '<div class="checkout-section">' +
    '<h3>Payment</h3>' +
    '<label class="checkout-radio"><input type="radio" name="payment" value="Cash on delivery" checked><span><strong>Cash on delivery</strong><small>Pay the delivery partner when your order arrives.</small></span></label>' +
    '<label class="checkout-radio"><input type="radio" name="payment" value="UPI on delivery"><span><strong>UPI on delivery</strong><small>Pay by UPI when the order is delivered.</small></span></label>' +
   '</div>' +
   '<div class="checkout-section">' +
    '<h3>Order summary</h3>' +
    '<div class="checkout-summary">' + summaryItems +
     '<div class="checkout-summary-totals">' +
      '<div class="checkout-summary-line"><span>Subtotal</span><strong>' + money(subtotal) + '</strong></div>' +
      '<div class="checkout-summary-line"><span>Delivery</span><strong>' + (delivery === 0 ? 'Free' : money(delivery)) + '</strong></div>' +
      '<div class="checkout-summary-line checkout-summary-total"><span>Total</span><strong>' + money(total) + '</strong></div>' +
     '</div>' +
    '</div>' +
   '</div>' +
   '<div class="checkout-field"><label for="checkoutNotes">Order notes (optional)</label><textarea id="checkoutNotes" name="notes" rows="2" placeholder="Landmark, preferred delivery time..."></textarea></div>' +
  '</div>' +
  '<div class="cart-footer">' +
   '<p class="cart-legal">By placing this order you agree to our <a href="/terms.html" target="_blank" rel="noopener">Terms</a> and <a href="/refunds.html" target="_blank" rel="noopener">Refund Policy</a>.</p>' +
   '<button type="submit" class="cart-checkout-btn">Review order <i class="fas fa-arrow-right" aria-hidden="true"></i></button>' +
   '<p class="cart-payment-note"><i class="fas fa-lock" aria-hidden="true"></i> No online payment is collected.</p>' +
  '</div>' +
 '</form>';

 content.innerHTML = html;
 prefillCheckout();

 const back = content.querySelector('[data-checkout-back]');
 if (back) back.focus({ preventScroll: true });
}

function prefillCheckout() {
 const account = readSavedAccount();
 if (!account) return;

 setFieldValue('checkoutName', account.name);
 setFieldValue('checkoutCity', account.district);
 setFieldValue('checkoutState', account.state);

 if (account.phone) {
  const digits = digitsOnly(String(account.phone));
  if (digits.length >= 10) setFieldValue('checkoutPhone', digits.slice(-10));
 }
}

function setFieldValue(id, value) {
 const field = document.getElementById(id);
 if (field && value) field.value = String(value);
}

function handleCheckoutSubmit(event) {
 const form = event.target;
 if (!form || form.id !== 'shopCheckoutForm') return;
 event.preventDefault();

 const nameField = document.getElementById('checkoutName');
 const phoneField = document.getElementById('checkoutPhone');
 const addressField = document.getElementById('checkoutAddress');
 const cityField = document.getElementById('checkoutCity');
 const stateField = document.getElementById('checkoutState');
 const pincodeField = document.getElementById('checkoutPincode');
 const notesField = document.getElementById('checkoutNotes');

 if (!nameField || !phoneField || !addressField || !cityField || !stateField || !pincodeField) return;

 const name = nameField.value.trim();
 const phone = phoneField.value.trim();
 const address = addressField.value.trim();
 const city = cityField.value.trim();
 const state = stateField.value.trim();
 const pincode = pincodeField.value.trim();
 const notes = notesField ? notesField.value.trim() : '';
 const paymentInput = form.querySelector('input[name="payment"]:checked');
 const payment = paymentInput ? paymentInput.value : 'Cash on delivery';

 if (name.length < 2) {
  shopNotify('Please enter your full name.', 'error');
  nameField.focus();
  return;
 }
 if (digitsOnly(phone).length !== 10) {
  shopNotify('Please enter a valid 10-digit mobile number.', 'error');
  phoneField.focus();
  return;
 }
 if (address.length < 8) {
  shopNotify('Please enter a complete delivery address.', 'error');
  addressField.focus();
  return;
 }
 if (city.length < 2 || state.length < 2) {
  shopNotify('Please enter your village or city and state.', 'error');
  cityField.focus();
  return;
 }
 if (!isDigits(pincode, 6)) {
  shopNotify('Please enter a valid 6-digit PIN code.', 'error');
  pincodeField.focus();
  return;
 }
 if (!shopCart.length) {
  renderCart();
  return;
 }

 const items = shopCart.map(function (item) {
  const product = findProduct(item.id);
  return {
   id: product.id,
   name: product.name,
   unit: product.unit,
   price: product.price,
   qty: item.qty,
   lineTotal: product.price * item.qty
  };
 });
 const subtotal = items.reduce(function (sum, item) { return sum + item.lineTotal; }, 0);
 const delivery = subtotal >= SHOP_FREE_DELIVERY ? 0 : SHOP_DELIVERY_FEE;

 pendingOrder = {
  id: 'DAMGO-' + String(Date.now()).slice(-8),
  items: items,
  subtotal: subtotal,
  delivery: delivery,
  total: subtotal + delivery,
  customer: {
   name: name,
   phone: phone,
   address: address,
   city: city,
   state: state,
   pincode: pincode,
   payment: payment,
   notes: notes
  }
 };

 renderOrderConfirmation();
}

function renderOrderConfirmation() {
 const content = document.getElementById('cartDialogContent');
 if (!content || !pendingOrder) return;
 const order = pendingOrder;

 const itemsHtml = order.items.map(function (item) {
  return '<div class="order-summary-line"><span>' + item.qty + ' × ' + escapeHtml(item.name) + '</span><strong>' + money(item.lineTotal) + '</strong></div>';
 }).join('');

 const customer = order.customer;
 const notesHtml = customer.notes ? '<p class="order-notes"><strong>Notes:</strong> ' + escapeHtml(customer.notes) + '</p>' : '';
 const whatsappUrl = buildWhatsAppOrderUrl(order);
 notifyServerOrder(order);

 content.innerHTML = '<div class="cart-header">' +
   '<div class="cart-heading">' +
    '<span class="cart-eyebrow">DAMGO Agri Store</span>' +
    '<h2 id="cartDialogTitle">Order request</h2>' +
   '</div>' +
   '<button type="button" class="cart-close" data-cart-close aria-label="Close order request"><i class="fas fa-times" aria-hidden="true"></i></button>' +
  '</div>' +
  '<div class="cart-body order-confirmation">' +
   '<span class="order-success-icon"><i class="fas fa-check" aria-hidden="true"></i></span>' +
   '<h3>Your order request is ready</h3>' +
   '<p class="order-lead">Send it to our team on WhatsApp. We will confirm stock, delivery date and payment before dispatch.</p>' +
   '<div class="order-id-box"><span>Order ID</span><strong>' + escapeHtml(order.id) + '</strong></div>' +
   '<div class="order-summary-card">' +
    '<h4>Order summary</h4>' +
    itemsHtml +
    '<div class="order-summary-totals">' +
     '<div class="order-summary-line"><span>Subtotal</span><strong>' + money(order.subtotal) + '</strong></div>' +
     '<div class="order-summary-line"><span>Delivery</span><strong>' + (order.delivery === 0 ? 'Free' : money(order.delivery)) + '</strong></div>' +
     '<div class="order-summary-line order-summary-total"><span>Total</span><strong>' + money(order.total) + '</strong></div>' +
    '</div>' +
   '</div>' +
   '<div class="order-delivery-card">' +
    '<h4>Deliver to</h4>' +
    '<p><strong>' + escapeHtml(customer.name) + '</strong><br>' + escapeHtml(customer.address) + '<br>' + escapeHtml(customer.city) + ', ' + escapeHtml(customer.state) + ' - ' + escapeHtml(customer.pincode) + '<br>' + escapeHtml(customer.phone) + '</p>' +
    '<p class="order-payment-line"><i class="fas fa-money-bill-wave" aria-hidden="true"></i> ' + escapeHtml(customer.payment) + '</p>' +
    notesHtml +
   '</div>' +
  '</div>' +
  '<div class="cart-footer">' +
   '<a class="order-whatsapp-btn" href="' + whatsappUrl + '" target="_blank" rel="noopener noreferrer" data-order-send><i class="fab fa-whatsapp" aria-hidden="true"></i> Send order on WhatsApp</a>' +
   '<button type="button" class="cart-secondary-btn" data-order-done>Continue shopping</button>' +
   '<p class="cart-payment-note"><i class="fas fa-lock" aria-hidden="true"></i> No payment has been collected.</p>' +
  '</div>';

 const closeButton = content.querySelector('[data-cart-close]');
 if (closeButton) closeButton.focus({ preventScroll: true });
}

// Send the prepared order to the site server so it is still recorded when the
// customer never finishes the WhatsApp hand-off. The static site has no API, so
// check for the server header first instead of posting into a 405.
function notifyServerOrder(order) {
 fetch(window.location.href, { method: 'HEAD', cache: 'no-store' })
  .then(function (response) {
   if (response.headers.get('X-DAMGO-Forms') !== 'enabled') return;

 const payload = {
  type: 'order',
  name: order.customer.name,
  email: order.customer.email || '',
  phone: order.customer.phone,
  subject: 'Order ' + order.id,
  details: [
   order.items.map(function (item, index) {
    return (index + 1) + '. ' + item.name + ' (' + item.unit + ') x ' + item.qty + ' - ' + money(item.lineTotal);
   }).join(String.fromCharCode(10)),
   'Subtotal: ' + money(order.subtotal),
   'Delivery: ' + (order.delivery === 0 ? 'Free' : money(order.delivery)),
   'Total: ' + money(order.total),
   'Address: ' + order.customer.address + ', ' + order.customer.city + ', ' + order.customer.state + ' - ' + order.customer.pincode,
   'Payment: ' + order.customer.payment
  ].join(String.fromCharCode(10)),
  message: order.customer.notes || '',
  source: window.location.href
 };

 try {
  const body = JSON.stringify(payload);
  if (navigator.sendBeacon) {
   const blob = new Blob([body], { type: 'application/json' });
   if (navigator.sendBeacon('/api/enquiries', blob)) return;
  }
  fetch('/api/enquiries', {
   method: 'POST',
   headers: { 'Content-Type': 'application/json' },
   body: body,
   keepalive: true
  }).catch(function () {});
 } catch (error) {
  // The WhatsApp message still reaches the team when this fails.
 }
  })
  .catch(function () {});
}

function buildWhatsAppOrderUrl(order) {
 const lines = [
  'Hello DAMGO, I would like to confirm this order.',
  '',
  'Order ID: ' + order.id,
  ''
 ];
 order.items.forEach(function (item, index) {
  lines.push((index + 1) + '. ' + item.name + ' (' + item.unit + ') x ' + item.qty + ' - ' + money(item.lineTotal));
 });
 lines.push('');
 lines.push('Subtotal: ' + money(order.subtotal));
 lines.push('Delivery: ' + (order.delivery === 0 ? 'Free' : money(order.delivery)));
 lines.push('Total: ' + money(order.total));
 lines.push('');
 lines.push('Name: ' + order.customer.name);
 lines.push('Phone: ' + order.customer.phone);
 lines.push('Address: ' + order.customer.address + ', ' + order.customer.city + ', ' + order.customer.state + ' - ' + order.customer.pincode);
 lines.push('Payment: ' + order.customer.payment);
 if (order.customer.notes) lines.push('Notes: ' + order.customer.notes);

 return 'https://wa.me/' + SHOP_WHATSAPP + '?text=' + encodeURIComponent(lines.join(String.fromCharCode(10)));
}

function updateCartBadges() {
 const count = cartCount();
 const total = cartSubtotal();

 document.querySelectorAll('.cart-count').forEach(function (element) {
  element.textContent = String(count);
  element.hidden = count === 0;
 });

 const fab = document.getElementById('shopCartFab');
 const fabCount = document.getElementById('shopFabCount');
 const fabTotal = document.getElementById('shopFabTotal');
 const fabLabel = fab ? fab.querySelector('.shop-fab-left .shop-fab-label') : null;
 const shopActive = Boolean(document.getElementById('buy-products-section')?.classList.contains('active'));
 if (fab) fab.hidden = count === 0 || shopToolbarVisible || !shopActive;
 if (fabCount) fabCount.textContent = String(count);
 if (fabTotal) fabTotal.textContent = money(total);
 if (fabLabel) fabLabel.textContent = count === 1 ? ' item' : ' items';

 document.querySelectorAll('[data-cart-open]').forEach(function (element) {
  element.setAttribute('aria-label', 'Open cart, ' + count + (count === 1 ? ' item' : ' items'));
 });
}

function saveCart() {
 try {
  localStorage.setItem(SHOP_CART_KEY, JSON.stringify(shopCart));
 } catch (error) {
  if (window.console) window.console.warn('Could not save cart', error);
 }
}

function readCart() {
 let stored = null;
 try {
  stored = JSON.parse(localStorage.getItem(SHOP_CART_KEY) || '[]');
 } catch (error) {
  return [];
 }
 if (!Array.isArray(stored)) return [];

 const merged = [];
 stored.forEach(function (entry) {
  const id = typeof entry === 'string' ? entry : entry && entry.id;
  const product = findProduct(id);
  if (!product) return;
  const rawQty = Number(entry && entry.qty);
  const qty = Math.max(1, Math.min(SHOP_MAX_QTY, Number.isFinite(rawQty) ? Math.round(rawQty) : 1));
  const existing = merged.find(function (item) { return item.id === id; });
  if (existing) {
   existing.qty = Math.min(SHOP_MAX_QTY, existing.qty + qty);
  } else {
   merged.push({ id: id, qty: qty });
  }
 });
 return merged;
}

function readSavedAccount() {
 try {
  const raw = localStorage.getItem('damgoAccount');
  return raw ? JSON.parse(raw) : null;
 } catch (error) {
  return null;
 }
}

function syncShopBodyLock() {
 const cartDialog = document.getElementById('cartDialog');
 const productDialog = document.getElementById('productDialog');
 const open = Boolean((cartDialog && cartDialog.open) || (productDialog && productDialog.open));
 document.body.classList.toggle('shop-dialog-open', open);
}

function findProduct(productId) {
 return SHOP_PRODUCTS.find(function (product) { return product.id === productId; }) || null;
}

function money(value) {
 return '₹' + Number(value).toLocaleString('en-IN');
}

function digitsOnly(value) {
 let result = '';
 for (let index = 0; index < value.length; index += 1) {
  const code = value.charCodeAt(index);
  if (code >= 48 && code <= 57) result += value.charAt(index);
 }
 return result;
}

function isDigits(value, length) {
 if (value.length !== length) return false;
 for (let index = 0; index < value.length; index += 1) {
  const code = value.charCodeAt(index);
  if (code < 48 || code > 57) return false;
 }
 return true;
}

function escapeHtml(value) {
 return String(value).replace(/[&<>"']/g, function (character) {
  const replacements = {
   '&': '&amp;',
   '<': '&lt;',
   '>': '&gt;',
   '"': '&quot;',
   "'": '&#39;'
  };
  return replacements[character];
 });
}

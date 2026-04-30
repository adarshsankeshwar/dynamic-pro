/* ========================================
   State Management
   ======================================== */

const state = {
    allProducts: [],
    filteredProducts: [],
    cart: JSON.parse(localStorage.getItem('cart')) || [],
    selectedCategory: 'all',
    searchQuery: '',
    categories: [],
};

/* ========================================
   DOM Elements
   ======================================== */

const productsGrid = document.getElementById('productsGrid');
const loadingSkeleton = document.getElementById('loadingSkeleton');
const noResults = document.getElementById('noResults');
const cartBtn = document.getElementById('cartBtn');
const cartCount = document.getElementById('cartCount');
const cartSidebar = document.getElementById('cartSidebar');
const cartClose = document.getElementById('cartClose');
const overlay = document.getElementById('overlay');
const productModal = document.getElementById('productModal');
const modalClose = document.getElementById('modalClose');
const modalBody = document.getElementById('modalBody');
const cartItems = document.getElementById('cartItems');
const cartTotal = document.getElementById('cartTotal');
const clearCartBtn = document.getElementById('clearCartBtn');
const searchInput = document.getElementById('searchInput');
const filtersContainer = document.querySelector('.filters');
const ctaBtn = document.getElementById('ctaBtn');

/* ========================================
   Event Listeners
   ======================================== */

cartBtn.addEventListener('click', openCart);
cartClose.addEventListener('click', closeCart);
overlay.addEventListener('click', closeAll);
modalClose.addEventListener('click', closeModal);
clearCartBtn.addEventListener('click', clearCart);
searchInput.addEventListener('input', handleSearch);
ctaBtn.addEventListener('click', () => {
    searchInput.focus();
    window.scrollTo({ top: filtersContainer.offsetTop, behavior: 'smooth' });
});

/* ========================================
   Initialize App
   ======================================== */

async function init() {
    await fetchProducts();
    displayProducts(state.allProducts);
    setupCategories();
    updateCartUI();
}

/* ========================================
   Fetch Products from API
   ======================================== */

async function fetchProducts() {
    try {
        loadingSkeleton.style.display = 'grid';
        const response = await fetch('https://dummyjson.com/products?limit=100');
        const data = await response.json();
        state.allProducts = data.products;
        state.filteredProducts = [...state.allProducts];
        loadingSkeleton.style.display = 'none';
    } catch (error) {
        console.error('Error fetching products:', error);
        loadingSkeleton.style.display = 'none';
        noResults.style.display = 'flex';
    }
}

/* ========================================
   Setup Categories Filter
   ======================================== */

function setupCategories() {
    // Extract unique categories from products
    const uniqueCategories = [...new Set(state.allProducts.map(p => p.category))];
    state.categories = uniqueCategories;

    // Add category buttons
    uniqueCategories.forEach(category => {
        const btn = document.createElement('button');
        btn.className = 'filter-btn';
        btn.textContent = category.charAt(0).toUpperCase() + category.slice(1);
        btn.dataset.category = category;
        btn.addEventListener('click', () => filterByCategory(category));
        filtersContainer.appendChild(btn);
    });
}

/* ========================================
   Filter Products
   ======================================== */

function filterByCategory(category) {
    state.selectedCategory = category;

    // Update active button
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    event.target.classList.add('active');

    // Filter products
    if (category === 'all') {
        state.filteredProducts = [...state.allProducts];
    } else {
        state.filteredProducts = state.allProducts.filter(p => p.category === category);
    }

    applyFiltersAndDisplay();
}

/* ========================================
   Search Products
   ======================================== */

function handleSearch(e) {
    state.searchQuery = e.target.value.toLowerCase();
    applyFiltersAndDisplay();
}

function applyFiltersAndDisplay() {
    let results = state.filteredProducts;

    // Apply search filter
    if (state.searchQuery) {
        results = results.filter(p =>
            p.title.toLowerCase().includes(state.searchQuery) ||
            p.description.toLowerCase().includes(state.searchQuery)
        );
    }

    displayProducts(results);
}

/* ========================================
   Display Products
   ======================================== */

function displayProducts(products) {
    productsGrid.innerHTML = '';
    noResults.style.display = 'none';

    if (products.length === 0) {
        noResults.style.display = 'flex';
        return;
    }

    products.forEach(product => {
        const card = createProductCard(product);
        productsGrid.appendChild(card);
    });
}

function createProductCard(product) {
    const card = document.createElement('div');
    card.className = 'product-card';

    const rating = (product.rating || 0).toFixed(1);
    const discount = product.discountPercentage ? `${Math.round(product.discountPercentage)}%` : '';

    card.innerHTML = `
        <div class="product-image">
            <img src="${product.thumbnail}" alt="${product.title}" onerror="this.src='https://via.placeholder.com/250?text=Product'">
            ${discount ? `<span class="product-badge">-${discount}</span>` : ''}
        </div>
        <div class="product-info">
            <p class="product-category">${product.category}</p>
            <h3 class="product-title">${product.title}</h3>
            <div class="product-rating">
                <span class="stars">${renderStars(rating)}</span>
                <span>${rating}</span>
            </div>
            <div class="product-footer">
                <span class="product-price">$${product.price.toFixed(2)}</span>
                <button class="add-to-cart-btn" data-id="${product.id}">Add</button>
            </div>
        </div>
    `;

    // Event listeners
    card.addEventListener('click', (e) => {
        if (!e.target.classList.contains('add-to-cart-btn')) {
            showProductDetail(product);
        }
    });

    card.querySelector('.add-to-cart-btn').addEventListener('click', (e) => {
        e.stopPropagation();
        addToCart(product, 1);
        showNotification('Added to cart!');
    });

    return card;
}

function renderStars(rating) {
    const fullStars = Math.floor(rating);
    const hasHalfStar = rating % 1 >= 0.5;
    let stars = '★'.repeat(fullStars);

    if (hasHalfStar && fullStars < 5) {
        stars += '☆';
    }

    stars += '☆'.repeat(5 - Math.ceil(rating));
    return stars;
}

/* ========================================
   Product Detail Modal
   ======================================== */

function showProductDetail(product) {
    const rating = (product.rating || 0).toFixed(1);

    const detailHTML = `
        <div class="product-detail">
            <div class="detail-image">
                <img src="${product.thumbnail}" alt="${product.title}" onerror="this.src='https://via.placeholder.com/400?text=Product'">
            </div>
            <div class="detail-info">
                <h1>${product.title}</h1>
                <div class="detail-price">$${product.price.toFixed(2)}</div>
                <div class="detail-rating">
                    <span class="stars">${renderStars(rating)}</span>
                    <span>${rating} (${product.reviews?.length || 0} reviews)</span>
                </div>
                <p class="detail-description">${product.description}</p>
                
                <div class="detail-specs">
                    <div class="spec">
                        <span class="spec-label">Category:</span>
                        <span class="spec-value">${product.category}</span>
                    </div>
                    <div class="spec">
                        <span class="spec-label">Brand:</span>
                        <span class="spec-value">${product.brand || 'N/A'}</span>
                    </div>
                    <div class="spec">
                        <span class="spec-label">Stock:</span>
                        <span class="spec-value">${product.stock || 'In Stock'}</span>
                    </div>
                    <div class="spec">
                        <span class="spec-label">Warranty:</span>
                        <span class="spec-value">${product.warrantyInformation || 'No warranty'}</span>
                    </div>
                </div>

                <div class="detail-actions">
                    <div class="qty-input">
                        <button onclick="decreaseQty()">−</button>
                        <input type="number" id="qtyInput" value="1" min="1">
                        <button onclick="increaseQty()">+</button>
                    </div>
                    <button class="add-cart-modal-btn" onclick="addToCartModal(${product.id})">Add to Cart</button>
                </div>
            </div>
        </div>
    `;

    modalBody.innerHTML = detailHTML;
    productModal.classList.add('active');
    overlay.classList.add('active');
    document.body.style.overflow = 'hidden';
}

function increaseQty() {
    const input = document.getElementById('qtyInput');
    input.value = Math.max(1, parseInt(input.value) + 1);
}

function decreaseQty() {
    const input = document.getElementById('qtyInput');
    input.value = Math.max(1, parseInt(input.value) - 1);
}

function addToCartModal(productId) {
    const qty = parseInt(document.getElementById('qtyInput').value);
    const product = state.allProducts.find(p => p.id === productId);
    addToCart(product, qty);
    closeModal();
    showNotification(`Added ${qty} item(s) to cart!`);
}

function closeModal() {
    productModal.classList.remove('active');
    overlay.classList.remove('active');
    document.body.style.overflow = 'auto';
}

/* ========================================
   Cart Management
   ======================================== */

function addToCart(product, quantity) {
    const existingItem = state.cart.find(item => item.id === product.id);

    if (existingItem) {
        existingItem.quantity += quantity;
    } else {
        state.cart.push({
            id: product.id,
            title: product.title,
            price: product.price,
            thumbnail: product.thumbnail,
            quantity: quantity,
        });
    }

    saveCart();
    updateCartUI();
}

function removeFromCart(productId) {
    state.cart = state.cart.filter(item => item.id !== productId);
    saveCart();
    updateCartUI();
}

function saveCart() {
    localStorage.setItem('cart', JSON.stringify(state.cart));
}

function updateCartUI() {
    // Update cart count
    const totalItems = state.cart.reduce((sum, item) => sum + item.quantity, 0);
    cartCount.textContent = totalItems;

    // Update cart items
    if (state.cart.length === 0) {
        cartItems.innerHTML = `
            <div class="cart-empty">
                <i class="fas fa-shopping-bag"></i>
                <p>Your cart is empty</p>
            </div>
        `;
        return;
    }

    cartItems.innerHTML = state.cart.map(item => `
        <div class="cart-item">
            <div class="cart-item-image">
                <img src="${item.thumbnail}" alt="${item.title}" onerror="this.src='https://via.placeholder.com/80'">
            </div>
            <div class="cart-item-info">
                <p class="cart-item-title">${item.title}</p>
                <p class="cart-item-price">$${item.price.toFixed(2)}</p>
                <div class="cart-item-qty">
                    <span>Qty: ${item.quantity}</span>
                </div>
            </div>
            <button class="remove-item-btn" onclick="removeFromCart(${item.id})" title="Remove item">
                <i class="fas fa-trash-alt"></i>
            </button>
        </div>
    `).join('');

    // Update total price
    const total = state.cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    cartTotal.textContent = `$${total.toFixed(2)}`;
}

function clearCart() {
    if (confirm('Are you sure you want to clear your cart?')) {
        state.cart = [];
        saveCart();
        updateCartUI();
        showNotification('Cart cleared');
    }
}

/* ========================================
   Cart Sidebar Toggle
   ======================================== */

function openCart() {
    cartSidebar.classList.add('active');
    overlay.classList.add('active');
    document.body.style.overflow = 'hidden';
}

function closeCart() {
    cartSidebar.classList.remove('active');
    overlay.classList.remove('active');
    document.body.style.overflow = 'auto';
}

function closeAll() {
    cartSidebar.classList.remove('active');
    productModal.classList.remove('active');
    overlay.classList.remove('active');
    document.body.style.overflow = 'auto';
}

/* ========================================
   Notifications
   ======================================== */

function showNotification(message) {
    // Create notification element
    const notification = document.createElement('div');
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: var(--secondary-color);
        color: white;
        padding: 1rem 1.5rem;
        border-radius: var(--radius);
        box-shadow: var(--shadow-lg);
        z-index: 1000;
        animation: slideUp 0.3s ease-out;
        font-weight: 500;
    `;
    notification.textContent = message;
    document.body.appendChild(notification);

    // Remove after 3 seconds
    setTimeout(() => {
        notification.style.animation = 'fadeOut 0.3s ease-out';
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

/* ========================================
   Keyboard Shortcuts
   ======================================== */

document.addEventListener('keydown', (e) => {
    // Close cart/modal on Escape
    if (e.key === 'Escape') {
        closeAll();
    }
});

/* ========================================
   Initialize on Page Load
   ======================================== */

window.addEventListener('DOMContentLoaded', init);

/* ========================================
   Smooth Scroll for Anchor Links
   ======================================== */

document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
        e.preventDefault();
        const target = document.querySelector(this.getAttribute('href'));
        if (target) {
            target.scrollIntoView({ behavior: 'smooth' });
        }
    });
});

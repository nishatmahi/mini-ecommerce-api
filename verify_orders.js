// using native fetch

const BASE_URL = 'http://localhost:3000/api';
let TOKEN = '';
let PRODUCT_ID = '';
let ORDER_ID = '';

async function login() {
    console.log('Logging in...');
    const response = await fetch(`${BASE_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'john@example.com', password: 'Customer@123' })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(`Login failed: ${data.message}`);
    TOKEN = data.data.token;
    console.log('Login successful.');
}

async function getProduct() {
    console.log('Getting product...');
    const response = await fetch(`${BASE_URL}/products`);
    const data = await response.json();
    if (!response.ok || !data.data || !data.data.products || data.data.products.length === 0) throw new Error('No products found');
    PRODUCT_ID = data.data.products[0].id;
    console.log(`Product found: ${PRODUCT_ID}`);
}

async function addToCart(quantity) {
    console.log(`Adding ${quantity} to cart...`);
    const response = await fetch(`${BASE_URL}/cart`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${TOKEN}`
        },
        body: JSON.stringify({ product_id: PRODUCT_ID, quantity })
    });

    const data = await response.json();
    if (!response.ok) throw new Error(`Add to cart failed: ${data.message}`);
    console.log('Item added to cart.');
}

async function placeOrder() {
    console.log('Placing order...');
    const response = await fetch(`${BASE_URL}/orders`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${TOKEN}`
        },
        body: JSON.stringify({
            shipping_address: '123 Test St',
            payment_method: 'credit_card'
        })
    });

    const data = await response.json();
    if (!response.ok) throw new Error(`Place order failed: ${data.message}`);
    ORDER_ID = data.data.order.id;
    console.log(`Order placed successfully. ID: ${ORDER_ID}`);
}

async function getOrders() {
    console.log('Fetching orders...');
    const response = await fetch(`${BASE_URL}/orders`, {
        method: 'GET',
        headers: {
            'Authorization': `Bearer ${TOKEN}`
        }
    });

    const data = await response.json();
    if (!response.ok) throw new Error(`Get orders failed: ${data.message}`);

    const order = data.data.orders.find(o => o.id === ORDER_ID);
    if (!order) throw new Error('Placed order not found in list');
    console.log('Order found in history.');
}

async function cancelOrder() {
    console.log(`Cancelling order ${ORDER_ID}...`);
    const response = await fetch(`${BASE_URL}/orders/${ORDER_ID}/cancel`, {
        method: 'PATCH',
        headers: {
            'Authorization': `Bearer ${TOKEN}`
        }
    });

    const data = await response.json();
    if (!response.ok) throw new Error(`Cancel order failed: ${data.message}`);
    console.log('Order cancelled successfully.');
}

async function run() {
    try {
        await login();
        await getProduct();
        await addToCart(1);
        await placeOrder();
        await getOrders();
        await cancelOrder();

        console.log('\n✅ ALL ORDER TESTS PASSED');
    } catch (error) {
        console.error('\n❌ TEST FAILED:', error.message);
        process.exit(1);
    }
}

run();

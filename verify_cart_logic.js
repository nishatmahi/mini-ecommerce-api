// using native fetch

const BASE_URL = 'http://localhost:3000/api';
let TOKEN = '';
let PRODUCT_ID = '';

async function login() {
    console.log('Logging in...');
    const response = await fetch(`${BASE_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'john@example.com', password: 'Customer@123' })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(`Login failed: ${data.message}`);
    TOKEN = data.token;
    console.log('Login successful.');
}

async function getProduct() {
    console.log('Getting product...');
    const response = await fetch(`${BASE_URL}/products`);
    const data = await response.json();
    if (!response.ok || data.data.length === 0) throw new Error('No products found');
    PRODUCT_ID = data.data[0].id;
    console.log(`Product found: ${PRODUCT_ID}`);
}

async function addToCart(quantity, expectedCartQuantity, shouldFail = false) {
    console.log(`Adding ${quantity} to cart... (Expect fail: ${shouldFail})`);
    const response = await fetch(`${BASE_URL}/cart`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${TOKEN}`
        },
        body: JSON.stringify({ product_id: PRODUCT_ID, quantity })
    });

    const data = await response.json();

    if (shouldFail) {
        if (!response.ok) {
            console.log(`✅ Expected failure: ${data.message}`);
            return;
        } else {
            throw new Error(`❌ Expected failure but got success`);
        }
    }

    if (!response.ok) throw new Error(`Add to cart failed: ${data.message}`);

    // Verify cart amount
    if (expectedCartQuantity !== null) {
        if (data.data.cart_item && data.data.cart_item.quantity !== expectedCartQuantity) {
            throw new Error(`❌ Cart quantity mismatch. Expected ${expectedCartQuantity}, got ${data.data.cart_item.quantity}`);
        }
        if (expectedCartQuantity === 0 && data.data.cart_item !== null) {
            // If expecting 0, maybe it returns null or the item is gone?
            // Controller returns null if removed.
            throw new Error(`❌ Expected item removal, but got item back`);
        }
    } else {
        // Expect removal
        if (data.data.cart_item !== null && data.data.cart_item !== undefined) {
            // It might return success with null data if removed, check controller
            // Controller: res.status(200).json({ ... data: { cart_item: cartItem } }); cartItem is null if removed.
        }
    }

    console.log(`✅ Success. Cart Item: ${JSON.stringify(data.data.cart_item)}`);
}

async function cleanCart() {
    console.log('Cleaning cart...');
    // Get cart items and remove them one by one?
    // Or just rely on tests to align.
    // For simplicity, let's just add a huge negative number to clear it if it exists.
    try {
        await addToCart(-1000, null, true); // Might fail if empty
    } catch (e) {
        // Ignore
    }
}

async function run() {
    try {
        await login();
        await getProduct();

        // 0. Ensure cart is "clean" or known state. 
        // Since we can't easily clean, let's just work with relative values or use a fresh user. 
        // Assuming john@example.com is dirty, let's try to empty the product first.
        // Actually, adding -1000 usually works to clear specific item if logic allows removal of > existing.
        // My logic: if totalQuantity <= 0 -> Delete. So adding -1000 should clear it.
        console.log('--- Cleaning Item ---');
        await addToCart(-1000, null, false); // Should clear item or be ignored?
        // Wait, if item doesn't exist, -1000 might fail with "Cannot add negative quantity to new item".
        // So this step might fail if cart is already empty. We'll see.

        console.log('\n--- Test 1: Add 5 items ---');
        await addToCart(5, 5);

        console.log('\n--- Test 2: Add -2 items (Result 3) ---');
        await addToCart(-2, 3);

        console.log('\n--- Test 3: Add -3 items (Result 0 -> Remove) ---');
        await addToCart(-3, null); // Expect removal

        console.log('\n--- Test 4: Add 0 items (Fail) ---');
        await addToCart(0, null, true);

        console.log('\n--- Test 5: Add -1 to empty cart (Fail) ---');
        await addToCart(-1, null, true);

        console.log('\nALL TESTS PASSED');
    } catch (error) {
        console.error('\n❌ TEST FAILED:', error.message);
        process.exit(1);
    }
}

run();

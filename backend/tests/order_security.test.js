const assert = require('assert');

const db = require('../src/config/database');

function baseOrder(overrides = {}) {
  return {
    consumerId: 7,
    consumerLat: 12.9716,
    consumerLon: 77.5946,
    items: [{ productId: 1, quantity: 2 }],
    deliveryAddress: '12 Test Street',
    deliveryCity: 'Bengaluru',
    deliveryPincode: '560001',
    consumerNotes: 'Leave at gate',
    ...overrides
  };
}

function createTransactionMock({ product, failOrderInsert = false } = {}) {
  const state = { rollbackAttempts: 0, queries: [] };
  const executeTransaction = async (callback) => {
    const client = {
      query: async (sql, params = []) => {
        state.queries.push(sql);
        if (sql.includes('FROM consumers')) return { rows: [{ id: 7 }] };
        if (sql.includes('FROM products p')) {
          return { rows: product ? [{ ...product, id: params[0] }] : [] };
        }
        if (sql.includes('SELECT latitude, longitude FROM farmers')) {
          return { rows: [{ latitude: '12.9700', longitude: '77.5900' }] };
        }
        if (sql.trim().startsWith('UPDATE products')) return { rowCount: 1, rows: [] };
        if (sql.includes('INSERT INTO orders')) {
          if (failOrderInsert) throw failOrderInsert;
          return {
            rows: [{
              id: 123,
              order_number: params[0],
              consumer_id: params[1],
              farmer_id: params[2],
              items: JSON.parse(params[3]),
              subtotal: params[4],
              delivery_fee: params[5],
              total_amount: params[6]
            }]
          };
        }
        return { rows: [], rowCount: 1 };
      }
    };

    try {
      return await callback(client);
    } catch (error) {
      state.rollbackAttempts++;
      throw error;
    }
  };

  return { executeTransaction, state };
}

const availableProduct = {
  stock_available: 5,
  farmer_id: 3,
  name: 'Database Tomatoes',
  unit: 'kg',
  price: '42.50',
  minimum_order_quantity: 1,
  is_active: true,
  farmer_is_active: true,
  is_verified: true,
  verification_status: 'approved'
};

async function runTests() {
  const { placeOrder } = require('../src/services/order.service');
  const originalExecuteTransaction = db.executeTransaction;
  let passed = 0;

  try {
    await assert.rejects(
      () => placeOrder(baseOrder({ consumerId: '7' })),
      (error) => error.code === 'INVALID_IDENTITY',
      'String consumer identity must be rejected'
    );
    passed++;

    for (const quantity of [0, -1, 1.5, '2', 101]) {
      await assert.rejects(
        () => placeOrder(baseOrder({ items: [{ productId: 1, quantity }] })),
        (error) => ['INVALID_QUANTITY', 'QUANTITY_LIMIT_EXCEEDED'].includes(error.code),
        `Invalid quantity ${String(quantity)} must be rejected`
      );
      passed++;
    }

    await assert.rejects(
      () => placeOrder(baseOrder({ items: [{ productId: 1, quantity: 1 }, { productId: 1, quantity: 2 }] })),
      (error) => error.code === 'DUPLICATE_ITEM',
      'Duplicate products must be rejected'
    );
    passed++;

    const successMock = createTransactionMock({ product: availableProduct });
    db.executeTransaction = successMock.executeTransaction;
    const forged = baseOrder({
      items: [{
        productId: 1,
        quantity: 2,
        price: 0.01,
        farmerId: 999,
        name: 'Forged Name',
        unit: 'gram'
      }]
    });
    const order = await placeOrder(forged);
    assert.strictEqual(order.items[0].name, 'Database Tomatoes');
    assert.strictEqual(order.items[0].farmerId, 3);
    assert.strictEqual(order.items[0].price, '42.50');
    assert.strictEqual(order.subtotal, '85.00');
    passed++;

    const insertionFailure = new Error('simulated order insert failure');
    const insertFailureMock = createTransactionMock({
      product: availableProduct,
      failOrderInsert: insertionFailure
    });
    db.executeTransaction = insertFailureMock.executeTransaction;
    await assert.rejects(
      () => placeOrder(baseOrder()),
      (error) => error === insertionFailure || error.message === insertionFailure.message,
      'Order insertion failure must surface'
    );
    const stockUpdateIndex = insertFailureMock.state.queries.findIndex(
      (sql) => sql.trim().startsWith('UPDATE products')
    );
    const orderInsertIndex = insertFailureMock.state.queries.findIndex(
      (sql) => sql.includes('INSERT INTO orders')
    );
    assert.ok(stockUpdateIndex >= 0, 'Mock reached the stock update before insertion failed');
    assert.ok(orderInsertIndex > stockUpdateIndex, 'Order insertion failed after the stock update');
    assert.strictEqual(insertFailureMock.state.rollbackAttempts, 1,
      'Mocked transaction wrapper records one rollback attempt');
    passed++;

    const missingProductMock = createTransactionMock();
    db.executeTransaction = missingProductMock.executeTransaction;
    await assert.rejects(
      () => placeOrder(baseOrder()),
      (error) => error.code === 'PRODUCT_NOT_FOUND',
      'Missing product must be rejected'
    );
    passed++;

    const insufficientStockMock = createTransactionMock({
      product: { ...availableProduct, stock_available: 1 }
    });
    db.executeTransaction = insufficientStockMock.executeTransaction;
    await assert.rejects(
      () => placeOrder(baseOrder({ items: [{ productId: 1, quantity: 2 }] })),
      (error) => error.code === 'INSUFFICIENT_STOCK',
      'Insufficient stock must be rejected'
    );
    passed++;
  } finally {
    db.executeTransaction = originalExecuteTransaction;
  }

  console.log(`Order security mocked/unit tests passed: ${passed}`);
}

runTests().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});

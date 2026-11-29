const express = require('express');
const router = express.Router();
const { placeOrder } = require('../services/order.service');

const { authenticateToken, requireRole } = require('../middleware/auth');

router.use(authenticateToken);
router.use(requireRole('consumer'));

const errorResponse = (res, error) => {
  const status = error.statusCode || 400;
  const code = error.code || 'ORDER_VALIDATION_FAILED';
  res.status(status).json({
    success: false,
    error: {
      code,
      message: error.message || 'Unable to place order.'
    }
  });
};

const placeOrderHandler = async (req, res) => {
  try {
    const body = req.body || {};
    if (!req.user || !Number.isInteger(req.user.userId)) {
      return res.status(401).json({
        success: false,
        error: { code: 'INVALID_IDENTITY', message: 'A valid consumer identity is required.' }
      });
    }

    const newOrder = await placeOrder({
      consumerId: req.user.userId,
      consumerLat: body.consumerLat,
      consumerLon: body.consumerLon,
      items: body.items,
      deliveryAddress: body.deliveryAddress,
      deliveryCity: body.deliveryCity,
      deliveryPincode: body.deliveryPincode,
      consumerNotes: body.consumerNotes
    });

    return res.status(201).json({
      success: true,
      message: 'Order placed successfully!',
      data: { order: newOrder }
    });
  } catch (error) {
    if (!error.statusCode) console.error('Order placement failed:', error.message);
    return errorResponse(res, error);
  }
};

// Canonical endpoint: POST /api/v1/orders
router.post('/', placeOrderHandler);
// Backward-compatible alias for existing clients.
router.post('/place', placeOrderHandler);

module.exports = router;
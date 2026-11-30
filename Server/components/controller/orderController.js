const router = require('express').Router();
const Order = require('../model/orderModel');
const User = require('../model/userModel');
 
router.get('/', async (request, response) => {
  try {
    const filter = {};
    if (request.query.email) {
      filter['customer.email'] = request.query.email.trim().toLowerCase();
    }

    const orders = await Order.find(filter).sort({ createdAt: -1 });
    return response.status(200).json({
      success: true,
      count: orders.length,
      orders,
    });
  } catch (error) {
    return response.status(500).json({
      success: false,
      message: 'Unable to retrieve orders.',
      error: error.message,
    });
  }
});

router.get('/user/:userId', async (request, response) => {
  try {
    const orders = await Order.find({ userId: request.params.userId }).sort({
      createdAt: -1,
    });
    return response.status(200).json({
      success: true,
      count: orders.length,
      orders,
    });
  } catch (error) {
    return response.status(500).json({
      success: false,
      message: 'Unable to retrieve user orders.',
      error: error.message,
    });
  }
});

router.get('/track/:orderId', async (request, response) => {
  try {
    const order = await Order.findOne({
      id: request.params.orderId.trim().toUpperCase(),
    });

    if (!order) {
      return response.status(404).json({
        success: false,
        message: 'Order reference not found.',
      });
    }

    return response.status(200).json({
      success: true,
      order,
    });
  } catch (error) {
    return response.status(500).json({
      success: false,
      message: 'Unable to track order.',
      error: error.message,
    });
  }
});

// Place New Order
router.post('/create', async (request, response) => {
  try {
    const {
      id,
      userId,
      customer,
      items,
      subtotal,
      shipping,
      total,
      saveAddressToAccount,
    } = request.body;

    if (!customer || !Array.isArray(items) || items.length === 0) {
      return response.status(400).json({
        success: false,
        message: 'Customer details and at least one order item are required.',
      });
    }

    const generatedId =
      id || `PRDX-${Date.now().toString().slice(-8)}`;

    const computedSubtotal =
      typeof subtotal === 'number'
        ? subtotal
        : items.reduce(
            (sum, item) => sum + Number(item.price) * Number(item.quantity),
            0
          );

    const computedShipping =
      typeof shipping === 'number'
        ? shipping
        : computedSubtotal >= 2000
          ? 0
          : 100;

    const computedTotal =
      typeof total === 'number' ? total : computedSubtotal + computedShipping;

    const newOrder = new Order({
      id: generatedId,
      userId: userId || null,
      customer,
      items,
      subtotal: computedSubtotal,
      shipping: computedShipping,
      total: computedTotal,
    });

    await newOrder.save();

    if (userId && saveAddressToAccount) {
      await User.findByIdAndUpdate(userId, {
        address: {
          street: customer.address || '',
          city: customer.city || '',
          province: customer.province || '',
          postalCode: customer.postalCode || '',
        },
      });
    }

    return response.status(201).json({
      success: true,
      message: 'Order placed successfully.',
      order: newOrder,
    });
  } catch (error) {
    return response.status(500).json({
      success: false,
      message: 'Unable to place order.',
      error: error.message,
    });
  }
});

// Update Order Status
router.put('/status/:orderId', async (request, response) => {
  try {
    const { status } = request.body;
    const order = await Order.findOneAndUpdate(
      { id: request.params.orderId.trim().toUpperCase() },
      { status },
      { new: true, runValidators: true }
    );

    if (!order) {
      return response.status(404).json({
        success: false,
        message: 'Order not found.',
      });
    }

    return response.status(200).json({
      success: true,
      message: 'Order status updated.',
      order,
    });
  } catch (error) {
    return response.status(500).json({
      success: false,
      message: 'Unable to update order status.',
      error: error.message,
    });
  }
});

// Cancel Order
router.put('/cancel/:orderId', async (request, response) => {
  try {
    const order = await Order.findOne({
      id: request.params.orderId.trim().toUpperCase(),
    });

    if (!order) {
      return response.status(404).json({
        success: false,
        message: 'Order not found.',
      });
    }

    if (order.status !== 'Order Placed') {
      return response.status(400).json({
        success: false,
        message: `Cannot cancel order in "${order.status}" status.`,
      });
    }

    order.status = 'Cancelled';
    await order.save();

    return response.status(200).json({
      success: true,
      message: 'Order cancelled successfully.',
      order,
    });
  } catch (error) {
    return response.status(500).json({
      success: false,
      message: 'Unable to cancel order.',
      error: error.message,
    });
  }
});

module.exports = router;
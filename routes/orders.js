// routes/orders.js
const router  = require('express').Router();
const Order   = require('../models/Order');
const Counter = require('../models/Counter');
const { protect }  = require('../middleware/auth');
const optionalAuth = require('../middleware/optionalAuth');

// Generates the next readable order ID — e.g. DCC000001
async function generateOrderId() {
  const seq = await Counter.next('order');
  return 'DCC' + String(seq).padStart(6, '0');
}

// POST /api/orders — place a new order (guests and logged-in users)
router.post('/', optionalAuth, async (req, res) => {
  try {
    const { items, total, address, phone, message, location, customerName } = req.body;
    if (!items?.length || !total || !address || !phone)
      return res.status(400).json({ message: 'items, total, address, phone required' });

    const orderId = await generateOrderId();

    const order = await Order.create({
      orderId,
      // Logged-in user → account phone; guest → the phone they typed at checkout
      userPhone:    req.user?.phone || phone.trim(),
      customerName: req.user?.fullName || customerName?.trim() || '',
      items,
      total,
      address:  address.trim(),
      phone:    phone.trim(),
      message:  message?.trim() || '',
      location: location?.lat && location?.lng
        ? { lat: location.lat, lng: location.lng }
        : { lat: null, lng: null },
    });
    res.status(201).json(order);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// GET /api/orders/by-phone?phone=07XXXXXXXX — Track Order page (no login needed)
// Matches the phone typed at checkout OR the account phone of a logged-in customer.
router.get('/by-phone', async (req, res) => {
  try {
    const phone = typeof req.query.phone === 'string' ? req.query.phone.trim() : '';
    if (!phone) return res.status(400).json({ message: 'phone is required' });

    const orders = await Order
      .find({ $or: [{ phone }, { userPhone: phone }] })
      .sort({ createdAt: -1 });
    res.json(orders);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// GET /api/orders/mine — logged-in user's own orders (requires auth)
router.get('/mine', protect, async (req, res) => {
  try {
    const orders = await Order
      .find({ userPhone: req.user.phone })
      .sort({ createdAt: -1 });
    res.json(orders);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

module.exports = router;
// routes/customRequests.js
const router        = require('express').Router();
const CustomRequest = require('../models/CustomRequest');
const { protect, adminOnly } = require('../middleware/auth');
const optionalAuth = require('../middleware/optionalAuth');

// POST /api/custom-requests — customer submits a list (guests and logged-in users)
router.post('/', optionalAuth, async (req, res) => {
  try {
    const { itemList, address, phone, location, customerName } = req.body;
    if (!itemList?.trim())
      return res.status(400).json({ message: 'Item list cannot be empty' });

    const contactPhone = (phone || req.user?.phone || '').trim();
    if (!contactPhone)
      return res.status(400).json({ message: 'Phone number is required' });

    const cr = await CustomRequest.create({
      userPhone:    req.user?.phone || contactPhone,
      customerName: req.user?.fullName || customerName?.trim() || '',
      itemList:     itemList.trim(),
      address:      address?.trim() || '',
      phone:        contactPhone,
      location:     location?.lat && location?.lng
        ? { lat: location.lat, lng: location.lng }
        : { lat: null, lng: null },
    });
    res.status(201).json(cr);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// GET /api/custom-requests/by-phone?phone=07XXXXXXXX — Track Order page (no login needed)
router.get('/by-phone', async (req, res) => {
  try {
    const phone = typeof req.query.phone === 'string' ? req.query.phone.trim() : '';
    if (!phone) return res.status(400).json({ message: 'phone is required' });

    const list = await CustomRequest
      .find({ $or: [{ phone }, { userPhone: phone }] })
      .sort({ createdAt: -1 });
    res.json(list);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// GET /api/custom-requests/mine — logged-in user's own requests
router.get('/mine', protect, async (req, res) => {
  try {
    const list = await CustomRequest
      .find({ userPhone: req.user.phone })
      .sort({ createdAt: -1 });
    res.json(list);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// GET /api/custom-requests — admin: all requests
router.get('/', protect, adminOnly, async (_req, res) => {
  try {
    const list = await CustomRequest.find().sort({ createdAt: -1 });
    res.json(list);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// PATCH /api/custom-requests/:id/status — admin: update status + msg
router.patch('/:id/status', protect, adminOnly, async (req, res) => {
  try {
    const { status, adminMsg } = req.body;
    const valid = ['pending', 'confirmed', 'rejected', 'complete'];
    if (!valid.includes(status))
      return res.status(400).json({ message: 'Invalid status' });
    const cr = await CustomRequest.findByIdAndUpdate(
      req.params.id,
      { status, adminMsg: adminMsg?.trim() || '' },
      { new: true }
    );
    if (!cr) return res.status(404).json({ message: 'Request not found' });
    res.json(cr);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

module.exports = router;
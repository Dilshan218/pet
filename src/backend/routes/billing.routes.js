const express = require('express');
const { authMiddleware } = require('../middleware/auth.middleware');
const { getAllBills, createBill, getBillItems, getDashboardStats } = require('../controllers/billing.controller');

const router = express.Router();
router.use(authMiddleware);
router.get('/', getAllBills);
router.get('/stats', getDashboardStats);
router.get('/:id/items', getBillItems);
router.post('/', createBill);

module.exports = router;

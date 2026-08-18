const express = require('express');
const { authMiddleware } = require('../middleware/auth.middleware');
const vaccinationController = require('../controllers/vaccination.controller');

const router = express.Router();
router.use(authMiddleware);
router.get('/', vaccinationController.list);
router.get('/pending', vaccinationController.searchPendingVaccinations);
router.post('/', vaccinationController.create);
router.post('/test-email', vaccinationController.testEmail);

module.exports = router;

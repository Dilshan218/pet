const express = require('express');
const { authMiddleware } = require('../middleware/auth.middleware');
const { getAll, create, update, remove } = require('../controllers/product.controller');

const router = express.Router();
router.use(authMiddleware);
router.get('/', getAll);
router.post('/', create);
router.put('/:id', update);
router.delete('/:id', remove);

module.exports = router;

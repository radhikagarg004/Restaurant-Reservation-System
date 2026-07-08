const express = require('express');
const { body } = require('express-validator');
const {
  getTables,
  createTable,
  updateTable,
  deleteTable,
} = require('../controllers/tableController');
const { protect, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { ROLES } = require('../config/constants');

const router = express.Router();

router.use(protect); // every table route requires a logged-in user

router.get('/', getTables);

router.post(
  '/',
  authorize(ROLES.ADMIN),
  [
    body('label').trim().notEmpty().withMessage('Table label is required'),
    body('capacity').isInt({ min: 1 }).withMessage('Capacity must be a positive integer'),
  ],
  validate,
  createTable
);

router.patch('/:id', authorize(ROLES.ADMIN), updateTable);
router.delete('/:id', authorize(ROLES.ADMIN), deleteTable);

module.exports = router;

const express = require('express');
const { body } = require('express-validator');
const {
  createReservation,
  getMyReservations,
  cancelMyReservation,
  getAllReservations,
  adminUpdateReservation,
  adminCancelReservation,
} = require('../controllers/reservationController');
const { protect, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { ROLES, TIME_SLOTS, RESERVATION_STATUS } = require('../config/constants');

const router = express.Router();

router.use(protect); // every reservation route requires a logged-in user

const reservationBodyRules = [
  body('tableId').isMongoId().withMessage('A valid table must be selected'),
  body('date')
    .matches(/^\d{4}-\d{2}-\d{2}$/)
    .withMessage('Date must be in YYYY-MM-DD format'),
  body('timeSlot').isIn(TIME_SLOTS).withMessage('Invalid time slot'),
  body('guests').isInt({ min: 1 }).withMessage('Guests must be a positive integer'),
];

// --- Customer routes ---
router.post('/', reservationBodyRules, validate, createReservation);
router.get('/mine', getMyReservations);
router.patch('/:id/cancel', cancelMyReservation);

// --- Admin routes ---
router.get('/', authorize(ROLES.ADMIN), getAllReservations);
router.patch(
  '/:id',
  authorize(ROLES.ADMIN),
  [
    body('tableId').optional().isMongoId(),
    body('date')
      .optional()
      .matches(/^\d{4}-\d{2}-\d{2}$/),
    body('timeSlot').optional().isIn(TIME_SLOTS),
    body('guests').optional().isInt({ min: 1 }),
    body('status').optional().isIn(Object.values(RESERVATION_STATUS)),
  ],
  validate,
  adminUpdateReservation
);
router.patch('/:id/cancel-admin', authorize(ROLES.ADMIN), adminCancelReservation);

module.exports = router;

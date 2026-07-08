const mongoose = require('mongoose');
const { TIME_SLOTS, RESERVATION_STATUS } = require('../config/constants');

const reservationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    table: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Table',
      required: true,
    },
    date: {
      // Stored as 'YYYY-MM-DD' string to avoid timezone drift when comparing dates.
      type: String,
      required: [true, 'Reservation date is required'],
      match: [/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format'],
    },
    timeSlot: {
      type: String,
      required: [true, 'Time slot is required'],
      enum: TIME_SLOTS,
    },
    guests: {
      type: Number,
      required: [true, 'Number of guests is required'],
      min: [1, 'There must be at least 1 guest'],
    },
    status: {
      type: String,
      enum: Object.values(RESERVATION_STATUS),
      default: RESERVATION_STATUS.CONFIRMED,
    },
  },
  { timestamps: true }
);

// Partial unique index: only one CONFIRMED reservation may occupy a given
// table/date/timeSlot combination at a time. Cancelled reservations are excluded
// from the constraint so a cancelled slot can be freely rebooked. This is a
// last-line-of-defense guard in addition to the application-level check in the
// controller, so a race condition can never create a double booking.
reservationSchema.index(
  { table: 1, date: 1, timeSlot: 1 },
  {
    unique: true,
    partialFilterExpression: { status: RESERVATION_STATUS.CONFIRMED },
  }
);

module.exports = mongoose.model('Reservation', reservationSchema);

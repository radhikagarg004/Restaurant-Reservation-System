const Reservation = require('../models/Reservation');
const Table = require('../models/Table');
const { RESERVATION_STATUS } = require('../config/constants');

const todayISO = () => new Date().toISOString().slice(0, 10);

// Shared helper: throws a friendly error if a table can't take this booking.
// Checked at the application level for a clear error message, and backed by a
// partial unique DB index (see models/Reservation.js) as the final guarantee
// against race conditions between two near-simultaneous requests.
const assertTableIsBookable = async ({ tableId, date, timeSlot, guests, excludeReservationId }) => {
  const table = await Table.findById(tableId);
  if (!table || !table.isActive) {
    const err = new Error('Selected table does not exist or is no longer active');
    err.statusCode = 404;
    throw err;
  }

  if (guests > table.capacity) {
    const err = new Error(
      `Table ${table.label} seats up to ${table.capacity} guests, which is fewer than the ${guests} requested`
    );
    err.statusCode = 400;
    throw err;
  }

  if (date < todayISO()) {
    const err = new Error('Reservation date cannot be in the past');
    err.statusCode = 400;
    throw err;
  }

  const conflictQuery = {
    table: tableId,
    date,
    timeSlot,
    status: RESERVATION_STATUS.CONFIRMED,
  };
  if (excludeReservationId) {
    conflictQuery._id = { $ne: excludeReservationId };
  }

  const conflict = await Reservation.findOne(conflictQuery);
  if (conflict) {
    const err = new Error(
      `Table ${table.label} is already booked for ${date} at ${timeSlot}. Please choose a different table or time slot.`
    );
    err.statusCode = 409;
    throw err;
  }

  return table;
};

// POST /api/reservations (customer)
const createReservation = async (req, res, next) => {
  try {
    const { tableId, date, timeSlot, guests } = req.body;

    await assertTableIsBookable({ tableId, date, timeSlot, guests });

    const reservation = await Reservation.create({
      user: req.user._id,
      table: tableId,
      date,
      timeSlot,
      guests,
    });

    const populated = await reservation.populate('table', 'label capacity');
    res.status(201).json({ reservation: populated });
  } catch (err) {
    next(err);
  }
};

// GET /api/reservations/mine (customer)
const getMyReservations = async (req, res, next) => {
  try {
    const reservations = await Reservation.find({ user: req.user._id })
      .populate('table', 'label capacity')
      .sort({ date: 1, timeSlot: 1 });
    res.status(200).json({ reservations });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/reservations/:id/cancel (customer - own reservation only)
const cancelMyReservation = async (req, res, next) => {
  try {
    const reservation = await Reservation.findById(req.params.id);
    if (!reservation) {
      return res.status(404).json({ message: 'Reservation not found' });
    }
    if (String(reservation.user) !== String(req.user._id)) {
      return res.status(403).json({ message: 'You can only cancel your own reservations' });
    }
    if (reservation.status === RESERVATION_STATUS.CANCELLED) {
      return res.status(400).json({ message: 'Reservation is already cancelled' });
    }

    reservation.status = RESERVATION_STATUS.CANCELLED;
    await reservation.save();
    res.status(200).json({ reservation });
  } catch (err) {
    next(err);
  }
};

// GET /api/reservations (admin) - supports ?date=YYYY-MM-DD and ?status=
const getAllReservations = async (req, res, next) => {
  try {
    const { date, status } = req.query;
    const filter = {};
    if (date) filter.date = date;
    if (status) filter.status = status;

    const reservations = await Reservation.find(filter)
      .populate('table', 'label capacity')
      .populate('user', 'name email')
      .sort({ date: 1, timeSlot: 1 });

    res.status(200).json({ reservations });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/reservations/:id (admin) - update table/date/timeSlot/guests/status
const adminUpdateReservation = async (req, res, next) => {
  try {
    const reservation = await Reservation.findById(req.params.id);
    if (!reservation) {
      return res.status(404).json({ message: 'Reservation not found' });
    }

    const {
      tableId = String(reservation.table),
      date = reservation.date,
      timeSlot = reservation.timeSlot,
      guests = reservation.guests,
      status,
    } = req.body;

    // Only re-run the conflict/capacity check if the booking's core details
    // are actually changing, and only while it stays confirmed.
    const willBeConfirmed = (status || reservation.status) === RESERVATION_STATUS.CONFIRMED;
    if (willBeConfirmed) {
      await assertTableIsBookable({
        tableId,
        date,
        timeSlot,
        guests,
        excludeReservationId: reservation._id,
      });
    }

    reservation.table = tableId;
    reservation.date = date;
    reservation.timeSlot = timeSlot;
    reservation.guests = guests;
    if (status) reservation.status = status;

    await reservation.save();
    const populated = await reservation.populate([
      { path: 'table', select: 'label capacity' },
      { path: 'user', select: 'name email' },
    ]);

    res.status(200).json({ reservation: populated });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/reservations/:id/cancel-admin (admin) - cancel any reservation
const adminCancelReservation = async (req, res, next) => {
  try {
    const reservation = await Reservation.findById(req.params.id);
    if (!reservation) {
      return res.status(404).json({ message: 'Reservation not found' });
    }
    reservation.status = RESERVATION_STATUS.CANCELLED;
    await reservation.save();
    res.status(200).json({ reservation });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  createReservation,
  getMyReservations,
  cancelMyReservation,
  getAllReservations,
  adminUpdateReservation,
  adminCancelReservation,
};

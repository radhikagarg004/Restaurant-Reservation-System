const Table = require('../models/Table');
const { TIME_SLOTS } = require('../config/constants');

// GET /api/tables
// Available to any authenticated user - customers need this list to build a
// reservation, admins need it to manage tables.
const getTables = async (req, res, next) => {
  try {
    const tables = await Table.find().sort({ label: 1 });
    res.status(200).json({ tables, timeSlots: TIME_SLOTS });
  } catch (err) {
    next(err);
  }
};

// POST /api/tables (admin only)
const createTable = async (req, res, next) => {
  try {
    const { label, capacity } = req.body;
    const table = await Table.create({ label, capacity });
    res.status(201).json({ table });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/tables/:id (admin only)
const updateTable = async (req, res, next) => {
  try {
    const { label, capacity, isActive } = req.body;
    const table = await Table.findById(req.params.id);
    if (!table) {
      return res.status(404).json({ message: 'Table not found' });
    }

    if (label !== undefined) table.label = label;
    if (capacity !== undefined) table.capacity = capacity;
    if (isActive !== undefined) table.isActive = isActive;

    await table.save();
    res.status(200).json({ table });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/tables/:id (admin only)
const deleteTable = async (req, res, next) => {
  try {
    const table = await Table.findById(req.params.id);
    if (!table) {
      return res.status(404).json({ message: 'Table not found' });
    }
    await table.deleteOne();
    res.status(200).json({ message: 'Table deleted' });
  } catch (err) {
    next(err);
  }
};

module.exports = { getTables, createTable, updateTable, deleteTable };

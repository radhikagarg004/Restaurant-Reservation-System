const { validationResult } = require('express-validator');

// Runs after express-validator check(...) chains. Collects any validation
// errors into a single, clean 400 response instead of letting bad data reach
// the controller.
const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      message: 'Validation failed',
      errors: errors.array().map((e) => ({ field: e.path, message: e.msg })),
    });
  }
  next();
};

module.exports = validate;

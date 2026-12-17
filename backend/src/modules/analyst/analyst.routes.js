const express = require('express');
const authenticate = require('../../middleware/authenticate');
const { authorizeRoles } = require('../../middleware/authorize');

const router = express.Router();

router.use(authenticate, authorizeRoles('ANALYST'));

router.get('/dashboard', (req, res) => {
  return res.status(200).json({
    success: true,
    message: 'Welcome to the Analyst Dashboard.',
    data: {
      role: req.user.role,
      userId: req.user.id,
      email: req.user.email,
      name: req.user.name,
      branchName: req.user.branchName,
    },
  });
});

module.exports = router;

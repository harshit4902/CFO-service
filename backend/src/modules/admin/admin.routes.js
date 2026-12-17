const express = require('express');
const adminController = require('./admin.controller');
const authenticate = require('../../middleware/authenticate');
const { authorizeRoles } = require('../../middleware/authorize');
const validate = require('../../middleware/validate');
const { createAnalystSchema, listAnalystsQuerySchema } = require('./admin.validation');

const router = express.Router();

router.use(authenticate, authorizeRoles('ADMIN'));

router.post('/analysts', validate(createAnalystSchema), adminController.createAnalyst);
router.get('/analysts', validate(listAnalystsQuerySchema, 'query'), adminController.listAnalysts);
router.get('/dashboard', adminController.dashboard);

module.exports = router;

const analystManagementService = require('./analyst-management.service');

async function createAnalyst(req, res, next) {
  try {
    const analyst = await analystManagementService.createAnalyst({
      name: req.body.name,
      email: req.body.email,
      branchName: req.body.branchName,
      adminId: req.user.id,
    });

    return res.status(201).json({
      success: true,
      message: 'Analyst account created. Activation email sent.',
      data: analyst,
    });
  } catch (err) {
    return next(err);
  }
}

async function listAnalysts(req, res, next) {
  try {
    const { analysts, pagination } = await analystManagementService.listAnalysts(req.query);
    return res.status(200).json({
      success: true,
      data: analysts,
      pagination,
    });
  } catch (err) {
    return next(err);
  }
}

async function dashboard(req, res) {
  return res.status(200).json({
    success: true,
    message: 'Welcome to the Admin Dashboard.',
    data: {
      role: req.user.role,
      userId: req.user.id,
      email: req.user.email,
    },
  });
}

module.exports = {
  createAnalyst,
  listAnalysts,
  dashboard,
};

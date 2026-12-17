const { z } = require('zod');

const ALLOWED_ANALYST_DOMAIN = 'bazaarmoney.com';

const createAnalystSchema = z.object({
  name: z
    .string({ required_error: 'Analyst name is required.' })
    .trim()
    .min(2, 'Analyst name must be at least 2 characters.')
    .max(100, 'Analyst name must not exceed 100 characters.'),
  email: z
    .string({ required_error: 'Analyst email is required.' })
    .trim()
    .toLowerCase()
    .email('Invalid email address.'),
    // TODO: Re-enable @bazaarmoney.com domain restriction when requested:
    // .refine((val) => {
    //   const parts = val.split('@');
    //   return parts.length === 2 && parts[1] === ALLOWED_ANALYST_DOMAIN;
    // }, `Analyst email must belong to the @${ALLOWED_ANALYST_DOMAIN} domain.`),
  branchName: z
    .string({ required_error: 'Branch name is required.' })
    .trim()
    .min(2, 'Branch name must be at least 2 characters.')
    .max(150, 'Branch name must not exceed 150 characters.'),
});

const listAnalystsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

module.exports = {
  createAnalystSchema,
  listAnalystsQuerySchema,
};

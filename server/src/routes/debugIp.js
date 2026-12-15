import { Router } from 'express';

// TEMPORARY, for checking TRUST_PROXY. It is only mounted when the environment
// variable DEBUG_IP=1 is set. Turn it off again (delete the variable) afterwards.
const router = Router();

router.get('/', (req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json({
    ip: req.ip,
    forwardedFor: req.headers['x-forwarded-for'] ?? null,
    trustProxy: req.app.get('trust proxy'),
  });
});

export default router;

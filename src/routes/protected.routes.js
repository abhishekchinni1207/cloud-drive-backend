import express from 'express';
import { requireAuth } from '../middleware/auth.middleware.js';

const router = express.Router();

/**
 * Protected test route
 */
router.get('/me', requireAuth, (req, res) => {
  res.json({
    message: 'You are authenticated 🎉',
    user: req.user,
  });
});

export default router;

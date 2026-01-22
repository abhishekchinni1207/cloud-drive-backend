import express from 'express';
import crypto from 'crypto';
import { supabase } from '../config/supabase.js';
import { requireAuth } from '../middleware/auth.middleware.js';

const router = express.Router();

/**
 * SHARE FILE OR FOLDER
 * POST /api/shares
 */
router.post('/', requireAuth, async (req, res) => {
  const { resourceType, resourceId, sharedWith, role } = req.body;

  if (!resourceType || !resourceId || !sharedWith || !role) {
    return res.status(400).json({ error: 'Missing fields' });
  }

  const { data, error } = await supabase
    .from('shares')
    .insert({
      resource_type: resourceType,
      resource_id: resourceId,
      shared_with: sharedWith,
      role,
      owner_id: req.user.id,
    })
    .select()
    .single();

  if (error) return res.status(400).json({ error: error.message });

  res.status(201).json({ share: data });
});

/**
 * LIST SHARES FOR A RESOURCE
 * GET /api/shares/:resourceType/:resourceId
 */
router.get('/:resourceType/:resourceId', requireAuth, async (req, res) => {
  const { resourceType, resourceId } = req.params;

  const { data, error } = await supabase
    .from('shares')
    .select('*')
    .eq('resource_type', resourceType)
    .eq('resource_id', resourceId);

  if (error) return res.status(400).json({ error: error.message });

  res.json({ shares: data });
});

/**
 * REVOKE ACCESS
 * DELETE /api/shares/:id
 */
router.delete('/:id', requireAuth, async (req, res) => {
  const { error } = await supabase
    .from('shares')
    .delete()
    .eq('id', req.params.id)
    .eq('owner_id', req.user.id);

  if (error) return res.status(400).json({ error: error.message });

  res.json({ message: 'Access revoked' });
});



/**
 * CREATE PUBLIC LINK
 */
router.post('/public-link', requireAuth, async (req, res) => {
  const { resourceType, resourceId } = req.body;

  const token = crypto.randomBytes(32).toString('hex');

  const { data, error } = await supabase
    .from('public_links')
    .insert({
      resource_type: resourceType,
      resource_id: resourceId,
      token,
    })
    .select()
    .single();

  if (error) return res.status(400).json({ error: error.message });

  res.json({
    link: `http://localhost:8080/api/public/${token}`,
  });
});


export default router;

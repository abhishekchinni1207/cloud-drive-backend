import express from 'express';
import { supabase } from '../config/supabase.js';

const router = express.Router();

router.get('/:token', async (req, res) => {
  const { token } = req.params;

  const { data, error } = await supabase
    .from('public_links')
    .select('*')
    .eq('token', token)
    .single();

  if (error) return res.status(404).json({ error: 'Invalid link' });

  res.json({ resource: data });
});

export default router;

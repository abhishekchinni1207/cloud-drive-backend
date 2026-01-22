import express from 'express';
import { supabase } from '../config/supabase.js';
import { requireAuth } from '../middleware/auth.middleware.js';

const router = express.Router();

/**
 * GET /api/recent
 */
router.get('/', requireAuth, async (req, res) => {
  try {
    const userId = req.user.id;

    const { data: files, error: filesError } = await supabase
      .from('files')
      .select('id, name, mime_type, storage_path, created_at')
      .eq('owner_id', userId)
      .eq('is_deleted', false)
      .order('created_at', { ascending: false })
      .limit(10);

    const { data: folders, error: foldersError } = await supabase
      .from('folders')
      .select('id, name, created_at')
      .eq('owner_id', userId)
      .eq('is_deleted', false)
      .order('created_at', { ascending: false })
      .limit(10);

    if (filesError || foldersError) {
      console.error('RECENT ERROR:', filesError || foldersError);
      return res.status(500).json({ error: 'Failed to load recent items' });
    }

    res.json({
      files: files ?? [],
      folders: folders ?? [],
    });
  } catch (err) {
    console.error('RECENT ROUTE ERROR:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

export default router;

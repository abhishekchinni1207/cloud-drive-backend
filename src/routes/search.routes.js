import express from 'express';
import { supabase } from '../config/supabase.js';
import { requireAuth } from '../middleware/auth.middleware.js';

const router = express.Router();

/**
 * 🔍 GLOBAL SEARCH
 * GET /api/search?q=
 */
router.get('/', requireAuth, async (req, res) => {
  const userId = req.user.id;
  const query = req.query.q;

  if (!query || query.trim() === '') {
    return res.json({ files: [], folders: [] });
  }

  // FILES
  const { data: files, error: filesError } = await supabase
    .from('files')
    .select('id, name, folder_id')
    .eq('owner_id', userId)
    .eq('is_deleted', false)
    .ilike('name', `%${query}%`)
    .limit(20);

  // FOLDERS
  const { data: folders, error: foldersError } = await supabase
    .from('folders')
    .select('id, name, parent_id')
    .eq('owner_id', userId)
    .eq('is_deleted', false)
    .ilike('name', `%${query}%`)
    .limit(20);

  if (filesError || foldersError) {
    return res.status(500).json({ error: 'Search failed' });
  }

  res.json({
    files: files ?? [],
    folders: folders ?? [],
  });
});

export default router;

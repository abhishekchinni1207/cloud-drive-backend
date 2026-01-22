import express from 'express';
import { supabase } from '../config/supabase.js';
import { requireAuth } from '../middleware/auth.middleware.js';

const router = express.Router();

/**
 * ⭐ STAR FILE / FOLDER (IDEMPOTENT)
 */
router.post('/', requireAuth, async (req, res) => {
  const { resourceType, resourceId } = req.body;

  // Check if already starred
  const { data: existing } = await supabase
    .from('stars')
    .select('id')
    .eq('user_id', req.user.id)
    .eq('resource_type', resourceType)
    .eq('resource_id', resourceId)
    .single();

  if (existing) {
    return res.json({ message: 'Already starred' });
  }

  const { error } = await supabase.from('stars').insert({
    user_id: req.user.id,
    resource_type: resourceType,
    resource_id: resourceId,
  });

  if (error) {
    return res.status(400).json({ error: error.message });
  }

  res.json({ message: 'Starred successfully' });
});


/**
 * ☆ UNSTAR FILE / FOLDER
 * (use query params, not body)
 */
router.delete('/', requireAuth, async (req, res) => {
  const { resourceType, resourceId } = req.query;
  const userId = req.user.id;

  if (!resourceType || !resourceId) {
    return res.status(400).json({ error: 'Missing fields' });
  }

  const { error } = await supabase
    .from('stars')
    .delete()
    .eq('user_id', userId)
    .eq('resource_type', resourceType)
    .eq('resource_id', resourceId);

  if (error) {
    return res.status(500).json({ error: error.message });
  }

  res.json({ starred: false });
});

/**
 * LIST STARRED ITEMS (with names)
 */
router.get('/', requireAuth, async (req, res) => {
  const userId = req.user.id;

  // Get all stars
  const { data: stars, error } = await supabase
    .from('stars')
    .select('*')
    .eq('user_id', userId);

  if (error) {
    return res.status(400).json({ error: error.message });
  }

  const fileIds = stars
    .filter(s => s.resource_type === 'file')
    .map(s => s.resource_id);

  const folderIds = stars
    .filter(s => s.resource_type === 'folder')
    .map(s => s.resource_id);

  // Fetch files
  const { data: files } = fileIds.length
    ? await supabase
        .from('files')
        .select('id, name, folder_id')
        .in('id', fileIds)
    : { data: [] };

  // Fetch folders
  const { data: folders } = folderIds.length
    ? await supabase
        .from('folders')
        .select('id, name, parent_id')
        .in('id', folderIds)
    : { data: [] };

  res.json({
    files,
    folders,
  });
});


export default router;

import express from 'express';
import { supabase } from '../config/supabase.js';
import { requireAuth } from '../middleware/auth.middleware.js';

const router = express.Router();

/**
 * LIST TRASH
 * GET /api/trash
 */
router.get('/', requireAuth, async (req, res) => {
  const userId = req.user.id;

  const { data: files } = await supabase
    .from('files')
    .select('*')
    .eq('owner_id', userId)
    .eq('is_deleted', true);

  const { data: folders } = await supabase
    .from('folders')
    .select('*')
    .eq('owner_id', userId)
    .eq('is_deleted', true);

  res.json({ files, folders });
});


/**
 * RESTORE FILE OR FOLDER
 * POST /api/trash/restore
 */
router.post('/restore', requireAuth, async (req, res) => {
  const { resourceType, resourceId } = req.body;

  if (!resourceType || !resourceId) {
    return res.status(400).json({ error: 'Missing fields' });
  }

  const table = resourceType === 'file' ? 'files' : 'folders';

  const { error } = await supabase
    .from(table)
    .update({
      is_deleted: false,
      deleted_at: null,
    })
    .eq('id', resourceId)
    .eq('owner_id', req.user.id);

  if (error) return res.status(400).json({ error: error.message });

  res.json({ message: 'Restored successfully' });
});


/**
 * PERMANENT DELETE
 * DELETE /api/trash/:resourceType/:id
 */
router.delete('/:resourceType/:id', requireAuth, async (req, res) => {
  const { resourceType, id } = req.params;

  if (resourceType === 'file') {
    // 1️⃣ Get file
    const { data: file } = await supabase
      .from('files')
      .select('*')
      .eq('id', id)
      .eq('owner_id', req.user.id)
      .single();

    if (!file) return res.status(404).json({ error: 'File not found' });

    // 2️⃣ Delete from storage
const { error: storageError } = await supabase.storage
  .from('drive-files')
  .remove([file.storage_path]);

if (storageError) {
  return res.status(500).json({ error: storageError.message });
}


    // 3️⃣ Delete DB row
    await supabase.from('files').delete().eq('id', id).eq('owner_id', req.user.id);
  }

  if (resourceType === 'folder') {
    await supabase.from('folders').delete().eq('id', id).eq('owner_id', req.user.id);
  }

  res.json({ message: 'Permanently deleted' });
});

export default router;
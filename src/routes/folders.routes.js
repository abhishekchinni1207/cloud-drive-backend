import express from 'express';
import { supabase } from '../config/supabase.js';
import { requireAuth } from '../middleware/auth.middleware.js';

const router = express.Router();


router.get('/path/:id', requireAuth, async (req, res) => {
  const ownerId = req.user.id;
  let currentId = req.params.id;
  const path = [];

  while (currentId) {
    const { data, error } = await supabase
      .from('folders')
      .select('id, name, parent_id')
      .eq('id', currentId)
      .eq('owner_id', ownerId)
      .single();

    if (error || !data) break;

    path.unshift({ id: data.id, name: data.name });
    currentId = data.parent_id;
  }

  res.json(path);
});


/**
 * 📁 CREATE FOLDER
 */
router.post('/', requireAuth, async (req, res) => {
  const { name, parentId = null } = req.body;

  if (!name) {
    return res.status(400).json({ error: 'Folder name is required' });
  }

  const { data, error } = await supabase
    .from('folders')
    .insert({
      name,
      parent_id: parentId,
      owner_id: req.user.id,
      is_deleted: false,
    })
    .select()
    .single();

  if (error) {
    return res.status(400).json({ error: error.message });
  }

  res.status(201).json({ folder: data });
});

/**
 * 📂 LIST FOLDER CONTENTS
 */
router.get('/:id', requireAuth, async (req, res) => {
  const isRoot = req.params.id === 'root';
  const ownerId = req.user.id;

  const foldersQuery = isRoot
    ? supabase
        .from('folders')
        .select('*')
        .eq('owner_id', ownerId)
        .is('parent_id', null)
        .eq('is_deleted', false)
    : supabase
        .from('folders')
        .select('*')
        .eq('owner_id', ownerId)
        .eq('parent_id', req.params.id)
        .eq('is_deleted', false);

  const filesQuery = isRoot
    ? supabase
        .from('files')
        .select('*')
        .eq('owner_id', ownerId)
        .is('folder_id', null)
        .eq('is_deleted', false)
    : supabase
        .from('files')
        .select('*')
        .eq('owner_id', ownerId)
        .eq('folder_id', req.params.id)
        .eq('is_deleted', false);

  const [{ data: folders }, { data: files }] = await Promise.all([
    foldersQuery,
    filesQuery,
  ]);

  res.json({
    folders: folders ?? [],
    files: files ?? [],
  });
});

/**
 * ✏️ RENAME / MOVE FOLDER
 */
router.patch('/:id', requireAuth, async (req, res) => {
  const { name, parentId } = req.body;

  const update = {};

  if (typeof name === 'string') {
    update.name = name;
  }

  if (parentId !== undefined) {
    update.parent_id = parentId;
  }

  if (Object.keys(update).length === 0) {
    return res.status(400).json({ error: 'No fields to update' });
  }

  const { error } = await supabase
    .from('folders')
    .update(update)
    .eq('id', req.params.id)
    .eq('owner_id', req.user.id);

  if (error) {
    return res.status(400).json({ error: error.message });
  }

  res.json({ message: 'Folder updated' });
});

/**
 * 🗑 MOVE FOLDER TO TRASH
 */
router.delete('/:id', requireAuth, async (req, res) => {
  const { error } = await supabase
    .from('folders')
    .update({
      is_deleted: true,
      deleted_at: new Date().toISOString(),
    })
    .eq('id', req.params.id)
    .eq('owner_id', req.user.id);

  if (error) {
    return res.status(400).json({ error: error.message });
  }

  res.json({ message: 'Folder moved to trash' });
});

export default router;

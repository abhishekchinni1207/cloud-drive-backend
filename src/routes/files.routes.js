import express from 'express';
import { supabase } from '../config/supabase.js';
import { requireAuth } from '../middleware/auth.middleware.js';
import multer from 'multer';

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage() });

/* ======================================================
   PREVIEW (SIGNED URL)
====================================================== */
router.get('/:id/preview', requireAuth, async (req, res) => {
  const { id } = req.params;
  const userId = req.user.id;

  const { data: file, error } = await supabase
    .from('files')
    .select('id, name, mime_type, storage_path')
    .eq('id', id)
    .eq('owner_id', userId)
    .single();

  if (error || !file) {
    return res.status(404).json({ error: 'File not found' });
  }

  const { data, error: signError } = await supabase.storage
    .from('drive-files')
    .createSignedUrl(file.storage_path, 600);

  if (signError) {
    return res.status(500).json({ error: signError.message });
  }

  res.json({
    url: data.signedUrl,
    mime_type: file.mime_type,
  });
});


// 🔥 DOWNLOAD SECOND
router.get('/:id/download', requireAuth, async (req, res) => {
  const { id } = req.params;
  const userId = req.user.id;

  const { data: file, error } = await supabase
    .from('files')
    .select('storage_path')
    .eq('id', id)
    .eq('owner_id', userId)
    .single();

  if (error || !file) {
    return res.status(404).json({ error: 'File not found' });
  }

  const { data, error: signError } = await supabase.storage
    .from('drive-files')
    .createSignedUrl(file.storage_path, 300);

  if (signError) {
    return res.status(500).json({ error: signError.message });
  }

  res.json({ url: data.signedUrl });
});

/* ======================================================
   UPLOAD
====================================================== */
router.post('/upload', requireAuth, upload.single('file'), async (req, res) => {
  const file = req.file;
  const { folderId = null } = req.body;
  const userId = req.user.id;

  if (!file) {
    return res.status(400).json({ error: 'No file uploaded' });
  }

  const safeFileName = file.originalname
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9._-]/g, '_');

  const storagePath = `${userId}/${Date.now()}-${safeFileName}`;

  const { error: storageError } = await supabase.storage
    .from('drive-files')
    .upload(storagePath, file.buffer, {
      contentType: file.mimetype,
    });

  if (storageError) {
    return res.status(500).json({ error: storageError.message });
  }

  const { data, error } = await supabase
    .from('files')
    .insert({
      name: file.originalname,
      owner_id: userId,
      folder_id: folderId,
      size_bytes: file.size,
      mime_type: file.mimetype,
      storage_path: storagePath,
      is_deleted: false,
    })
    .select()
    .single();

  if (error) {
    return res.status(500).json({ error: error.message });
  }

  res.status(201).json(data);
});

/* ======================================================
   UPDATE FILE (rename / move)
====================================================== */
router.patch('/:id', requireAuth, async (req, res) => {
  const { name, folderId } = req.body;
  const update = {};

  if (typeof name === 'string') update.name = name;
  if (folderId !== undefined) update.folder_id = folderId;

  if (!Object.keys(update).length) {
    return res.status(400).json({ error: 'Nothing to update' });
  }

  const { error } = await supabase
    .from('files')
    .update(update)
    .eq('id', req.params.id)
    .eq('owner_id', req.user.id);

  if (error) {
    return res.status(400).json({ error: error.message });
  }

  res.json({ message: 'File updated' });
});

/* ======================================================
   MOVE FILE TO TRASH
====================================================== */
router.delete('/:id', requireAuth, async (req, res) => {
  const { error } = await supabase
    .from('files')
    .update({
      is_deleted: true,
      deleted_at: new Date().toISOString(),
    })
    .eq('id', req.params.id)
    .eq('owner_id', req.user.id);

  if (error) return res.status(400).json({ error: error.message });

  res.json({ message: 'File moved to trash' });
});

export default router;

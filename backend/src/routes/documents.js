import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { db } from '../sqlite.js';
import jwt from 'jsonwebtoken';
const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'dev_secret';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const uploadDir = path.join(__dirname, '..', '..', 'uploads');
if(!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive:true });

const storage = multer.diskStorage({
  destination: (req,file,cb) => cb(null, uploadDir),
  filename: (req,file,cb) => cb(null, Date.now() + '-' + file.originalname)
});
const upload = multer({ storage });

function authMiddleware(req,res,next){
  const auth = req.headers.authorization||''; const token = auth.startsWith('Bearer ')?auth.slice(7):null;
  if(!token) return res.status(401).json({error:'Missing token'});
  try{ req.user = jwt.verify(token, JWT_SECRET); next(); }catch(e){ return res.status(401).json({error:'Invalid token'}); }
}

router.use(authMiddleware);

router.get('/', async (req,res)=>{
  const rows = await db.all('SELECT * FROM documents WHERE user_id = ? ORDER BY created_at DESC', [req.user.id]);
  res.json(rows);
});

router.post('/upload', upload.single('file'), async (req,res)=>{
  const f = req.file;
  if(!f) return res.status(400).json({ error:'No file' });
  const rel = `/uploads/${f.filename}`;
  const r = await db.run('INSERT INTO documents (user_id,filename,url,mimetype,size) VALUES (?,?,?,?,?)', [req.user.id, f.originalname, rel, f.mimetype, f.size]);
  res.json({ id: r.lastID, filename: f.originalname, url: rel });
});

router.delete('/:id', async (req,res)=>{
  const row = await db.get('SELECT * FROM documents WHERE id=? AND user_id=?', [req.params.id, req.user.id]);
  if(!row) return res.status(404).json({ error:'Not found' });
  const abs = path.join(__dirname, '..', '..', row.url);
  try{ if(fs.existsSync(abs)) fs.unlinkSync(abs); }catch(e){};
  await db.run('DELETE FROM documents WHERE id=? AND user_id=?', [req.params.id, req.user.id]);
  res.json({ ok:true });
});

export default router;

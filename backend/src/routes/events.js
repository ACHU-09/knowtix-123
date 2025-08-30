import express from 'express';
import { db } from '../sqlite.js';
import jwt from 'jsonwebtoken';
const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'dev_secret';

function authMiddleware(req,res,next){
  const auth = req.headers.authorization||''; const token = auth.startsWith('Bearer ')?auth.slice(7):null;
  if(!token) return res.status(401).json({error:'Missing token'});
  try{ req.user = jwt.verify(token, JWT_SECRET); next(); }catch(e){ return res.status(401).json({error:'Invalid token'}); }
}

router.use(authMiddleware);

router.get('/', async (req,res)=>{
  const rows = await db.all('SELECT * FROM events WHERE user_id = ? ORDER BY start_time ASC', [req.user.id]);
  res.json(rows);
});

router.post('/', async (req,res)=>{
  const { title, start_time, end_time, description } = req.body;
  const r = await db.run('INSERT INTO events (user_id,title,start_time,end_time,description) VALUES (?,?,?,?,?)', [req.user.id, title||'', start_time||null, end_time||null, description||'']);
  res.json({ id: r.lastID, title, start_time, end_time, description });
});

router.delete('/:id', async (req,res)=>{
  await db.run('DELETE FROM events WHERE id=? AND user_id=?', [req.params.id, req.user.id]);
  res.json({ ok:true });
});

export default router;

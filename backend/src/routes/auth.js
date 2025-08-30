import express from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { db } from '../sqlite.js';
const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'dev_secret';

router.post('/register', async (req,res)=>{
  const { username, email, password } = req.body;
  if(!username||!email||!password) return res.status(400).json({error:'Missing fields'});
  const existing = await db.get('SELECT id FROM users WHERE email = ?', [email]);
  if (existing) return res.status(409).json({error:'User already exists'});
  const hash = await bcrypt.hash(password, 10);
  const r = await db.run('INSERT INTO users (username,email,password) VALUES (?,?,?)', [username,email,hash]);
  res.json({ message:'Registered', user:{ id: r.lastID, username, email } });
});

router.post('/login', async (req,res)=>{
  const { email, password } = req.body;
  if(!email||!password) return res.status(400).json({error:'Missing fields'});
  const user = await db.get('SELECT * FROM users WHERE email = ?', [email]);
  if(!user) return res.status(401).json({error:'Invalid user'});
  const ok = await bcrypt.compare(password, user.password);
  if(!ok) return res.status(401).json({error:'Invalid credentials'});
  const token = jwt.sign({ id: user.id, username: user.username, email: user.email }, JWT_SECRET, { expiresIn:'7d' });
  res.json({ message:'Login successful', token, user:{ id:user.id, username:user.username, email:user.email } });
});

router.get('/me', async (req,res)=>{
  const auth = req.headers.authorization || ''; const token = auth.startsWith('Bearer ')?auth.slice(7):null;
  if(!token) return res.status(401).json({error:'Missing token'});
  try{
    const payload = jwt.verify(token, JWT_SECRET);
    const user = await db.get('SELECT id,username,email FROM users WHERE id=?', [payload.id]);
    res.json(user);
  }catch(e){ res.status(401).json({error:'Invalid token'}); }
});

export default router;

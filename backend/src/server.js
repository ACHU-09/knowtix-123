import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import authRoutes from './routes/auth.js';
import notesRoutes from './routes/notes.js';
import eventsRoutes from './routes/events.js';
import docsRoutes from './routes/documents.js';
import aiRoutes from './routes/ai.js';
import { initDB } from './sqlite.js';
dotenv.config();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(cors());
app.use(express.json({limit:'10mb'}));
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));

await initDB(); // initialize sqlite and tables

app.use('/api/auth', authRoutes);
app.use('/api/notes', notesRoutes);
app.use('/api/events', eventsRoutes);
app.use('/api/documents', docsRoutes);
app.use('/api/ai', aiRoutes);

app.get('/', (req,res)=> res.json({ok:true, service:'Knowtix API'}));

const PORT = process.env.PORT || 5000;
app.listen(PORT, ()=> console.log('Knowtix backend listening on', PORT));

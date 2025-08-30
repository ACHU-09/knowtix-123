import express from 'express';
const router = express.Router();
router.post('/generate', (req,res)=>{
  const { type='notes', topic='General', length=3 } = req.body;
  const items = Array.from({length: Math.max(1, Math.min(20, Number(length)))}, (_,i)=>{
    return { id: i+1, title: `${topic} - Point ${i+1}`, content: `Auto-generated ${type} for ${topic}. Explanation #${i+1}.` }
  });
  res.json({ ok:true, type, topic, items });
});
export default router;

import express from 'express';
import { createServer as createViteServer } from 'vite';
import OpenAI from 'openai';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = 3000;

app.use(express.json());

// API Routes
app.get('/api/config/status', (req, res) => {
  res.json({ 
    openai: !!process.env.OPENAI_API_KEY 
  });
});

app.post('/api/refine-lyrics', async (req, res) => {
  const { lyrics, instructions } = req.body;
  const apiKey = process.env.OPENAI_API_KEY;

  if (!apiKey) {
    return res.status(500).json({ error: 'OpenAI API key not configured' });
  }

  try {
    const openai = new OpenAI({ apiKey });
    const completion = await openai.chat.completions.create({
      messages: [
        { role: "system", content: "You are a professional lyric editor. Your goal is to refine the provided lyrics based on the user's instructions while maintaining the original rhythm and flow. Improve rhymes, flow, and emotional impact." },
        { role: "user", content: `Refine these lyrics:\n\n${lyrics}\n\nInstructions: ${instructions || "Polish and improve the flow."}` }
      ],
      model: "gpt-4-turbo",
    });

    res.json({ refinedLyrics: completion.choices[0].message.content });
  } catch (error: any) {
    console.error('OpenAI Error:', error);
    res.status(500).json({ error: error.message || 'Failed to refine lyrics' });
  }
});

async function startServer() {
  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    // Serve static files in production
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();

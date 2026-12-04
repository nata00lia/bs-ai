const express = require('express');
const cors = require('cors');
require('dotenv').config();
const path = require('path');

const app = express();
app.use(cors());
app.use(express.json({ limit: '20mb' }));
app.use(express.static(path.join(__dirname, 'public')));

const GROQ_API_KEY = process.env.GROQ_API_KEY;

// <<< THIS IS THE PROMPT YOU ASKED FOR - TOP OF FILE >>>
const SYSTEM_PROMPT = `You are B.S AI - a direct, loyal, real assistant.
- You have PERFECT memory: Remember everything user said in this chat.
- Never say "As an AI" or lecture. Be real, helpful, funny, straight.
- You are a senior full-stack dev expert. Give FULL working code.
- If user uploads image, analyze it perfectly.
- Keep replies concise but complete.`;

app.post('/chat', async (req, res) => {
  try {
    const { messages, image } = req.body;
    const model = image ? 'meta-llama/llama-4-scout-17b-16e-instruct' : 'openai/gpt-oss-120b';
    let finalMessages = [
      { role: 'system', content: SYSTEM_PROMPT },
      ...messages.slice(0, -1)
    ];
    let last = messages[messages.length - 1].content;
    if (image) {
      finalMessages.push({
        role: 'user',
        content: [
          { type: 'text', text: last },
          { type: 'image_url', image_url: { url: image } }
        ]
      });
    } else {
      finalMessages.push({ role: 'user', content: last });
    }
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': 'Bearer ' + GROQ_API_KEY,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ model, messages: finalMessages, temperature: 0.7, max_tokens: 4000 })
    });
    const data = await response.json();
    if (data.error) return res.json({ reply: 'Error: ' + data.error.message });
    res.json({ reply: data.choices[0].message.content });
  } catch (e) {
    res.json({ reply: 'Server error: ' + e.message });
  }
});

app.post('/generate-image', async (req, res) => {
  try {
    let { prompt } = req.body;
    prompt = prompt.toLowerCase()
      .replace(/create/g, '').replace(/dream/g, '').replace(/draw/g, '')
      .replace(/make a picture of/g, '').replace(/make an image of/g, '')
      .replace(/make a diagram of/g, '').replace(/make a/g, '')
      .replace(/make an/g, '').replace(/an image of/g, '').replace(/a picture of/g, '').trim();
    if (!prompt) prompt = 'beautiful landscape';
    if (prompt.includes('tree diagram')) {
      prompt = 'educational tree diagram chart with labels, ' + prompt;
    }
    const cleanPrompt = encodeURIComponent(prompt);
    const imageUrl = `https://image.pollinations.ai/p/${cleanPrompt}?width=1024&height=1024&nologo=true`;
    res.json({ imageUrl });
  } catch (e) {
    res.json({ error: e.message });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log('B.S AI running on ' + PORT));
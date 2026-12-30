/* Tiny local server, no packages needed. Run: npm start
   Optional: put OPENAI_API_KEY=... in a file called .env to get ChatGPT answers inside the Content studio. */
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os');
const root = __dirname, env = { ...process.env };
try { fs.readFileSync(path.join(root, '.env'), 'utf8').split(/\r?\n/).forEach(l => { const m = l.match(/^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/); if (m) env[m[1]] ??= m[2]; }); } catch {}
const lan = process.argv.includes('--lan'), port = +env.PORT || 5173;
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.json': 'application/json' };
const send = (res, code, body, type = 'application/json') => { res.writeHead(code, { 'content-type': type, 'cache-control': 'no-cache' }); res.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body)); };

async function ai(req, res) {
  if (req.method === 'GET') return send(res, 200, { ready: !!env.OPENAI_API_KEY });
  const site = req.headers['sec-fetch-site']; if (site && site !== 'same-origin') return send(res, 403, { error: 'Requests must come from the planner.' });
  if (!env.OPENAI_API_KEY) return send(res, 400, { error: 'No OPENAI_API_KEY in .env' });
  let raw = ''; for await (const c of req) { raw += c; if (raw.length > 20000) return send(res, 413, { error: 'That request is too long.' }); }
  try {
    const { prompt } = JSON.parse(raw);
    const r = await fetch('https://api.openai.com/v1/chat/completions', { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${env.OPENAI_API_KEY}` }, body: JSON.stringify({ model: env.OPENAI_MODEL || 'gpt-4o-mini', messages: [{ role: 'user', content: String(prompt) }] }) });
    const j = await r.json(); if (!r.ok) return send(res, 502, { error: j.error?.message || 'OpenAI did not answer.' });
    send(res, 200, { text: j.choices[0].message.content });
  } catch (e) { send(res, 502, { error: 'OpenAI could not be reached.' }); }
}
http.createServer((req, res) => {
  let p; try { p = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { return send(res, 400, 'Bad request', 'text/plain'); }
  if (p === '/api/ai') return ai(req, res);
  const file = path.join(root, p === '/' ? 'index.html' : p), rel = path.relative(root, file);
  if (rel.startsWith('..') || path.isAbsolute(rel) || rel.split(path.sep).some(s => s.startsWith('.')) || !types[path.extname(file)]) return send(res, 404, 'Not found', 'text/plain');
  fs.readFile(file, (e, b) => e ? send(res, 404, 'Not found', 'text/plain') : send(res, 200, b, types[path.extname(file)]));
}).listen(port, lan ? '0.0.0.0' : '127.0.0.1', () => {
  console.log(`\n  RayHan is open at http://localhost:${port}\n`);
  if (lan) Object.values(os.networkInterfaces()).flat().filter(i => i.family === 'IPv4' && !i.internal).forEach(i => console.log(`  On your iPad or iPhone (same Wi-Fi): http://${i.address}:${port}`));
});

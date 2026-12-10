// Back end (Node.js, no dependencies). Run with: node server.js
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 3000;

const destinations = [
  { id: 'istanbul', name: 'Istanbul', country: 'Turkey', price: 620, days: 5, season: 'April to June and September to November', blurb: 'Bazaars, mosques and ferries across the Bosphorus.', colors: ['#1d4e6b', '#e0a458'] },
  { id: 'paris', name: 'Paris', country: 'France', price: 780, days: 4, season: 'April to June and September', blurb: 'Museums, cafes and long walks along the Seine.', colors: ['#34456b', '#c9a0b4'] },
  { id: 'rome', name: 'Rome', country: 'Italy', price: 700, days: 5, season: 'April to May and September to October', blurb: 'Ancient ruins, piazzas and the best pasta of your life.', colors: ['#7a3b2e', '#e8b86d'] },
  { id: 'dubai', name: 'Dubai', country: 'United Arab Emirates', price: 990, days: 6, season: 'November to March', blurb: 'Skyscrapers, desert safaris and beach days.', colors: ['#0f3d5e', '#f0a04b'] },
  { id: 'tozeur', name: 'Tozeur', country: 'Tunisia', price: 260, days: 3, season: 'October to April', blurb: 'Palm oases, salt lakes and the edge of the Sahara.', colors: ['#8a5a2b', '#f2c879'] },
  { id: 'maldives', name: 'Maldives', country: 'Maldives', price: 1650, days: 7, season: 'December to April', blurb: 'Overwater bungalows and clear lagoons.', colors: ['#0b6e7f', '#7fd6c2'] }
];

// ---------- Chatbot logic (rule-based) ----------
function chatbotReply(message) {
  const t = String(message || '').toLowerCase();
  const tokens = t.split(/\W+/);
  const has = (...words) => words.some(w => (w.includes(' ') ? t.includes(w) : tokens.includes(w)));
  const dest = destinations.find(d => t.includes(d.id));
  const list = destinations.map(d => d.name).join(', ');
  const chips = ['Show destinations', 'Cheapest trip', 'How do I book?'];

  if (has('hello', 'hi', 'hey', 'bonjour', 'salam', 'hola'))
    return { text: 'Hello! I am the Horizon assistant. I can help you pick a destination, check prices and best seasons, or explain how to book.', suggestions: chips };

  if (dest && has('price', 'cost', 'much', 'pay'))
    return { text: `${dest.name} costs from €${dest.price} per person for ${dest.days} days, flights not included.`, suggestions: [`Best time for ${dest.name}`, 'How do I book?'] };

  if (dest && has('when', 'season', 'weather', 'time', 'month'))
    return { text: `The best time to visit ${dest.name} is ${dest.season}.`, suggestions: [`Price of ${dest.name}`, 'How do I book?'] };

  if (dest)
    return { text: `${dest.name}, ${dest.country}: ${dest.blurb} ${dest.days} days from €${dest.price}.`, suggestions: [`Price of ${dest.name}`, `Best time for ${dest.name}`] };

  if (has('cheap', 'cheapest', 'budget', 'affordable')) {
    const c = [...destinations].sort((a, b) => a.price - b.price)[0];
    return { text: `Our most affordable trip is ${c.name}, from €${c.price} for ${c.days} days.`, suggestions: [`Best time for ${c.name}`, 'How do I book?'] };
  }

  if (has('destination', 'destinations', 'where', 'recommend', 'suggest', 'trip', 'trips', 'show', 'countries'))
    return { text: `We currently offer: ${list}. Ask me about any of them.`, suggestions: destinations.slice(0, 3).map(d => d.name) };

  if (has('book', 'booking', 'reserve', 'reservation'))
    return { text: 'To book, fill in the form in the "Book a trip" section: your name, email, destination and departure date. We confirm by email within 24 hours.', suggestions: ['Contact details', 'Show destinations'] };

  if (has('contact', 'phone', 'email', 'address', 'call', 'hours'))
    return { text: 'You can reach us at contact@horizon-voyages.example or +216 00 000 000, Monday to Saturday, 9:00 to 18:00.', suggestions: ['How do I book?'] };

  if (has('thanks', 'thank', 'merci', 'shukran'))
    return { text: 'You are welcome! Tell me if you need anything else.', suggestions: chips };

  if (has('bye', 'goodbye'))
    return { text: 'Goodbye, and happy travels!', suggestions: [] };

  return { text: 'Sorry, I did not understand that. You can ask about destinations, prices, best seasons, booking or contact details.', suggestions: chips };
}

// ---------- HTTP server ----------
const bookings = [];
const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' };

function sendJSON(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(data));
}

function readBody(req, cb) {
  let body = '';
  req.on('data', chunk => { body += chunk; if (body.length > 1e5) req.destroy(); });
  req.on('end', () => { try { cb(JSON.parse(body || '{}')); } catch { cb(null); } });
}

http.createServer((req, res) => {
  const url = req.url.split('?')[0];

  if (req.method === 'GET' && url === '/api/destinations') return sendJSON(res, 200, destinations);

  if (req.method === 'POST' && url === '/api/chat')
    return readBody(req, data => data ? sendJSON(res, 200, chatbotReply(data.message)) : sendJSON(res, 400, { error: 'Invalid JSON' }));

  if (req.method === 'POST' && url === '/api/booking')
    return readBody(req, data => {
      if (!data || !data.name || !/^\S+@\S+\.\S+$/.test(data.email || '') || !data.destination || !data.date)
        return sendJSON(res, 400, { error: 'Please fill in all fields with a valid email.' });
      bookings.push({ ...data, createdAt: new Date().toISOString() });
      fs.writeFileSync(path.join(__dirname, 'bookings.json'), JSON.stringify(bookings, null, 2));
      sendJSON(res, 200, { message: `Thank you ${data.name}! Your request for ${data.destination} is saved. We will email you within 24 hours.` });
    });

  // Static files
  const file = path.join(__dirname, url === '/' ? 'index.html' : path.normalize(url));
  const allowed = ['index.html', 'style.css', 'script.js'].includes(path.basename(file));
  if (!file.startsWith(__dirname) || !allowed) { res.writeHead(404); return res.end('Not found'); }
  fs.readFile(file, (err, content) => {
    if (err) { res.writeHead(404); return res.end('Not found'); }
    res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'text/plain' });
    res.end(content);
  });
}).listen(PORT, () => console.log(`Horizon Voyages running at http://localhost:${PORT}`));

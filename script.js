// Front-end logic: talks to the Node.js back end (server.js) through /api routes.

const cards = document.getElementById('cards');
const destSelect = document.getElementById('dest-select');

// ---------- Destinations ----------
async function loadDestinations() {
  try {
    const res = await fetch('/api/destinations');
    const list = await res.json();
    cards.innerHTML = list.map(d => `
      <article class="card">
        <div class="card-top" style="background:linear-gradient(135deg, ${d.colors[0]}, ${d.colors[1]})">${d.name}</div>
        <div class="card-body">
          <small>${d.country} · ${d.days} days</small>
          <p>${d.blurb}</p>
          <p class="price">From €${d.price} per person</p>
          <button type="button" data-dest="${d.name}">Book this trip</button>
        </div>
      </article>`).join('');
    destSelect.innerHTML = list.map(d => `<option>${d.name}</option>`).join('');
  } catch {
    cards.innerHTML = '<p>Could not load destinations. Start the server with <code>node server.js</code>.</p>';
  }
}

cards.addEventListener('click', e => {
  const btn = e.target.closest('button[data-dest]');
  if (!btn) return;
  destSelect.value = btn.dataset.dest;
  document.getElementById('booking').scrollIntoView();
});

// ---------- Booking form ----------
const form = document.getElementById('booking-form');
const formMsg = document.getElementById('form-msg');

form.addEventListener('submit', async e => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(form));
  try {
    const res = await fetch('/api/booking', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    const out = await res.json();
    formMsg.textContent = out.message || out.error;
    formMsg.className = res.ok ? 'ok' : 'error';
    if (res.ok) form.reset();
  } catch {
    formMsg.textContent = 'Server not reachable. Start it with node server.js.';
    formMsg.className = 'error';
  }
});

// ---------- Chatbot ----------
const chat = document.getElementById('chat');
const toggle = document.getElementById('chat-toggle');
const log = document.getElementById('chat-log');
const chips = document.getElementById('chat-chips');
const chatForm = document.getElementById('chat-form');
const input = document.getElementById('chat-input');
let greeted = false;

function addMessage(text, who) {
  const div = document.createElement('div');
  div.className = `msg ${who}`;
  div.textContent = text;
  log.appendChild(div);
  log.scrollTop = log.scrollHeight;
}

function showChips(list) {
  chips.innerHTML = '';
  (list || []).forEach(label => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    b.addEventListener('click', () => send(label));
    chips.appendChild(b);
  });
}

async function send(text) {
  text = text.trim();
  if (!text) return;
  addMessage(text, 'user');
  input.value = '';
  showChips([]);
  try {
    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: text })
    });
    const out = await res.json();
    addMessage(out.text, 'bot');
    showChips(out.suggestions);
  } catch {
    addMessage('I cannot reach the server right now. Please try again later.', 'bot');
  }
}

function openChat() {
  chat.hidden = false;
  toggle.hidden = true;
  if (!greeted) {
    greeted = true;
    addMessage('Hello! Ask me about destinations, prices, seasons or booking.', 'bot');
    showChips(['Show destinations', 'Cheapest trip', 'How do I book?']);
  }
  input.focus();
}

toggle.addEventListener('click', openChat);
document.getElementById('chat-close').addEventListener('click', () => {
  chat.hidden = true;
  toggle.hidden = false;
});
chatForm.addEventListener('submit', e => { e.preventDefault(); send(input.value); });

loadDestinations();

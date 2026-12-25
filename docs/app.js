const byId = id => document.getElementById(id);
const modules = {
  sales: { name: 'Vendas', style: 'violet' },
  delivery: { name: 'Entregas', style: 'amber' },
  payment: { name: 'Transações', style: 'pink' },
  server: { name: 'Servidores', style: 'green' }
};
const money = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const time = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
let events = [];
let stream;
let paused = false;
let localTimer;

// A abertura direta do HTML usa uma simulação no navegador.
// Quando servido pelo Node.js, o painel recebe os eventos por SSE.
function startLocalSimulation() {
  const labels = {
    sales: ['Pedido aprovado', 'Novo pedido', 'Carrinho convertido'],
    delivery: ['Entrega em trânsito', 'Entrega concluída', 'Coleta realizada'],
    payment: ['Pagamento aprovado', 'Pagamento em análise', 'Transação concluída'],
    server: ['CPU monitorada', 'Resposta HTTP 200', 'Memória monitorada']
  };
  const types = Object.keys(labels);
  const pick = items => items[Math.floor(Math.random() * items.length)];
  setConnection('Simulação no navegador', true);
  const publish = () => {
    const type = pick(types);
    const value = type === 'server' ? Math.round(10 + Math.random() * 80)
      : type === 'delivery' ? Math.round(5 + Math.random() * 90)
      : Math.round((20 + Math.random() * 480) * 100) / 100;
    events.push({ id: String(Date.now()), type, label: pick(labels[type]), value, timestamp: new Date().toISOString() });
    if (events.length > 600) events.shift();
    render();
  };
  publish();
  localTimer = setInterval(publish, 800);
}

function setConnection(label, connected) {
  byId('connection').textContent = label;
  byId('dot').classList.toggle('off', !connected);
}

function drawChart(recent, now) {
  const buckets = Array(12).fill(0);
  for (const event of recent) {
    const age = Math.max(0, now - Date.parse(event.timestamp));
    const index = 11 - Math.floor(age / 5000);
    if (index >= 0 && index < 12) buckets[index]++;
  }
  const max = Math.max(8, Math.ceil(Math.max(...buckets) / 4) * 4);
  const left = 40, right = 782, top = 15, bottom = 190;
  const points = buckets.map((value, index) => [
    left + index * (right - left) / 11,
    bottom - value / max * (bottom - top)
  ]);
  const line = points.map(([x,y], i) => (i ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1)).join(' ');
  let grid = '';
  for (let i = 0; i <= 4; i++) {
    const y = bottom - i * (bottom - top) / 4;
    grid += '<line x1="' + left + '" x2="' + right + '" y1="' + y + '" y2="' + y +
      '" stroke="#30405a" stroke-dasharray="4 5"/><text x="29" y="' + (y + 4) +
      '" text-anchor="end" fill="#94a5bf" font-size="12">' + (max * i / 4) + '</text>';
  }
  const labels = [0, 3, 6, 9, 11].map(i =>
    '<text x="' + points[i][0] + '" y="215" text-anchor="' + (i === 0 ? 'start' : i === 11 ? 'end' : 'middle') +
    '" fill="#94a5bf" font-size="12">' + (i === 11 ? 'Agora' : '−' + ((11 - i) * 5) + 's') + '</text>'
  ).join('');
  byId('chart').innerHTML = '<defs><linearGradient id="area" x1="0" x2="0" y1="0" y2="1">' +
    '<stop stop-color="#45d9ce" stop-opacity=".36"/><stop offset="1" stop-color="#45d9ce" stop-opacity=".02"/>' +
    '</linearGradient></defs>' + grid + '<path d="' + line + ' L' + right + ' ' + bottom + ' L' + left + ' ' + bottom +
    ' Z" fill="url(#area)"/><path d="' + line + '" fill="none" stroke="#45d9ce" stroke-width="3" stroke-linejoin="round"/>' +
    '<circle cx="' + points[11][0] + '" cy="' + points[11][1] + '" r="4" fill="#45d9ce"/>' + labels;
}

function render() {
  const now = Date.now();
  const recent = events.filter(event => now - Date.parse(event.timestamp) < 60000);
  byId('rate').textContent = recent.length;
  Object.keys(modules).forEach(type => {
    byId(type).textContent = recent.filter(event => event.type === type).length;
  });
  drawChart(recent, now);
  const filter = byId('filter').value;
  const visible = events.filter(event => filter === 'all' || event.type === filter).slice(-12).reverse();
  const body = byId('rows');
  body.replaceChildren();
  for (const event of visible) {
    const row = document.createElement('tr');
    const module = modules[event.type];
    const values = [
      time.format(new Date(event.timestamp)), module.name, event.label,
      event.type === 'server' ? event.value + '%' : event.type === 'delivery' ? event.value + ' min' : money.format(event.value)
    ];
    values.forEach((value, index) => {
      const cell = document.createElement('td');
      if (index === 1) {
        const pill = document.createElement('span');
        pill.className = 'pill ' + module.style;
        pill.textContent = value;
        cell.append(pill);
      } else cell.textContent = value;
      row.append(cell);
    });
    body.append(row);
  }
  byId('empty').hidden = visible.length > 0;
}

function connect() {
  if (location.protocol === 'file:' || document.documentElement.dataset.demo === 'static') {
    startLocalSimulation();
    return;
  }
  setConnection('Conectando', false);
  stream = new EventSource('/events');
  stream.addEventListener('snapshot', message => {
    events = JSON.parse(message.data);
    render();
  });
  stream.addEventListener('stream', message => {
    events.push(JSON.parse(message.data));
    if (events.length > 600) events.shift();
    render();
  });
  stream.onopen = () => setConnection('Ao vivo', true);
  stream.onerror = () => setConnection('Reconectando', false);
}
byId('toggle').addEventListener('click', () => {
  paused = !paused;
  if (paused) {
    if (stream) stream.close();
    clearInterval(localTimer);
    setConnection('Pausado', false);
    byId('toggle').textContent = '▶ Retomar fluxo';
  } else {
    byId('toggle').textContent = 'Ⅱ Pausar fluxo';
    connect();
  }
});
byId('filter').addEventListener('change', render);
setInterval(() => { if (!paused) render(); }, 1000);
render();
connect();

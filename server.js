const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const { createEvent } = require('./events');

const port = Number(process.env.PORT || 3000);
const clients = new Set();
const history = [];
const assets = new Map([
  ['/', ['public/index.html', 'text/html; charset=utf-8']],
  ['/index.html', ['public/index.html', 'text/html; charset=utf-8']],
  ['/styles.css', ['public/styles.css', 'text/css; charset=utf-8']],
  ['/app.js', ['public/app.js', 'text/javascript; charset=utf-8']]
]);

function send(response, type, data) {
  response.write('event: ' + type + '\ndata: ' + JSON.stringify(data) + '\n\n');
}

function publish() {
  const event = createEvent(randomUUID());
  history.push(event);
  if (history.length > 600) history.shift();
  for (const client of clients) {
    if (!client.write('event: stream\ndata: ' + JSON.stringify(event) + '\n\n')) {
      // Disconnect slow clients. They receive recent history on reconnect.
      client.end();
      clients.delete(client);
    }
  }
}

const server = http.createServer((request, response) => {
  const pathname = new URL(request.url, 'http://localhost').pathname;
  if (request.method !== 'GET') {
    response.writeHead(405, { Allow: 'GET' }).end();
    return;
  }
  if (pathname === '/health') {
    response.writeHead(200, { 'Content-Type': 'application/json' });
    response.end(JSON.stringify({ status: 'ok', clients: clients.size }));
    return;
  }
  if (pathname === '/events') {
    response.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      'Connection': 'keep-alive',
      'X-Accel-Buffering': 'no'
    });
    response.flushHeaders();
    send(response, 'snapshot', history);
    clients.add(response);
    request.on('close', () => clients.delete(response));
    return;
  }
  const asset = assets.get(pathname);
  if (!asset) {
    response.writeHead(404).end('Not found');
    return;
  }
  fs.readFile(path.join(__dirname, asset[0]), (error, content) => {
    if (error) {
      response.writeHead(500).end('Asset unavailable');
      return;
    }
    response.writeHead(200, { 'Content-Type': asset[1], 'X-Content-Type-Options': 'nosniff' });
    response.end(content);
  });
});

const timer = setInterval(publish, 800);
const heartbeat = setInterval(() => {
  for (const client of clients) client.write(': heartbeat\n\n');
}, 15000);

server.listen(port, '0.0.0.0', () => {
  console.log('StreamCloud Analytics: http://localhost:' + port);
});

function shutdown() {
  clearInterval(timer);
  clearInterval(heartbeat);
  for (const client of clients) client.end();
  server.close();
}
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);

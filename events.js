const types = ['sales', 'delivery', 'payment', 'server'];
const labels = {
  sales: ['Pedido aprovado', 'Novo pedido', 'Carrinho convertido'],
  delivery: ['Entrega em trânsito', 'Entrega concluída', 'Coleta realizada'],
  payment: ['Pagamento aprovado', 'Pagamento em análise', 'Transação concluída'],
  server: ['CPU monitorada', 'Resposta HTTP 200', 'Memória monitorada']
};

function createEvent(id, now = Date.now(), random = Math.random) {
  const type = types[Math.floor(random() * types.length)];
  const options = labels[type];
  const label = options[Math.floor(random() * options.length)];
  const value = type === 'server' ? Math.round(10 + random() * 80)
    : type === 'delivery' ? Math.round(5 + random() * 90)
    : Math.round((20 + random() * 480) * 100) / 100;
  return { id, type, label, value, timestamp: new Date(now).toISOString() };
}

module.exports = { createEvent, types };

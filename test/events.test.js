const test = require('node:test');
const assert = require('node:assert/strict');
const { createEvent, types } = require('../events');

test('creates an event with a stable identifier and timestamp', () => {
  const event = createEvent('test-1', 1700000000000, () => 0);
  assert.equal(event.id, 'test-1');
  assert.equal(event.timestamp, '2023-11-14T22:13:20.000Z');
  assert.equal(event.type, 'sales');
  assert.equal(event.value, 20);
});

test('generates valid events for all modules', () => {
  types.forEach((type, index) => {
    const event = createEvent('test-' + index, 0, () => (index + 0.1) / types.length);
    assert.equal(event.type, type);
    assert.ok(event.label.length > 0);
    assert.ok(Number.isFinite(event.value));
    if (type === 'server') assert.ok(event.value >= 0 && event.value <= 100);
  });
});

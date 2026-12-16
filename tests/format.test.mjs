import assert from 'node:assert/strict';
import test from 'node:test';
import { decimalInput, lineCents, searchKey } from '../src/app/core/format.ts';

test('las cantidades aceptan coma y respetan la precisión de su medida', () => {
  assert.equal(decimalInput('0,750', 3), 0.75);
  assert.equal(decimalInput('3.125', 3), 3.125);
  assert.equal(decimalInput('3,1', 0), null);
  assert.equal(decimalInput('1,2345', 3), null);
  assert.equal(decimalInput('1e3', 2), null);
});

test('la vista previa redondea cada renglón al centavo con empate hacia arriba', () => {
  assert.equal(lineCents(3.001, 750), 225075n);
  assert.equal(lineCents(1.005, 1), 101n);
  assert.equal(lineCents(0.000005, 1000), 1n);
  assert.equal(lineCents(1.004, 1), 100n);
});

test('la búsqueda admite nombres con tildes y mayúsculas', () => {
  assert.equal(searchKey('Ají'), 'aji');
});

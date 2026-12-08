'use strict';
// Rode com:  node tests/engine.test.js
const assert = require('node:assert/strict');
const E = require('../engine.js');

let passed = 0;
function test(name, fn) {
  try { fn(); passed++; console.log('  ✓', name); }
  catch (err) { console.error('  ✗', name, '\n   ', err.message); process.exitCode = 1; }
}
const near = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) < eps, `${a} ≉ ${b}`);

console.log('Expressões');
test('precedência', () => assert.equal(E.evaluate('2+3*4'), 14));
test('parênteses', () => assert.equal(E.evaluate('(2+3)*4'), 20));
test('potência é associativa à direita', () => assert.equal(E.evaluate('2^3^2'), 512));
test('negativo com potência', () => assert.equal(E.evaluate('-2^2'), -4));
test('divisão', () => assert.equal(E.evaluate('10/4'), 2.5));
test('percentual simples', () => assert.equal(E.evaluate('50%'), 0.5));
test('200 + 10% = 220', () => near(E.evaluate('200+10%'), 220));
test('200 - 10% = 180', () => near(E.evaluate('200-10%'), 180));
test('multiplicação implícita', () => assert.equal(E.evaluate('2(3+1)'), 8));
test('2π', () => near(E.evaluate('2π'), 2 * Math.PI));
test('fatorial', () => assert.equal(E.evaluate('5!'), 120));
test('raiz', () => assert.equal(E.evaluate('√(16)'), 4));
test('raiz cúbica', () => near(E.evaluate('∛(27)'), 3));
test('ln(e) = 1', () => near(E.evaluate('ln(e)'), 1));
test('log(1000) = 3', () => near(E.evaluate('log(1000)'), 3));
test('sin(30°) = 0,5', () => near(E.evaluate('sin(30)', { angle: 'deg' }), 0.5));
test('cos(90°) = 0', () => assert.equal(E.evaluate('cos(90)', { angle: 'deg' }), 0));
test('sin(π/2) em rad', () => near(E.evaluate('sin(π/2)', { angle: 'rad' }), 1));
test('asin(1) = 90°', () => near(E.evaluate('asin(1)', { angle: 'deg' }), 90));
test('Ans', () => assert.equal(E.evaluate('ans*2', { ans: 21 }), 42));
test('vírgula decimal', () => near(E.evaluate('1,5+1,5'), 3));
test('símbolos × ÷ −', () => assert.equal(E.evaluate('6×3÷2−1'), 8));
test('divisão por zero', () => assert.throws(() => E.evaluate('1/0'), /zero/i));
test('tan(90°) indefinida', () => assert.throws(() => E.evaluate('tan(90)'), /indefinida/i));
test('raiz de negativo', () => assert.throws(() => E.evaluate('√(-4)')));
test('expressão inválida', () => assert.throws(() => E.evaluate('2+*')));
test('evaluateLoose ignora operador solto', () => assert.equal(E.evaluateLoose('5+'), 5));
test('evaluateLoose fecha parênteses', () => assert.equal(E.evaluateLoose('(2+3'), 5));
test('0,1+0,2 sem ruído', () => assert.equal(E.formatResult(E.evaluate('0.1+0.2')), '0,3'));

console.log('Formatação');
test('milhar e decimal pt-BR', () => assert.equal(E.formatResult(1234.5), '1.234,5'));
test('notação científica', () => assert.match(E.formatResult(1.5e21), /10²¹/));
test('rawResult reentra no parser', () => near(E.evaluate(E.rawResult(1.5e21)), 1.5e21, 1e10));

console.log('Conversões');
test('km → m', () => assert.equal(E.convert('length', 'km', 'm', 1), 1000));
test('100 °C → 212 °F', () => near(E.convert('temp', 'c', 'f', 100), 212));
test('0 °C → 273,15 K', () => near(E.convert('temp', 'c', 'k', 0), 273.15));
test('1 GB → 1024 MB', () => near(E.convert('data', 'gb', 'mb', 1), 1024));
test('1 h → 60 min', () => near(E.convert('time', 'h', 'min', 1), 60));

console.log('Finanças e utilidades');
test('parcela Price', () => near(E.pmt(10000, 1, 12), 888.4879, 1e-3));
test('parcela sem juros', () => assert.equal(E.pmt(1200, 0, 12), 100));
test('juros compostos', () => near(E.futureValue(1000, 0, 10, 2), 1210));
test('estatísticas', () => {
  const s = E.stats([1, 2, 3, 4]);
  assert.equal(s.mean, 2.5); assert.equal(s.median, 2.5); assert.equal(s.max, 4);
});
test('parseList aceita vírgulas e espaços', () => {
  assert.deepEqual(E.parseList('1,5 2 3').nums, [1.5, 2, 3]);
  assert.deepEqual(E.parseList('1,2,3').nums, [1, 2, 3]);
});
test('diferença entre datas', () => {
  const d = E.dateDiff('2024-01-31', '2024-03-01');
  assert.equal(d.days, 30);
});
test('IMC', () => assert.equal(E.bmiClass(22), 'Peso normal'));

console.log('Programador');
test('parseBig hex', () => assert.equal(E.parseBig('ff', 16), 255n));
test('parseBig inválido', () => assert.equal(E.parseBig('g1', 16), undefined));
test('NOT 8 bits', () => assert.equal(E.applyOp('not', 0n, 0n, 8), 255n));
test('com sinal', () => assert.equal(E.toSigned(255n, 8), -1n));
test('subtração com wrap', () => assert.equal(E.applyOp('sub', 0n, 1n, 8), 255n));
test('shift à esquerda com máscara', () => assert.equal(E.applyOp('shl', 1n, 8n, 8), 0n));
test('operando com prefixo', () => assert.equal(E.parseOperand('0xFF'), 255n));

console.log(`\n${passed} testes passaram${process.exitCode ? ' (com falhas!)' : ''}.`);

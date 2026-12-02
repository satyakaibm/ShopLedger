const test = require('node:test');
const assert = require('node:assert/strict');

const { list } = require('../lib/orders');
const { normalizeDateKey } = require('../lib/dates');
const { recordSettlement } = require('../lib/ledger');

const orderDb = {
  orders: [
    { id: 1, date: '15/03/2022' },
    { id: 2, date: '30/01/2022' },
    { id: 3, date: '28/12/2021' }
  ]
};

function settlementDb() {
  return {
    customers: [{
      id: 1,
      name: 'Test customer',
      openingBalance: 0,
      totalBilled: 2432.01,
      totalSettled: 1200,
      balance: 1232.01
    }],
    settlements: [],
    nextSettlementId: 1
  };
}

test('CURRENT BEHAVIOUR: order history sorts by day before month and year', () => {
  assert.deepEqual(list(orderDb).map(({ date }) => date), [
    '30/01/2022', '28/12/2021', '15/03/2022'
  ]);
});

test('CURRENT BEHAVIOUR: date filters compare day-first strings', () => {
  assert.deepEqual(list(orderDb, { from: '2022-01-01' }).map(({ id }) => id), [2, 3, 1]);
  assert.deepEqual(list(orderDb, { to: '2022-03-15' }).map(({ id }) => id), [1]);
  assert.deepEqual(list(orderDb, { from: '2022-01-30', to: '2022-03-15' }), []);
});

test('normalizeDateKey converts picker dates and trims stored dates', () => {
  assert.equal(normalizeDateKey(' 2022-03-15 '), '15/03/2022');
  assert.equal(normalizeDateKey(' 30/01/2022 '), '30/01/2022');
  assert.equal(normalizeDateKey('2021-12-28'), '28/12/2021');
  assert.equal(normalizeDateKey(''), '');
});

test('numeric settlement adds 500 and reduces the balance to 732.01', () => {
  const db = settlementDb();
  const result = recordSettlement(db, 1, 500);

  assert.equal(result.ok, true);
  assert.equal(result.customer.totalSettled, 1700);
  assert.equal(result.customer.balance, 732.01);
  assert.equal(result.settlement.amount, 500);
  assert.deepEqual(db.settlements, [result.settlement]);
  assert.equal(db.nextSettlementId, 2);
});

test('CURRENT BEHAVIOUR: string settlement concatenates into totalSettled', () => {
  const db = settlementDb();
  const result = recordSettlement(db, 1, '500');

  assert.equal(result.ok, true);
  assert.equal(result.customer.totalSettled, '1200500');
  assert.equal(result.customer.balance, -1198067.99);
  assert.equal(result.settlement.amount, 500);
  assert.deepEqual(db.settlements, [result.settlement]);
});

test('zero and negative settlements are rejected without changes', () => {
  for (const amount of [0, -500]) {
    const db = settlementDb();
    assert.deepEqual(recordSettlement(db, 1, amount), {
      ok: false,
      error: 'Settlement amount must be greater than zero'
    });
    assert.deepEqual(db, settlementDb());
  }
});

test('CURRENT BEHAVIOUR: a non-numeric string settlement succeeds with NaN', () => {
  const db = settlementDb();
  const result = recordSettlement(db, 1, 'invalid');

  assert.equal(result.ok, true);
  assert.equal(result.customer.totalSettled, '1200invalid');
  assert.equal(result.customer.balance, NaN);
  assert.equal(result.settlement.amount, NaN);
  assert.deepEqual(db.settlements, [result.settlement]);
});

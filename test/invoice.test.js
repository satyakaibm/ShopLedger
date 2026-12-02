const test = require('node:test');
const assert = require('node:assert/strict');

const invoice = require('../lib/invoice');
const pricing = require('../lib/pricing');

function assertFigures(order, expectedInvoice, expectedRows, expectedCheckout) {
  const { items, coupon } = order;
  const { rows, ...figures } = invoice.computeInvoiceFigures(order);
  const checkout = pricing.computeTotals(items, coupon);

  assert.deepEqual(figures, expectedInvoice);
  assert.deepEqual(
    rows.map(({ gstPercent, lineTax }) => ({ gstPercent, lineTax })),
    expectedRows
  );
  assert.deepEqual({
    subtotal: checkout.subtotal,
    discount: checkout.discount,
    tax: checkout.tax,
    cgst: checkout.cgst,
    sgst: checkout.sgst,
    total: checkout.total
  }, expectedCheckout);
}

test('#1001 invoice uses the 5% and 12% HSN slabs', () => {
  const order = {
    id: 1001,
    coupon: '',
    items: [
      { name: 'Rice', price: 150, qty: 2, hsn: '1006' },
      { name: 'Ghee', price: 200, qty: 1, hsn: '0405' }
    ]
  };

  assertFigures(
    order,
    { subtotal: 500, discount: 0, tax: 39, cgst: 19.5, sgst: 19.5, total: 539 },
    [{ gstPercent: 5, lineTax: 15 }, { gstPercent: 12, lineTax: 24 }],
    { subtotal: 500, discount: 0, tax: 39, cgst: 19.5, sgst: 19.5, total: 539 }
  );
});

test('#1002 invoice applies SAVE10 before GST', () => {
  const order = {
    id: 1002,
    coupon: 'SAVE10',
    items: [{ name: 'Tea', price: 250, qty: 4, hsn: '0902', gstRate: 18 }]
  };

  assertFigures(
    order,
    { subtotal: 1000, discount: 100, tax: 162, cgst: 81, sgst: 81, total: 1062 },
    [{ gstPercent: 18, lineTax: 162 }],
    { subtotal: 1000, discount: 100, tax: 162, cgst: 81, sgst: 81, total: 1062 }
  );
});

test('#1004 invoice honours the SAVE10 cap', () => {
  const order = {
    id: 1004,
    coupon: 'SAVE10',
    items: [{ name: 'Tea', price: 280, qty: 8, hsn: '0902', gstRate: 18 }]
  };

  assertFigures(
    order,
    { subtotal: 2240, discount: 150, tax: 376.2, cgst: 188.1, sgst: 188.1, total: 2466.2 },
    [{ gstPercent: 18, lineTax: 376.2 }],
    { subtotal: 2240, discount: 150, tax: 376.2, cgst: 188.1, sgst: 188.1, total: 2466.2 }
  );
});

test('CURRENT BEHAVIOUR: #1008 invoice matches checkout for 18% items without a coupon', () => {
  const order = {
    id: 1008,
    coupon: '',
    items: [
      { name: 'Tea', price: 175, qty: 2, hsn: '0902' },
      { name: 'Coffee', price: 150, qty: 1, hsn: '0901', gstRate: 18 }
    ]
  };
  const expected = { subtotal: 500, discount: 0, tax: 90, cgst: 45, sgst: 45, total: 590 };

  assertFigures(
    order,
    expected,
    [{ gstPercent: 18, lineTax: 63 }, { gstPercent: 18, lineTax: 27 }],
    expected
  );
});

test('invoice matches checkout for mixed HSN slabs and capped SAVE10', () => {
  const items = [
    { name: 'Rice', price: 560, qty: 2, hsn: '1006' },
    { name: 'Ghee', price: 1120, qty: 1, hsn: '0405' }
  ];
  const coupon = 'SAVE10';
  const checkout = pricing.computeTotals(items, coupon);
  const order = { id: 1009, items, coupon, total: checkout.total };
  const expected = {
    subtotal: 2240, discount: 150, tax: 177.65, cgst: 88.83, sgst: 88.82, total: 2267.65
  };

  assertFigures(
    order,
    expected,
    [{ gstPercent: 5, lineTax: 52.25 }, { gstPercent: 12, lineTax: 125.4 }],
    expected
  );
  assert.doesNotMatch(invoice.render(order), /Accountant Reconciliation Notice/);

  const reprint = { ...order, coupon: 'REMOVED-SAVE10', discount: checkout.discount };
  assert.deepEqual(invoice.computeInvoiceFigures(reprint), invoice.computeInvoiceFigures(order));
  assert.doesNotMatch(invoice.render(reprint), /Accountant Reconciliation Notice/);
});

var test = require('node:test');
var assert = require('node:assert/strict');
var invoice = require('../lib/invoice');
var pricing = require('../lib/pricing');

function line(name, price, qty, hsn) {
  return {
    name: name,
    price: price,
    qty: qty,
    hsn: hsn,
    gstRate: undefined
  };
}

test('CURRENT BEHAVIOUR: #1001 invoice uses the checkout HSN GST slabs', function () {
  var order = {
    coupon: '',
    items: [
      line('Unpolished Toor Dal 1kg', 165, 2, '0713'),
      line('A2 Gir Cow Ghee 500ml', 450, 1, '0405')
    ]
  };
  var invoiceFigures = invoice.computeInvoiceFigures(order);
  var billedFigures = pricing.computeTotals(order.items, order.coupon);

  assert.deepEqual(invoiceFigures, {
    subtotal: 780,
    discount: 0,
    tax: 70.5,
    cgst: 35.25,
    sgst: 35.25,
    total: 850.5,
    rows: [
      { name: 'Unpolished Toor Dal 1kg', sku: '-', hsn: '0713', qty: 2, price: 165, gstPercent: 5, line: 330, lineTax: 16.5 },
      { name: 'A2 Gir Cow Ghee 500ml', sku: '-', hsn: '0405', qty: 1, price: 450, gstPercent: 12, line: 450, lineTax: 54 }
    ]
  });
  assert.equal(billedFigures.tax, 70.5);
  assert.equal(billedFigures.total, 850.5);
});

test('CURRENT BEHAVIOUR: #1002 invoice applies SAVE10 before HSN GST', function () {
  var order = {
    coupon: 'SAVE10',
    items: [
      line('Indrayani Basmati Rice 5kg', 640, 1, '1006'),
      line('Cold-Pressed Sunflower Oil 1L', 190, 2, '1512')
    ]
  };
  var invoiceFigures = invoice.computeInvoiceFigures(order);
  var billedFigures = pricing.computeTotals(order.items, order.coupon);

  assert.equal(invoiceFigures.subtotal, 1020);
  assert.equal(invoiceFigures.tax, 45.9);
  assert.equal(invoiceFigures.discount, 102);
  assert.equal(invoiceFigures.total, 963.9);
  assert.equal(invoiceFigures.rows[0].gstPercent, 5);
  assert.equal(invoiceFigures.rows[1].gstPercent, 5);
  assert.equal(billedFigures.discount, 102);
  assert.equal(billedFigures.total, 963.9);
});

test('CURRENT BEHAVIOUR: #1004 invoice applies the SAVE10 ₹150 cap before HSN GST', function () {
  var order = {
    coupon: 'SAVE10',
    items: [line('Cold-Pressed Groundnut Oil 5L', 1120, 2, '1508')]
  };
  var invoiceFigures = invoice.computeInvoiceFigures(order);
  var billedFigures = pricing.computeTotals(order.items, order.coupon);

  assert.equal(invoiceFigures.subtotal, 2240);
  assert.equal(invoiceFigures.tax, 104.5);
  assert.equal(invoiceFigures.discount, 150);
  assert.equal(invoiceFigures.total, 2194.5);
  assert.equal(invoiceFigures.rows[0].gstPercent, 5);
  assert.equal(billedFigures.discount, 150);
  assert.equal(billedFigures.total, 2194.5);
});

test('CURRENT BEHAVIOUR: #1008 all-18% lines match billed GST without a coupon', function () {
  var order = {
    coupon: '',
    items: [
      line('Assam CTC Masala Chai 250g', 140, 1, '0902'),
      line('Kokum Sherbet Concentrate 750ml', 180, 2, '2106')
    ]
  };
  var invoiceFigures = invoice.computeInvoiceFigures(order);
  var billedFigures = pricing.computeTotals(order.items, order.coupon);

  assert.equal(invoiceFigures.subtotal, 500);
  assert.equal(invoiceFigures.discount, 0);
  assert.equal(invoiceFigures.tax, 90);
  assert.equal(invoiceFigures.cgst, 45);
  assert.equal(invoiceFigures.sgst, 45);
  assert.equal(invoiceFigures.total, 590);
  assert.equal(billedFigures.total, 590);
  assert.equal(billedFigures.tax, 90);
});

test('invoice matches checkout totals for a capped coupon and HSN GST slab', function () {
  var order = {
    coupon: 'SAVE10',
    items: [line('Cold-Pressed Groundnut Oil 5L', 1120, 2, '1508')]
  };
  var invoiceFigures = invoice.computeInvoiceFigures(order);
  var billedFigures = pricing.computeTotals(order.items, order.coupon);

  assert.equal(invoiceFigures.subtotal, billedFigures.subtotal);
  assert.equal(invoiceFigures.discount, billedFigures.discount);
  assert.equal(invoiceFigures.tax, billedFigures.tax);
  assert.equal(invoiceFigures.cgst, billedFigures.cgst);
  assert.equal(invoiceFigures.sgst, billedFigures.sgst);
  assert.equal(invoiceFigures.total, billedFigures.total);
  assert.equal(invoiceFigures.rows[0].gstPercent, billedFigures.lines[0].gstPercent);
  assert.equal(invoiceFigures.rows[0].lineTax, billedFigures.lines[0].tax);
});


require('dotenv').config();

const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');

const app = express();

app.use(cors());
app.use(express.json());

const pool = new Pool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
});

// API home
app.get('/', (req, res) => {
  res.json({ message: 'Procura API is running!' });
});

// Database health check
app.get('/api/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok', database: 'connected' });
  } catch (error) {
    console.error('Database health check failed:', error.message);
    res.status(500).json({
      status: 'error',
      database: 'disconnected',
    });
  }
});

// Get all suppliers
app.get('/api/suppliers', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT supplier_id, supplier_name, category, email
      FROM suppliers
      ORDER BY supplier_id;
    `);

    res.json(result.rows);
  } catch (error) {
    console.error('Failed to fetch suppliers:', error.message);
    res.status(500).json({
      error: 'Unable to fetch suppliers',
    });
  }
});


/* Create a supplier */
app.post('/api/suppliers', async (req, res) => {
  const { supplier_name, category, email } = req.body;

  if (
    typeof supplier_name !== 'string' ||
    !supplier_name.trim() ||
    typeof category !== 'string' ||
    !category.trim()
  ) {
    return res.status(400).json({
      error: 'Supplier name and category are required.',
    });
  }

  if (email != null && typeof email !== 'string') {
    return res.status(400).json({
      error: 'Email must be text.',
    });
  }

  const cleanEmail = email?.trim() || null;

  if (
    cleanEmail &&
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)
  ) {
    return res.status(400).json({
      error: 'Please enter a valid email address.',
    });
  }

  try {
    const result = await pool.query(
      `INSERT INTO suppliers (supplier_name, category, email)
       VALUES ($1, $2, $3)
       RETURNING supplier_id, supplier_name, category, email`,
      [supplier_name.trim(), category.trim(), cleanEmail]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('Create supplier error:', error.message);
    res.status(500).json({
      error: 'Unable to create supplier.',
    });
  }
});

/* Update a supplier */
app.put('/api/suppliers/:id', async (req, res) => {
  const supplierId = Number(req.params.id);
  const { supplier_name, category, email } = req.body;

  if (!Number.isInteger(supplierId) || supplierId <= 0) {
    return res.status(400).json({ error: 'Invalid supplier ID.' });
  }

  if (
    typeof supplier_name !== 'string' ||
    !supplier_name.trim() ||
    typeof category !== 'string' ||
    !category.trim()
  ) {
    return res.status(400).json({
      error: 'Supplier name and category are required.',
    });
  }

  if (email != null && typeof email !== 'string') {
    return res.status(400).json({
      error: 'Email must be text.',
    });
  }

  const cleanEmail = email?.trim() || null;

  if (
    cleanEmail &&
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)
  ) {
    return res.status(400).json({
      error: 'Please enter a valid email address.',
    });
  }

  try {
    const result = await pool.query(
      `UPDATE suppliers
       SET supplier_name = $1, category = $2, email = $3
       WHERE supplier_id = $4
       RETURNING supplier_id, supplier_name, category, email`,
      [supplier_name.trim(), category.trim(), cleanEmail, supplierId]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Supplier not found.' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Update supplier error:', error.message);
    res.status(500).json({
      error: 'Unable to update supplier.',
    });
  }
});

/* Delete a supplier */
app.delete('/api/suppliers/:id', async (req, res) => {
  const supplierId = Number(req.params.id);

  if (!Number.isInteger(supplierId) || supplierId <= 0) {
    return res.status(400).json({ error: 'Invalid supplier ID.' });
  }

  try {
    const result = await pool.query(
      `DELETE FROM suppliers
       WHERE supplier_id = $1
       RETURNING supplier_id`,
      [supplierId]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Supplier not found.' });
    }

    res.json({ message: 'Supplier deleted successfully.' });
  } catch (error) {
    console.error('Delete supplier error:', error.message);

    if (error.code === '23503') {
      return res.status(409).json({
        error: 'This supplier is linked to purchase orders and cannot be deleted.',
      });
    }

    res.status(500).json({
      error: 'Unable to delete supplier.',
    });
  }
});


/* Get all purchase orders */
app.get('/api/purchase-orders', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        po.po_id,
        po.supplier_id,
        s.supplier_name,
        po.expected_amount,
        po.status
      FROM purchase_orders po
      JOIN suppliers s ON s.supplier_id = po.supplier_id
      ORDER BY po.po_id;
    `);

    res.json(result.rows);
  } catch (error) {
    console.error('Fetch purchase orders error:', error.message);
    res.status(500).json({
      error: 'Unable to fetch purchase orders.',
    });
  }
});


/* Create a purchase order */
app.post('/api/purchase-orders', async (req, res) => {
  const { supplier_id, expected_amount, status } = req.body;
  const amount = Number(expected_amount);
  const supplierId = Number(supplier_id);
  const validStatuses = ['Open', 'Closed'];

  if (!Number.isInteger(supplierId) || supplierId <= 0) {
    return res.status(400).json({ error: 'Select a valid supplier.' });
  }

  if (!Number.isFinite(amount) || amount <= 0) {
    return res.status(400).json({
      error: 'Expected amount must be greater than zero.',
    });
  }

  if (!validStatuses.includes(status)) {
    return res.status(400).json({
      error: 'Status must be Open or Closed.',
    });
  }

  try {
    const result = await pool.query(
      `INSERT INTO purchase_orders
        (supplier_id, expected_amount, status, po_date)
       VALUES ($1, $2, $3, CURRENT_DATE)
       RETURNING po_id, supplier_id, expected_amount, status, po_date`,
      [supplierId, amount, status]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('Create purchase order error:', error.message);

    if (error.code === '23503') {
      return res.status(400).json({ error: 'Supplier does not exist.' });
    }

    res.status(500).json({
      error: 'Unable to create purchase order.',
    });
  }
});


/* Update a purchase order */
app.put('/api/purchase-orders/:id', async (req, res) => {
  const poId = Number(req.params.id);
  const supplierId = Number(req.body.supplier_id);
  const amount = Number(req.body.expected_amount);
  const { status } = req.body;
  const validStatuses = ['Open', 'Closed'];

  if (!Number.isInteger(poId) || poId <= 0) {
    return res.status(400).json({ error: 'Invalid purchase order ID.' });
  }

  if (!Number.isInteger(supplierId) || supplierId <= 0) {
    return res.status(400).json({ error: 'Select a valid supplier.' });
  }

  if (!Number.isFinite(amount) || amount <= 0) {
    return res.status(400).json({ error: 'Enter a valid order amount.' });
  }

  if (!validStatuses.includes(status)) {
    return res.status(400).json({ error: 'Select a valid status.' });
  }

  try {
    const result = await pool.query(
      `UPDATE purchase_orders
       SET supplier_id = $1, expected_amount = $2, status = $3
       WHERE po_id = $4
       RETURNING po_id, supplier_id, expected_amount, status`,
      [supplierId, amount, status, poId]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Purchase order not found.' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Update purchase order error:', error.message);
    res.status(500).json({ error: 'Unable to update purchase order.' });
  }
});

/* Delete a purchase order */
app.delete('/api/purchase-orders/:id', async (req, res) => {
  const poId = Number(req.params.id);

  if (!Number.isInteger(poId) || poId <= 0) {
    return res.status(400).json({ error: 'Invalid purchase order ID.' });
  }

  try {
    const result = await pool.query(
      `DELETE FROM purchase_orders
       WHERE po_id = $1
       RETURNING po_id`,
      [poId]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Purchase order not found.' });
    }

    res.json({ message: 'Purchase order deleted successfully.' });
  } catch (error) {
    console.error('Delete purchase order error:', error.message);

    if (error.code === '23503') {
      return res.status(409).json({
        error: 'This order has related receipts or invoices and cannot be deleted.',
      });
    }

    res.status(500).json({ error: 'Unable to delete purchase order.' });
  }
});




/* Get all goods receipts */
app.get('/api/goods-receipts', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        gr.receipt_id,
        gr.po_id,
        s.supplier_name,
        gr.received_amount
      FROM goods_receipts gr
      JOIN purchase_orders po ON po.po_id = gr.po_id
      JOIN suppliers s ON s.supplier_id = po.supplier_id
      ORDER BY gr.receipt_id;
    `);

    res.json(result.rows);
  } catch (error) {
    console.error('Fetch goods receipts error:', error.message);
    res.status(500).json({ error: 'Unable to fetch goods receipts.' });
  }
});


/* Create a goods receipt */
app.post('/api/goods-receipts', async (req, res) => {
  const poId = Number(req.body.po_id);
  const amount = Number(req.body.received_amount);

  if (!Number.isInteger(poId) || poId <= 0) {
    return res.status(400).json({ error: 'Select a valid purchase order.' });
  }

  if (!Number.isFinite(amount) || amount <= 0) {
    return res.status(400).json({
      error: 'Received amount must be greater than zero.',
    });
  }

 
  try {
    const result = await pool.query(
      `INSERT INTO goods_receipts
        (po_id, received_amount, receipt_date)
       VALUES ($1, $2, CURRENT_DATE)
       RETURNING receipt_id, po_id, received_amount, receipt_date`,
      [poId, amount]
    );

    
    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('Create goods receipt error:', error.message);

    if (error.code === '23503') {
      return res.status(400).json({ error: 'Purchase order does not exist.' });
    }

    res.status(500).json({ error: 'Unable to create goods receipt.' });
  }
});


/* Update a goods receipt */
app.put('/api/goods-receipts/:id', async (req, res) => {
  const receiptId = Number(req.params.id);
  const poId = Number(req.body.po_id);
  const amount = Number(req.body.received_amount);

  if (!Number.isInteger(receiptId) || receiptId <= 0) {
    return res.status(400).json({ error: 'Invalid receipt ID.' });
  }

  if (!Number.isInteger(poId) || poId <= 0) {
    return res.status(400).json({ error: 'Select a valid purchase order.' });
  }

  if (!Number.isFinite(amount) || amount <= 0) {
    return res.status(400).json({
      error: 'Received amount must be greater than zero.',
    });
  }

  try {
    const result = await pool.query(
      `UPDATE goods_receipts
       SET po_id = $1, received_amount = $2
       WHERE receipt_id = $3
       RETURNING receipt_id, po_id, received_amount`,
      [poId, amount, receiptId]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Goods receipt not found.' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Update goods receipt error:', error.message);

    if (error.code === '23503') {
      return res.status(400).json({ error: 'Purchase order does not exist.' });
    }

    res.status(500).json({ error: 'Unable to update goods receipt.' });
  }
});


/* Delete a goods receipt */
app.delete('/api/goods-receipts/:id', async (req, res) => {
  const receiptId = Number(req.params.id);

  if (!Number.isInteger(receiptId) || receiptId <= 0) {
    return res.status(400).json({ error: 'Invalid receipt ID.' });
  }

  try {
    const result = await pool.query(
      `DELETE FROM goods_receipts
       WHERE receipt_id = $1
       RETURNING receipt_id`,
      [receiptId]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Goods receipt not found.' });
    }

    res.json({ message: 'Goods receipt deleted successfully.' });
  } catch (error) {
    console.error('Delete goods receipt error:', error.message);
    res.status(500).json({ error: 'Unable to delete goods receipt.' });
  }
});



/* Get all invoices */
app.get('/api/invoices', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        i.invoice_id,
        i.po_id,
        i.invoice_number,
        i.invoice_date,
        i.invoice_amount,
        i.status,
        s.supplier_name
      FROM invoices i
      JOIN purchase_orders po ON po.po_id = i.po_id
      JOIN suppliers s ON s.supplier_id = po.supplier_id
      ORDER BY i.invoice_id;
    `);

    res.json(result.rows);
  } catch (error) {
    console.error('Fetch invoices error:', error.message);
    res.status(500).json({ error: 'Unable to fetch invoices.' });
  }
});


/* Create an invoice */
app.post('/api/invoices', async (req, res) => {
  const poId = Number(req.body.po_id);
  const invoiceNumber = String(req.body.invoice_number || '').trim();
  const amount = Number(req.body.invoice_amount);
  const status = req.body.status;
  const validStatuses = ['Pending', 'Paid'];

  if (!Number.isInteger(poId) || poId <= 0) {
    return res.status(400).json({ error: 'Select a valid purchase order.' });
  }

  if (!invoiceNumber) {
    return res.status(400).json({ error: 'Invoice number is required.' });
  }

  if (!Number.isFinite(amount) || amount <= 0) {
    return res.status(400).json({
      error: 'Invoice amount must be greater than zero.',
    });
  }

  if (!validStatuses.includes(status)) {
    return res.status(400).json({
      error: 'Status must be Pending or Paid.',
    });
  }

  try {
    const result = await pool.query(
      `INSERT INTO invoices
        (po_id, invoice_number, invoice_date, invoice_amount, status)
       VALUES ($1, $2, CURRENT_DATE, $3, $4)
       RETURNING invoice_id, po_id, invoice_number,
                 invoice_date, invoice_amount, status`,
      [poId, invoiceNumber, amount, status]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('Create invoice error:', error.message);

    if (error.code === '23503') {
      return res.status(400).json({ error: 'Purchase order does not exist.' });
    }

    if (error.code === '23505') {
      return res.status(409).json({ error: 'This invoice number already exists.' });
    }

    res.status(500).json({ error: 'Unable to create invoice.' });
  }
});


/* Update an invoice */
app.put('/api/invoices/:id', async (req, res) => {
  const invoiceId = Number(req.params.id);
  const poId = Number(req.body.po_id);
  const invoiceNumber = String(req.body.invoice_number || '').trim();
  const amount = Number(req.body.invoice_amount);
  const status = req.body.status;
  const validStatuses = ['Pending', 'Paid'];

  if (!Number.isInteger(invoiceId) || invoiceId <= 0) {
    return res.status(400).json({ error: 'Invalid invoice ID.' });
  }

  if (!Number.isInteger(poId) || poId <= 0) {
    return res.status(400).json({ error: 'Select a valid purchase order.' });
  }

  if (!invoiceNumber) {
    return res.status(400).json({ error: 'Invoice number is required.' });
  }

  if (!Number.isFinite(amount) || amount <= 0) {
    return res.status(400).json({ error: 'Enter a valid invoice amount.' });
  }

  if (!validStatuses.includes(status)) {
    return res.status(400).json({ error: 'Select a valid invoice status.' });
  }

  try {
    const result = await pool.query(
      `UPDATE invoices
       SET po_id = $1,
           invoice_number = $2,
           invoice_amount = $3,
           status = $4
       WHERE invoice_id = $5
       RETURNING invoice_id, po_id, invoice_number,
                 invoice_date, invoice_amount, status`,
      [poId, invoiceNumber, amount, status, invoiceId]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Invoice not found.' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Update invoice error:', error.message);

    if (error.code === '23503') {
      return res.status(400).json({ error: 'Purchase order does not exist.' });
    }

    if (error.code === '23505') {
      return res.status(409).json({ error: 'This invoice number already exists.' });
    }

    res.status(500).json({ error: 'Unable to update invoice.' });
  }
});


/* Delete an invoice */
app.delete('/api/invoices/:id', async (req, res) => {
  const invoiceId = Number(req.params.id);

  if (!Number.isInteger(invoiceId) || invoiceId <= 0) {
    return res.status(400).json({ error: 'Invalid invoice ID.' });
  }

  try {
    const result = await pool.query(
      `DELETE FROM invoices
       WHERE invoice_id = $1
       RETURNING invoice_id`,
      [invoiceId]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Invoice not found.' });
    }

    res.json({ message: 'Invoice deleted successfully.' });
  } catch (error) {
    console.error('Delete invoice error:', error.message);
    res.status(500).json({ error: 'Unable to delete invoice.' });
  }
});




// Get procurement dashboard summary
app.get('/api/dashboard/summary', async (req, res) => {
  try {
    const result = await pool.query(`
      WITH receipt_totals AS (
        SELECT po_id, SUM(received_amount) AS received_amount
        FROM goods_receipts
        GROUP BY po_id
      ),
      invoice_totals AS (
        SELECT po_id, SUM(invoice_amount) AS invoice_amount
        FROM invoices
        GROUP BY po_id
      ),
      validation AS (
        SELECT
          po.po_id,
          po.expected_amount,
          r.received_amount,
          i.invoice_amount,
          CASE
            WHEN r.po_id IS NULL THEN 'Goods Not Received'
            WHEN i.po_id IS NULL THEN 'Invoice Missing'
            WHEN r.received_amount <> po.expected_amount
              THEN 'Receipt Mismatch'
            WHEN i.invoice_amount <> po.expected_amount
              THEN 'Invoice Mismatch'
            ELSE 'Matched'
          END AS validation_status
        FROM purchase_orders po
        LEFT JOIN receipt_totals r ON r.po_id = po.po_id
        LEFT JOIN invoice_totals i ON i.po_id = po.po_id
      )
      SELECT
        COUNT(*)::int AS total_orders,
        COALESCE(SUM(expected_amount), 0)::numeric
          AS total_procurement_value,
        COUNT(*) FILTER (
          WHERE validation_status = 'Matched'
        )::int AS matched_orders,
        COUNT(*) FILTER (
          WHERE validation_status <> 'Matched'
        )::int AS orders_with_exceptions
      FROM validation;
    `);

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Dashboard summary error:', error.message);
    res.status(500).json({
      error: 'Unable to load dashboard summary',
    });
  }
});



app.get('/api/dashboard/exceptions', async (req, res) => {
  try {
    const result = await pool.query(`
      WITH receipt_totals AS (
        SELECT po_id, SUM(received_amount) AS received_amount
        FROM goods_receipts
        GROUP BY po_id
      ),
      invoice_totals AS (
        SELECT po_id, SUM(invoice_amount) AS invoice_amount
        FROM invoices
        GROUP BY po_id
      ),
      po_validation AS (
        SELECT
          po.po_id,
          s.supplier_name,
          po.expected_amount AS po_amount,
          r.received_amount,
          i.invoice_amount
        FROM purchase_orders po
        JOIN suppliers s ON s.supplier_id = po.supplier_id
        LEFT JOIN receipt_totals r ON r.po_id = po.po_id
        LEFT JOIN invoice_totals i ON i.po_id = po.po_id
      ),
      exceptions AS (
        SELECT
          po_id, supplier_name, po_amount,
          received_amount, invoice_amount,
          'Goods Not Received' AS exception_reason
        FROM po_validation
        WHERE received_amount IS NULL

        UNION ALL

        SELECT
          po_id, supplier_name, po_amount,
          received_amount, invoice_amount,
          'Receipt Mismatch'
        FROM po_validation
        WHERE received_amount IS NOT NULL
          AND received_amount <> po_amount

        UNION ALL

        SELECT
          po_id, supplier_name, po_amount,
          received_amount, invoice_amount,
          'Invoice Missing'
        FROM po_validation
        WHERE invoice_amount IS NULL

        UNION ALL

        SELECT
          po_id, supplier_name, po_amount,
          received_amount, invoice_amount,
          'Invoice Mismatch'
        FROM po_validation
        WHERE invoice_amount IS NOT NULL
          AND invoice_amount <> po_amount
      )
      SELECT
        po_id,
        supplier_name,
        po_amount,
        COALESCE(received_amount, 0) AS received_amount,
        COALESCE(invoice_amount, 0) AS invoice_amount,
        exception_reason
      FROM exceptions
      ORDER BY po_id, exception_reason;
    `);

    res.json(result.rows);
  } catch (error) {
    console.error('Exception report error:', error.message);
    res.status(500).json({
      error: 'Unable to load procurement exceptions',
    });
  }
});





const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Procura API running at http://localhost:${PORT}`);
});

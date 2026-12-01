
import { useEffect, useState } from 'react';
import './index.css';

const API = 'http://localhost:5000';

const navigation = [
  { label: 'Dashboard', icon: '▦' },
  { label: 'Suppliers', icon: '♙' },
  { label: 'Purchase Orders', icon: '▤' },
  { label: 'Goods Receipts', icon: '📦' },
  { label: 'Invoices', icon: '▧' },
  { label: 'Reports', icon: '▥' },
];

const emptySupplierForm = {
  supplier_name: '',
  category: '',
  email: '',
};

const emptyPOForm = {
  supplier_id: '',
  expected_amount: '',
  status: 'Open',
};

const emptyReceiptForm = {
  po_id: '',
  received_amount: '',
};

const emptyInvoiceForm = {
  po_id: '',
  invoice_number: '',
  invoice_amount: '',
  status: 'Pending',
};

function App() {
  const [page, setPage] = useState('Dashboard');

  const [suppliers, setSuppliers] = useState([]);
  const [purchaseOrders, setPurchaseOrders] = useState([]);
  const [goodsReceipts, setGoodsReceipts] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [summary, setSummary] = useState(null);
  const [exceptions, setExceptions] = useState([]);

  const [search, setSearch] = useState('');
  const [poSearch, setPoSearch] = useState('');
  const [poStatusFilter, setPoStatusFilter] = useState('All');
  const [receiptSearch, setReceiptSearch] = useState('');
  const [invoiceSearch, setInvoiceSearch] = useState('');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [saving, setSaving] = useState(false);

  const [supplierForm, setSupplierForm] = useState(emptySupplierForm);
  const [editingSupplierId, setEditingSupplierId] = useState(null);
  const [supplierFormOpen, setSupplierFormOpen] = useState(false);

  const [poForm, setPoForm] = useState(emptyPOForm);
  const [editingPoId, setEditingPoId] = useState(null);
  const [poFormOpen, setPoFormOpen] = useState(false);

  const [receiptForm, setReceiptForm] = useState(emptyReceiptForm);
  const [editingReceiptId, setEditingReceiptId] = useState(null);
  const [receiptFormOpen, setReceiptFormOpen] = useState(false);

  const [invoiceForm, setInvoiceForm] = useState(emptyInvoiceForm);
  const [editingInvoiceId, setEditingInvoiceId] = useState(null);
  const [invoiceFormOpen, setInvoiceFormOpen] = useState(false);

  async function loadData() {
    setLoading(true);
    setError('');

    try {
      const [
        supplierRes,
        summaryRes,
        exceptionsRes,
        poRes,
        receiptsRes,
        invoicesRes,
      ] = await Promise.all([
        fetch(`${API}/api/suppliers`),
        fetch(`${API}/api/dashboard/summary`),
        fetch(`${API}/api/dashboard/exceptions`),
        fetch(`${API}/api/purchase-orders`),
        fetch(`${API}/api/goods-receipts`),
        fetch(`${API}/api/invoices`),
      ]);

      if (
        !supplierRes.ok ||
        !summaryRes.ok ||
        !exceptionsRes.ok ||
        !poRes.ok ||
        !receiptsRes.ok ||
        !invoicesRes.ok
      ) {
        throw new Error(
          'Unable to load all data. Check that your backend is running.'
        );
      }

      const [
        supplierData,
        summaryData,
        exceptionData,
        poData,
        receiptsData,
        invoicesData,
      ] = await Promise.all([
        supplierRes.json(),
        summaryRes.json(),
        exceptionsRes.json(),
        poRes.json(),
        receiptsRes.json(),
        invoicesRes.json(),
      ]);

      setSuppliers(supplierData);
      setSummary(summaryData);
      setExceptions(exceptionData);
      setPurchaseOrders(poData);
      setGoodsReceipts(receiptsData);
      setInvoices(invoicesData);
    } catch (err) {
      setError(err.message || 'Unable to connect to the server.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  const formatCurrency = (value) =>
    new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(Number(value || 0));

  const filteredSuppliers = suppliers.filter((supplier) =>
    `${supplier.supplier_name} ${supplier.category} ${supplier.email || ''}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const filteredPurchaseOrders = purchaseOrders.filter((po) => {
    const matchesSearch =
      `${po.po_id} ${po.supplier_name} ${po.status}`
        .toLowerCase()
        .includes(poSearch.toLowerCase());

    const matchesStatus =
      poStatusFilter === 'All' || po.status === poStatusFilter;

    return matchesSearch && matchesStatus;
  });

  // Supplier management

  function openAddSupplierForm() {
    setSupplierForm(emptySupplierForm);
    setEditingSupplierId(null);
    setError('');
    setNotice('');
    setSupplierFormOpen(true);
  }

  function openEditSupplierForm(supplier) {
    setSupplierForm({
      supplier_name: supplier.supplier_name || '',
      category: supplier.category || '',
      email: supplier.email || '',
    });

    setEditingSupplierId(supplier.supplier_id);
    setError('');
    setNotice('');
    setSupplierFormOpen(true);
  }

  async function handleSupplierSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');

    const payload = {
      supplier_name: supplierForm.supplier_name.trim(),
      category: supplierForm.category.trim(),
      email: supplierForm.email.trim(),
    };

    try {
      const response = await fetch(
        editingSupplierId
          ? `${API}/api/suppliers/${editingSupplierId}`
          : `${API}/api/suppliers`,
        {
          method: editingSupplierId ? 'PUT' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Unable to save supplier.');
      }

      setSupplierFormOpen(false);
      setNotice(
        editingSupplierId
          ? 'Supplier updated successfully.'
          : 'Supplier added successfully.'
      );

      await loadData();
    } catch (err) {
      setError(err.message || 'Unable to save supplier.');
    } finally {
      setSaving(false);
    }
  }

  async function deleteSupplier(supplier) {
    if (
      !window.confirm(
        `Delete supplier "${supplier.supplier_name}"? This cannot be undone.`
      )
    ) {
      return;
    }

    setError('');
    setNotice('');

    try {
      const response = await fetch(
        `${API}/api/suppliers/${supplier.supplier_id}`,
        { method: 'DELETE' }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Unable to delete supplier.');
      }

      setNotice('Supplier deleted successfully.');
      await loadData();
    } catch (err) {
      setError(err.message || 'Unable to delete supplier.');
    }
  }

  // Purchase order management

  function openAddPOForm() {
    setPoForm(emptyPOForm);
    setEditingPoId(null);
    setError('');
    setNotice('');
    setPoFormOpen(true);
  }

  function openEditPOForm(po) {
    setPoForm({
      supplier_id: String(po.supplier_id),
      expected_amount: String(po.expected_amount),
      status: po.status,
    });

    setEditingPoId(po.po_id);
    setError('');
    setNotice('');
    setPoFormOpen(true);
  }

  async function handlePOSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');

    const amount = Number(poForm.expected_amount);

    if (!Number.isFinite(amount) || amount <= 0) {
      setError('Enter an order amount greater than zero.');
      setSaving(false);
      return;
    }

    if (!poForm.supplier_id) {
      setError('Please select a supplier.');
      setSaving(false);
      return;
    }

    const payload = {
      supplier_id: Number(poForm.supplier_id),
      expected_amount: amount,
      status: poForm.status,
    };

    try {
      const response = await fetch(
        editingPoId
          ? `${API}/api/purchase-orders/${editingPoId}`
          : `${API}/api/purchase-orders`,
        {
          method: editingPoId ? 'PUT' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Unable to save purchase order.');
      }

      setPoFormOpen(false);
      setPoForm(emptyPOForm);
      setEditingPoId(null);

      setNotice(
        editingPoId
          ? 'Purchase order updated successfully.'
          : 'Purchase order created successfully.'
      );

      await loadData();
    } catch (err) {
      setError(err.message || 'Unable to save purchase order.');
    } finally {
      setSaving(false);
    }
  }

  async function deletePurchaseOrder(po) {
    if (
      !window.confirm(
        `Delete purchase order #${po.po_id}? This action cannot be undone.`
      )
    ) {
      return;
    }

    setError('');
    setNotice('');

    try {
      const response = await fetch(
        `${API}/api/purchase-orders/${po.po_id}`,
        { method: 'DELETE' }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Unable to delete purchase order.');
      }

      setNotice(`Purchase order #${po.po_id} deleted successfully.`);
      await loadData();
    } catch (err) {
      setError(err.message || 'Unable to delete purchase order.');
    }
  }

  const filteredGoodsReceipts = goodsReceipts.filter((receipt) =>
    `${receipt.receipt_id} ${receipt.po_id} ${receipt.supplier_name}`
      .toLowerCase()
      .includes(receiptSearch.toLowerCase())
  );

  const filteredInvoices = invoices.filter((invoice) =>
    `${invoice.invoice_id} ${invoice.po_id} ${invoice.invoice_number} ${invoice.supplier_name} ${invoice.status}`
      .toLowerCase()
      .includes(invoiceSearch.toLowerCase())
  );

  // Goods receipt management

  function openAddReceiptForm() {
    setReceiptForm(emptyReceiptForm);
    setEditingReceiptId(null);
    setError('');
    setNotice('');
    setReceiptFormOpen(true);
  }

  function openEditReceiptForm(receipt) {
    setReceiptForm({
      po_id: String(receipt.po_id),
      received_amount: String(receipt.received_amount),
    });
    setEditingReceiptId(receipt.receipt_id);
    setError('');
    setNotice('');
    setReceiptFormOpen(true);
  }

  async function handleReceiptSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');

    const poId = Number(receiptForm.po_id);
    const amount = Number(receiptForm.received_amount);

    if (!Number.isInteger(poId) || poId <= 0) {
      setError('Please select a valid purchase order.');
      setSaving(false);
      return;
    }

    if (!Number.isFinite(amount) || amount <= 0) {
      setError('Enter a received amount greater than zero.');
      setSaving(false);
      return;
    }

    try {
      const response = await fetch(
        editingReceiptId
          ? `${API}/api/goods-receipts/${editingReceiptId}`
          : `${API}/api/goods-receipts`,
        {
          method: editingReceiptId ? 'PUT' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            po_id: poId,
            received_amount: amount,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Unable to save goods receipt.');
      }

      setReceiptFormOpen(false);
      setReceiptForm(emptyReceiptForm);
      setEditingReceiptId(null);
      setNotice(
        editingReceiptId
          ? 'Goods receipt updated successfully.'
          : 'Goods receipt created successfully.'
      );
      await loadData();
    } catch (err) {
      setError(err.message || 'Unable to save goods receipt.');
    } finally {
      setSaving(false);
    }
  }

  async function deleteGoodsReceipt(receipt) {
    if (
      !window.confirm(
        `Delete goods receipt #${receipt.receipt_id} for purchase order #${receipt.po_id}? This cannot be undone.`
      )
    ) {
      return;
    }

    setError('');
    setNotice('');

    try {
      const response = await fetch(
        `${API}/api/goods-receipts/${receipt.receipt_id}`,
        { method: 'DELETE' }
      );
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Unable to delete goods receipt.');
      }

      setNotice(`Goods receipt #${receipt.receipt_id} deleted successfully.`);
      await loadData();
    } catch (err) {
      setError(err.message || 'Unable to delete goods receipt.');
    }
  }

  // Invoice management

  function openAddInvoiceForm() {
    setInvoiceForm({ ...emptyInvoiceForm, po_id: purchaseOrders[0] ? String(purchaseOrders[0].po_id) : '' });
    setEditingInvoiceId(null);
    setError('');
    setNotice('');
    setInvoiceFormOpen(true);
  }

  function openEditInvoiceForm(invoice) {
    setInvoiceForm({
      po_id: String(invoice.po_id),
      invoice_number: invoice.invoice_number || '',
      invoice_amount: String(invoice.invoice_amount ?? ''),
      status: invoice.status || 'Pending',
    });
    setEditingInvoiceId(invoice.invoice_id);
    setError('');
    setNotice('');
    setInvoiceFormOpen(true);
  }

  async function handleInvoiceSubmit(event) {
    event.preventDefault();
    const poId = Number(invoiceForm.po_id);
    const amount = Number(invoiceForm.invoice_amount);
    const invoiceNumber = invoiceForm.invoice_number.trim();

    if (!Number.isInteger(poId) || poId <= 0) {
      setError('Please select a valid purchase order.');
      return;
    }
    if (!invoiceNumber) {
      setError('Enter an invoice number.');
      return;
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      setError('Enter an invoice amount greater than zero.');
      return;
    }

    setSaving(true);
    setError('');
    setNotice('');
    try {
      const response = await fetch(
        editingInvoiceId
          ? `${API}/api/invoices/${editingInvoiceId}`
          : `${API}/api/invoices`,
        {
          method: editingInvoiceId ? 'PUT' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            po_id: poId,
            invoice_number: invoiceNumber,
            invoice_amount: amount,
            status: invoiceForm.status,
          }),
        }
      );
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Unable to save invoice.');

      setInvoiceFormOpen(false);
      setInvoiceForm(emptyInvoiceForm);
      setEditingInvoiceId(null);
      setNotice(editingInvoiceId ? 'Invoice updated successfully.' : 'Invoice added successfully.');
      await loadData();
    } catch (err) {
      setError(err.message || 'Unable to save invoice.');
    } finally {
      setSaving(false);
    }
  }

  async function deleteInvoice(invoice) {
    if (!window.confirm(`Delete invoice "${invoice.invoice_number}"? This cannot be undone.`)) return;
    setError('');
    setNotice('');
    try {
      const response = await fetch(`${API}/api/invoices/${invoice.invoice_id}`, { method: 'DELETE' });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Unable to delete invoice.');
      setNotice(`Invoice ${invoice.invoice_number} deleted successfully.`);
      await loadData();
    } catch (err) {
      setError(err.message || 'Unable to delete invoice.');
    }
  }

  function renderInvoices() {
    return (
      <section className="supplier-section">
        <div className="section-header">
          <div>
            <h2>Invoice Register</h2>
            <p>Record and manage supplier invoices against purchase orders.</p>
          </div>
          <button className="primary-button" type="button" onClick={openAddInvoiceForm} disabled={purchaseOrders.length === 0}>
            + Add Invoice
          </button>
        </div>

        {purchaseOrders.length === 0 && (
          <p className="status-message">Create a purchase order before adding an invoice.</p>
        )}

        <div className="filter-row">
          <input
            className="filter-control"
            type="search"
            placeholder="Search invoice number, PO ID or supplier..."
            aria-label="Search invoices"
            value={invoiceSearch}
            onChange={(event) => setInvoiceSearch(event.target.value)}
          />
          <span className="supplier-count">{filteredInvoices.length} invoices</span>
        </div>

        {loading ? (
          <p className="status-message">Loading invoices...</p>
        ) : filteredInvoices.length === 0 ? (
          <p className="empty-state">No matching invoices found.</p>
        ) : (
          <div className="table-container">
            <table className="supplier-table">
              <thead>
                <tr>
                  <th>Invoice ID</th>
                  <th>Invoice Number</th>
                  <th>PO ID</th>
                  <th>Supplier</th>
                  <th>Invoice Date</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredInvoices.map((invoice) => (
                  <tr key={invoice.invoice_id}>
                    <td className="supplier-id">#{invoice.invoice_id}</td>
                    <td className="supplier-name">{invoice.invoice_number}</td>
                    <td>#{invoice.po_id}</td>
                    <td>{invoice.supplier_name}</td>
                    <td>{invoice.invoice_date ? new Date(invoice.invoice_date).toLocaleDateString('en-IN') : '—'}</td>
                    <td>{formatCurrency(invoice.invoice_amount)}</td>
                    <td>
                      <span style={{ display: 'inline-block', padding: '5px 10px', borderRadius: 20, fontSize: 12, fontWeight: 700, background: invoice.status === 'Paid' ? '#dcfce7' : '#fef3c7', color: invoice.status === 'Paid' ? '#166534' : '#92400e' }}>
                        {invoice.status}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <button className="secondary-button" type="button" onClick={() => openEditInvoiceForm(invoice)}>Edit</button>
                        <button className="secondary-button" type="button" onClick={() => deleteInvoice(invoice)}>Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    );
  }

  function renderInvoiceForm() {
    return renderFormOverlay(
      editingInvoiceId ? `Edit Invoice #${editingInvoiceId}` : 'Add Invoice',
      () => setInvoiceFormOpen(false),
      <form onSubmit={handleInvoiceSubmit}>
        <div className="form-grid" style={{ marginTop: 22 }}>
          <div className="form-field" style={{ gridColumn: '1 / -1' }}>
            <label htmlFor="invoice-po">Purchase Order *</label>
            <select id="invoice-po" className="filter-control" required value={invoiceForm.po_id} onChange={(event) => setInvoiceForm({ ...invoiceForm, po_id: event.target.value })}>
              <option value="">Select a purchase order</option>
              {purchaseOrders.map((po) => (
                <option key={po.po_id} value={po.po_id}>PO #{po.po_id} — {po.supplier_name} ({formatCurrency(po.expected_amount)})</option>
              ))}
            </select>
          </div>
          <div className="form-field">
            <label htmlFor="invoice-number">Invoice number *</label>
            <input id="invoice-number" required maxLength={100} value={invoiceForm.invoice_number} onChange={(event) => setInvoiceForm({ ...invoiceForm, invoice_number: event.target.value })} placeholder="e.g. INV-1006" />
          </div>
          <div className="form-field">
            <label htmlFor="invoice-amount">Invoice amount (INR) *</label>
            <input id="invoice-amount" type="number" min="0.01" step="0.01" required value={invoiceForm.invoice_amount} onChange={(event) => setInvoiceForm({ ...invoiceForm, invoice_amount: event.target.value })} placeholder="e.g. 18000" />
          </div>
          <div className="form-field" style={{ gridColumn: '1 / -1' }}>
            <label htmlFor="invoice-status">Payment status *</label>
            <select id="invoice-status" className="filter-control" required value={invoiceForm.status} onChange={(event) => setInvoiceForm({ ...invoiceForm, status: event.target.value })}>
              <option value="Pending">Pending</option>
              <option value="Paid">Paid</option>
            </select>
          </div>
        </div>
        <div className="form-actions">
          <button className="secondary-button" type="button" onClick={() => setInvoiceFormOpen(false)} disabled={saving}>Cancel</button>
          <button className="primary-button" type="submit" disabled={saving}>
            {saving ? 'Saving...' : editingInvoiceId ? 'Save Changes' : 'Add Invoice'}
          </button>
        </div>
      </form>
    );
  }

  // Exception CSV export

  function exportExceptions() {
    const headers = [
      'PO ID',
      'Supplier',
      'PO Amount',
      'Received Amount',
      'Invoice Amount',
      'Exception',
    ];

    const rows = exceptions.map((item) => [
      item.po_id,
      item.supplier_name,
      item.po_amount,
      item.received_amount,
      item.invoice_amount,
      item.exception_reason,
    ]);

    const csvCell = (value) =>
      `"${String(value ?? '').replace(/"/g, '""')}"`;

    const csv = [headers, ...rows]
      .map((row) => row.map(csvCell).join(','))
      .join('\r\n');

    const url = URL.createObjectURL(
      new Blob(['\uFEFF' + csv], {
        type: 'text/csv;charset=utf-8;',
      })
    );

    const link = document.createElement('a');
    link.href = url;
    link.download = 'procura-exceptions.csv';
    link.click();
    URL.revokeObjectURL(url);
  }

  const metrics = [
    {
      label: 'Total Purchase Orders',
      value: summary?.total_orders ?? '—',
      icon: '▤',
      color: 'blue',
    },
    {
      label: 'Procurement Value',
      value: summary
        ? formatCurrency(summary.total_procurement_value)
        : '—',
      icon: '₹',
      color: 'purple',
    },
    {
      label: 'Matched Orders',
      value: summary?.matched_orders ?? '—',
      icon: '✓',
      color: 'green',
    },
    {
      label: 'Orders with Exceptions',
      value: summary?.orders_with_exceptions ?? '—',
      icon: '!',
      color: 'red',
    },
  ];

  function renderDashboard() {
    return (
      <>
        <section className="intro">
          <p className="eyebrow">PROCUREMENT OVERVIEW</p>
          <h1>Procurement at a glance</h1>
          <p className="intro-description">
            Monitor purchase orders, suppliers and matching exceptions.
          </p>
        </section>

        <section className="metrics-grid">
          {metrics.map((metric) => (
            <article className="metric-card" key={metric.label}>
              <div className={`metric-icon ${metric.color}`}>
                {metric.icon}
              </div>
              <p className="metric-label">{metric.label}</p>
              <h2 className="metric-value">
                {loading ? '...' : metric.value}
              </h2>
              <p className="metric-note">
                {loading ? 'Loading data...' : 'Based on current records'}
              </p>
            </article>
          ))}
        </section>

        <section className="supplier-section">
          <div className="section-header">
            <div>
              <h2>Procurement Exceptions</h2>
              <p>Issues found during purchase order validation.</p>
            </div>
            <button
              className="primary-button"
              type="button"
              onClick={exportExceptions}
            >
              ↓ Export CSV
            </button>
          </div>

          {loading ? (
            <p className="status-message">Loading exceptions...</p>
          ) : exceptions.length === 0 ? (
            <p className="empty-state">No procurement exceptions found.</p>
          ) : (
            <div className="table-container">
              <table className="supplier-table">
                <thead>
                  <tr>
                    <th>PO ID</th>
                    <th>Supplier</th>
                    <th>PO Amount</th>
                    <th>Received</th>
                    <th>Invoice</th>
                    <th>Exception</th>
                  </tr>
                </thead>
                <tbody>
                  {exceptions.map((item, index) => (
                    <tr
                      key={`${item.po_id}-${item.exception_reason}-${index}`}
                    >
                      <td>#{item.po_id}</td>
                      <td className="supplier-name">{item.supplier_name}</td>
                      <td>{formatCurrency(item.po_amount)}</td>
                      <td>{formatCurrency(item.received_amount)}</td>
                      <td>{formatCurrency(item.invoice_amount)}</td>
                      <td>
                        <span className="category-badge">
                          {item.exception_reason}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </>
    );
  }

  function renderSuppliers() {
    return (
      <section className="supplier-section">
        <div className="section-header">
          <div>
            <h2>Supplier Directory</h2>
            <p>Add, edit, search and manage supplier records.</p>
          </div>
          <button
            className="primary-button"
            type="button"
            onClick={openAddSupplierForm}
          >
            + Add Supplier
          </button>
        </div>

        <div className="search-box">
          <span className="search-icon" aria-hidden="true">⌕</span>
          <input
            type="search"
            aria-label="Search suppliers"
            placeholder="Search by name, category or email..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          {search && (
            <button
              className="clear-search"
              type="button"
              onClick={() => setSearch('')}
              aria-label="Clear search"
            >
              ×
            </button>
          )}
        </div>

        <div className="table-container">
          <table className="supplier-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Supplier</th>
                <th>Category</th>
                <th>Email</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredSuppliers.map((supplier) => (
                <tr key={supplier.supplier_id}>
                  <td className="supplier-id">#{supplier.supplier_id}</td>
                  <td className="supplier-name">{supplier.supplier_name}</td>
                  <td>
                    <span className="category-badge">
                      {supplier.category}
                    </span>
                  </td>
                  <td className="supplier-email">{supplier.email || '—'}</td>
                  <td>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button
                        className="secondary-button"
                        type="button"
                        onClick={() => openEditSupplierForm(supplier)}
                      >
                        Edit
                      </button>
                      <button
                        className="secondary-button"
                        type="button"
                        onClick={() => deleteSupplier(supplier)}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {filteredSuppliers.length === 0 && (
            <p className="empty-state">No matching suppliers found.</p>
          )}
        </div>
      </section>
    );
  }

  function renderPurchaseOrders() {
    return (
      <section className="supplier-section">
        <div className="section-header">
          <div>
            <h2>Purchase Order Register</h2>
            <p>Create, search, update and manage purchase orders.</p>
          </div>
          <button
            className="primary-button"
            type="button"
            onClick={openAddPOForm}
            disabled={suppliers.length === 0}
          >
            + New Purchase Order
          </button>
        </div>

        {suppliers.length === 0 && (
          <p className="status-message">
            Add a supplier before creating a purchase order.
          </p>
        )}

        <div className="filter-row">
          <input
            className="filter-control"
            type="search"
            placeholder="Search PO ID or supplier..."
            aria-label="Search purchase orders"
            value={poSearch}
            onChange={(event) => setPoSearch(event.target.value)}
          />

          <select
            className="filter-control"
            aria-label="Filter by order status"
            value={poStatusFilter}
            onChange={(event) => setPoStatusFilter(event.target.value)}
          >
            <option value="All">All statuses</option>
            <option value="Open">Open</option>
            <option value="Closed">Closed</option>
          </select>

          <span className="supplier-count">
            {filteredPurchaseOrders.length} orders
          </span>
        </div>

        {loading ? (
          <p className="status-message">Loading purchase orders...</p>
        ) : filteredPurchaseOrders.length === 0 ? (
          <p className="empty-state">No matching purchase orders found.</p>
        ) : (
          <div className="table-container">
            <table className="supplier-table">
              <thead>
                <tr>
                  <th>PO ID</th>
                  <th>Supplier</th>
                  <th>Expected Amount</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredPurchaseOrders.map((po) => (
                  <tr key={po.po_id}>
                    <td className="supplier-id">#{po.po_id}</td>
                    <td className="supplier-name">{po.supplier_name}</td>
                    <td>{formatCurrency(po.expected_amount)}</td>
                    <td>
                      <span
                        style={{
                          display: 'inline-block',
                          padding: '5px 10px',
                          borderRadius: 20,
                          fontSize: 12,
                          fontWeight: 700,
                          background:
                            po.status === 'Open' ? '#dbeafe' : '#dcfce7',
                          color:
                            po.status === 'Open' ? '#1d4ed8' : '#166534',
                        }}
                      >
                        {po.status}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <button
                          className="secondary-button"
                          type="button"
                          onClick={() => openEditPOForm(po)}
                        >
                          Edit
                        </button>
                        <button
                          className="secondary-button"
                          type="button"
                          onClick={() => deletePurchaseOrder(po)}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    );
  }

  function renderFormOverlay(title, onClose, children) {
    return (
      <div
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 10,
          display: 'grid',
          placeItems: 'center',
          padding: 16,
          background: 'rgba(15, 23, 42, 0.5)',
        }}
      >
        <section
          className="supplier-section"
          style={{
            width: '100%',
            maxWidth: 540,
            maxHeight: '90vh',
            overflowY: 'auto',
          }}
          role="dialog"
          aria-modal="true"
          aria-label={title}
        >
          <div className="section-header">
            <div>
              <h2>{title}</h2>
              <p>Complete the required fields below.</p>
            </div>
            <button
              className="secondary-button"
              type="button"
              onClick={onClose}
              disabled={saving}
            >
              Close
            </button>
          </div>
          {children}
        </section>
      </div>
    );
  }

  function renderSupplierForm() {
    return renderFormOverlay(
      editingSupplierId ? 'Edit Supplier' : 'Add Supplier',
      () => setSupplierFormOpen(false),
      <form onSubmit={handleSupplierSubmit}>
        <div className="form-grid" style={{ marginTop: 22 }}>
          <div className="form-field">
            <label htmlFor="supplier-name">Supplier name *</label>
            <input
              id="supplier-name"
              required
              maxLength={150}
              value={supplierForm.supplier_name}
              onChange={(event) =>
                setSupplierForm({
                  ...supplierForm,
                  supplier_name: event.target.value,
                })
              }
              placeholder="e.g. ABC Technologies"
            />
          </div>

          <div className="form-field">
            <label htmlFor="supplier-category">Category *</label>
            <input
              id="supplier-category"
              required
              maxLength={100}
              value={supplierForm.category}
              onChange={(event) =>
                setSupplierForm({
                  ...supplierForm,
                  category: event.target.value,
                })
              }
              placeholder="e.g. IT Services"
            />
          </div>

          <div className="form-field" style={{ gridColumn: '1 / -1' }}>
            <label htmlFor="supplier-email">Email</label>
            <input
              id="supplier-email"
              type="email"
              maxLength={254}
              value={supplierForm.email}
              onChange={(event) =>
                setSupplierForm({
                  ...supplierForm,
                  email: event.target.value,
                })
              }
              placeholder="supplier@example.com"
            />
          </div>
        </div>

        <div className="form-actions">
          <button
            className="secondary-button"
            type="button"
            onClick={() => setSupplierFormOpen(false)}
            disabled={saving}
          >
            Cancel
          </button>
          <button
            className="primary-button"
            type="submit"
            disabled={saving}
          >
            {saving
              ? 'Saving...'
              : editingSupplierId
                ? 'Save Changes'
                : 'Add Supplier'}
          </button>
        </div>
      </form>
    );
  }

  function renderPOForm() {
    return renderFormOverlay(
      editingPoId ? `Edit Purchase Order #${editingPoId}` : 'New Purchase Order',
      () => setPoFormOpen(false),
      <form onSubmit={handlePOSubmit}>
        <div className="form-grid" style={{ marginTop: 22 }}>
          <div className="form-field" style={{ gridColumn: '1 / -1' }}>
            <label htmlFor="po-supplier">Supplier *</label>
            <select
              id="po-supplier"
              className="filter-control"
              required
              value={poForm.supplier_id}
              onChange={(event) =>
                setPoForm({ ...poForm, supplier_id: event.target.value })
              }
            >
              <option value="">Select a supplier</option>
              {suppliers.map((supplier) => (
                <option
                  key={supplier.supplier_id}
                  value={supplier.supplier_id}
                >
                  {supplier.supplier_name}
                </option>
              ))}
            </select>
          </div>

          <div className="form-field">
            <label htmlFor="po-amount">Expected amount (INR) *</label>
            <input
              id="po-amount"
              type="number"
              min="0.01"
              step="0.01"
              required
              value={poForm.expected_amount}
              onChange={(event) =>
                setPoForm({
                  ...poForm,
                  expected_amount: event.target.value,
                })
              }
              placeholder="e.g. 25000"
            />
          </div>

          <div className="form-field">
            <label htmlFor="po-status">Status *</label>
            <select
              id="po-status"
              className="filter-control"
              required
              value={poForm.status}
              onChange={(event) =>
                setPoForm({ ...poForm, status: event.target.value })
              }
            >
              <option value="Open">Open</option>
              <option value="Closed">Closed</option>
            </select>
          </div>
        </div>

        <div className="form-actions">
          <button
            className="secondary-button"
            type="button"
            onClick={() => setPoFormOpen(false)}
            disabled={saving}
          >
            Cancel
          </button>
          <button
            className="primary-button"
            type="submit"
            disabled={saving}
          >
            {saving
              ? 'Saving...'
              : editingPoId
                ? 'Save Changes'
                : 'Create Purchase Order'}
          </button>
        </div>
      </form>
    );
  }

  function renderGoodsReceipts() {
    return (
      <section className="supplier-section">
        <div className="section-header">
          <div>
            <h2>Goods Receipt Register</h2>
            <p>Record and manage goods received against purchase orders.</p>
          </div>
          <button
            className="primary-button"
            type="button"
            onClick={openAddReceiptForm}
            disabled={purchaseOrders.length === 0}
          >
            + Add Goods Receipt
          </button>
        </div>

        {purchaseOrders.length === 0 && (
          <p className="status-message">
            Create a purchase order before adding a goods receipt.
          </p>
        )}

        <div className="filter-row">
          <input
            className="filter-control"
            type="search"
            placeholder="Search receipt ID, PO ID or supplier..."
            aria-label="Search goods receipts"
            value={receiptSearch}
            onChange={(event) => setReceiptSearch(event.target.value)}
          />
          <span className="supplier-count">
            {filteredGoodsReceipts.length} receipts
          </span>
        </div>

        {loading ? (
          <p className="status-message">Loading goods receipts...</p>
        ) : filteredGoodsReceipts.length === 0 ? (
          <p className="empty-state">No matching goods receipts found.</p>
        ) : (
          <div className="table-container">
            <table className="supplier-table">
              <thead>
                <tr>
                  <th>Receipt ID</th>
                  <th>PO ID</th>
                  <th>Supplier</th>
                  <th>Received Amount</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredGoodsReceipts.map((receipt) => (
                  <tr key={receipt.receipt_id}>
                    <td className="supplier-id">#{receipt.receipt_id}</td>
                    <td>#{receipt.po_id}</td>
                    <td className="supplier-name">{receipt.supplier_name}</td>
                    <td>{formatCurrency(receipt.received_amount)}</td>
                    <td>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <button
                          className="secondary-button"
                          type="button"
                          onClick={() => openEditReceiptForm(receipt)}
                        >
                          Edit
                        </button>
                        <button
                          className="secondary-button"
                          type="button"
                          onClick={() => deleteGoodsReceipt(receipt)}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    );
  }

  function renderReceiptForm() {
    return renderFormOverlay(
      editingReceiptId
        ? `Edit Goods Receipt #${editingReceiptId}`
        : 'Add Goods Receipt',
      () => setReceiptFormOpen(false),
      <form onSubmit={handleReceiptSubmit}>
        <div className="form-grid" style={{ marginTop: 22 }}>
          <div className="form-field" style={{ gridColumn: '1 / -1' }}>
            <label htmlFor="receipt-po">Purchase Order *</label>
            <select
              id="receipt-po"
              className="filter-control"
              required
              value={receiptForm.po_id}
              onChange={(event) =>
                setReceiptForm({ ...receiptForm, po_id: event.target.value })
              }
            >
              <option value="">Select a purchase order</option>
              {purchaseOrders.map((po) => (
                <option key={po.po_id} value={po.po_id}>
                  PO #{po.po_id} — {po.supplier_name} (
                  {formatCurrency(po.expected_amount)})
                </option>
              ))}
            </select>
          </div>

          <div className="form-field" style={{ gridColumn: '1 / -1' }}>
            <label htmlFor="receipt-amount">Received amount (INR) *</label>
            <input
              id="receipt-amount"
              type="number"
              min="0.01"
              step="0.01"
              required
              value={receiptForm.received_amount}
              onChange={(event) =>
                setReceiptForm({
                  ...receiptForm,
                  received_amount: event.target.value,
                })
              }
              placeholder="e.g. 20000"
            />
          </div>
        </div>

        <div className="form-actions">
          <button
            className="secondary-button"
            type="button"
            onClick={() => setReceiptFormOpen(false)}
            disabled={saving}
          >
            Cancel
          </button>
          <button className="primary-button" type="submit" disabled={saving}>
            {saving
              ? 'Saving...'
              : editingReceiptId
                ? 'Save Changes'
                : 'Add Goods Receipt'}
          </button>
        </div>
      </form>
    );
  }

  function renderComingSoon() {
    return (
      <section className="supplier-section">
        <div className="empty-state">
          <h2>{page}</h2>
          <p>
            This module will be connected to PostgreSQL in the next development
            phase.
          </p>
        </div>
      </section>
    );
  }

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-icon">P</span>
          <span>Procura</span>
        </div>

        <div className="sidebar-label">WORKSPACE</div>

        <nav className="sidebar-nav" aria-label="Main navigation">
          {navigation.map((item) => (
            <button
              key={item.label}
              type="button"
              className={`nav-item ${page === item.label ? 'active' : ''}`}
              onClick={() => {
                setPage(item.label);
                setNotice('');
                setError('');
              }}
            >
              <span className="nav-icon">{item.icon}</span>
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div>Procurement Data Quality</div>
          <div>PostgreSQL connected</div>
        </div>
      </aside>

      <main className="app-main">
        <header className="app-header">
          <div>
            <h1>{page}</h1>
            <p>Procura / {page}</p>
          </div>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <span className="live-badge">
              <span className="live-dot" />
              {error ? 'Check connection' : 'Live database'}
            </span>
            <button
              className="secondary-button"
              type="button"
              onClick={loadData}
              disabled={loading || saving}
            >
              {loading ? 'Loading...' : '↻ Refresh'}
            </button>
          </div>
        </header>

        {error && <div className="error-message">{error}</div>}

        {notice && (
          <div
            style={{
              marginBottom: 20,
              padding: 13,
              color: '#166534',
              background: '#dcfce7',
              borderRadius: 9,
              fontSize: 13,
            }}
            role="status"
          >
            {notice}
          </div>
        )}

        {page === 'Dashboard' && renderDashboard()}
        {page === 'Suppliers' && renderSuppliers()}
        {page === 'Purchase Orders' && renderPurchaseOrders()}
        {page === 'Goods Receipts' && renderGoodsReceipts()}
        {page === 'Invoices' && renderInvoices()}
        {page === 'Reports' && renderComingSoon()}

        <footer className="footer">
          <span>Procura</span>
          <span>Procurement data validation and monitoring</span>
        </footer>
      </main>

      {supplierFormOpen && renderSupplierForm()}
      {poFormOpen && renderPOForm()}
      {receiptFormOpen && renderReceiptForm()}
      {invoiceFormOpen && renderInvoiceForm()}
    </div>
  );
}

export default App;

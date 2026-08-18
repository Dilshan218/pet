import { useState, useEffect } from 'react';
import { billing } from '../services/api';
import * as XLSX from 'xlsx';

export default function Dashboard() {
  const [stats, setStats] = useState({
    totalProducts: 0,
    totalBills: 0,
    todayBills: 0,
    totalRevenue: 0,
    todayRevenue: 0,
    lowStockProducts: [],
    expiringSoonProducts: [],
    expiredProducts: []
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    billing.getStats()
      .then(({ data }) => setStats(data))
      .catch(() => { })
      .finally(() => setLoading(false));
  }, []);

  const exportToExcel = (data, filename) => {
    if (!data || data.length === 0) return;
    
    // Map the backend data precisely to the requested Excel columns
    const formattedData = data.map(item => ({
      'Name': item.name,
      'Price': Number(item.price) || 0,
      'Stock': item.stock,
      'Category': item.category || 'Pet Foods',
      'Manufacturing Date': item.manufacturing_date ? new Date(item.manufacturing_date).toISOString().slice(0,10) : '',
      'Expiry Date': item.expiry_date ? new Date(item.expiry_date).toISOString().slice(0,10) : ''
    }));

    const worksheet = XLSX.utils.json_to_sheet(formattedData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Products");
    XLSX.writeFile(workbook, filename);
  };

  if (loading) return <p>Loading dashboard…</p>;

  return (
    <>
      <h2 style={{ marginBottom: '1rem' }}>Dashboard</h2>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="value">{stats.totalProducts}</div>
          <div className="label">Total Products</div>
        </div>
        <div className="stat-card">
          <div className="value">{stats.totalBills}</div>
          <div className="label">Total Bills</div>
        </div>
        <div className="stat-card">
          <div className="value">{stats.todayBills}</div>
          <div className="label">Today&apos;s Bills</div>
        </div>
        <div className="stat-card">
          <div className="value">₹{Number(stats.totalRevenue).toFixed(2)}</div>
          <div className="label">Total Revenue</div>
        </div>
        <div className="stat-card">
          <div className="value">₹{Number(stats.todayRevenue).toFixed(2)}</div>
          <div className="label">Today&apos;s Revenue</div>
        </div>
      </div>
      <div className="card">
        <p style={{ color: '#666' }}>
          Use the sidebar to manage Products, create Billing, or record Vaccinations.
        </p>
      </div>
      
      <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
        <div className="card low-stock-alert" style={{ flex: 1, border: '1px solid #ff9800', backgroundColor: '#fff8e1', margin: 0 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
            <h3 style={{ margin: 0, color: '#d32f2f' }}>⚠ Products running low in stock</h3>
            {stats.lowStockProducts?.length > 0 && (
              <button 
                className="btn" 
                style={{ backgroundColor: '#28a745', color: '#fff', padding: '0.25rem 0.5rem', fontSize: '0.85rem' }}
                onClick={() => exportToExcel(stats.lowStockProducts, 'low_stock_products.xlsx')}
              >
                Download Excel
              </button>
            )}
          </div>
          {(!stats.lowStockProducts || stats.lowStockProducts.length === 0) ? (
            <p style={{ margin: 0 }}>No low stock products.</p>
          ) : (
            <table style={{ margin: 0 }}>
              <thead>
                <tr>
                  <th>Product Name</th>
                  <th>Current Stock</th>
                </tr>
              </thead>
              <tbody>
                {stats.lowStockProducts.map((p) => (
                  <tr key={p.id}>
                    <td>{p.name}</td>
                    <td>{p.stock}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="card" style={{ flex: 1, border: '1px solid #ff9800', backgroundColor: '#fff8e1', margin: 0 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
            <h3 style={{ margin: 0, color: '#d32f2f' }}>⚠ Products Expiring Within 10 Days</h3>
            {stats.expiringSoonProducts?.length > 0 && (
              <button 
                className="btn" 
                style={{ backgroundColor: '#28a745', color: '#fff', padding: '0.25rem 0.5rem', fontSize: '0.85rem' }}
                onClick={() => exportToExcel(stats.expiringSoonProducts, 'expiring_products.xlsx')}
              >
                Download Excel
              </button>
            )}
          </div>
          {(!stats.expiringSoonProducts || stats.expiringSoonProducts.length === 0) ? (
            <p style={{ margin: 0 }}>No products expiring soon.</p>
          ) : (
            <table style={{ margin: 0 }}>
              <thead>
                <tr>
                  <th>Product Name</th>
                  <th>Expiry Date</th>
                  <th>Days Left</th>
                </tr>
              </thead>
              <tbody>
                {stats.expiringSoonProducts.map((p) => {
                  const daysLeft = Math.ceil((new Date(p.expiry_date) - new Date()) / (1000 * 60 * 60 * 24));
                  return (
                    <tr key={p.id}>
                      <td>{p.name}</td>
                      <td>{new Date(p.expiry_date).toLocaleDateString('en-GB')}</td>
                      <td>{daysLeft} days</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
        <div className="card" style={{ flex: 1, border: '1px solid #d32f2f', backgroundColor: '#ffebee', margin: 0 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
            <h3 style={{ margin: 0, color: '#b71c1c' }}>❌ Expired Products</h3>
            {stats.expiredProducts?.length > 0 && (
              <button 
                className="btn" 
                style={{ backgroundColor: '#28a745', color: '#fff', padding: '0.25rem 0.5rem', fontSize: '0.85rem' }}
                onClick={() => exportToExcel(stats.expiredProducts, 'expired_products.xlsx')}
              >
                Download Excel
              </button>
            )}
          </div>
          {(!stats.expiredProducts || stats.expiredProducts.length === 0) ? (
            <p style={{ margin: 0 }}>No expired products.</p>
          ) : (
            <table style={{ margin: 0 }}>
              <thead>
                <tr>
                  <th>Product Name</th>
                  <th>Expired On</th>
                  <th>Stock In Hand</th>
                </tr>
              </thead>
              <tbody>
                {stats.expiredProducts.map((p) => (
                  <tr key={p.id}>
                    <td>{p.name}</td>
                    <td style={{ color: '#d32f2f', fontWeight: 'bold' }}>{new Date(p.expiry_date).toLocaleDateString('en-GB')}</td>
                    <td>{p.stock}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </>
  );
}

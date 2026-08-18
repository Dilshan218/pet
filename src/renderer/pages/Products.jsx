import { useState, useEffect, useRef } from 'react';
import { products as productsApi } from '../services/api';
import * as XLSX from 'xlsx';
import { toast } from 'react-toastify';
import ProductTable from '../components/ProductTable';

const LOW_STOCK_THRESHOLD = 5;

export default function Products() {
  const [list, setList] = useState([]);
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [stock, setStock] = useState('0');
  const [category, setCategory] = useState('Pet Foods');
  const [manufacturingDate, setManufacturingDate] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [isNewItem, setIsNewItem] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [editForm, setEditForm] = useState({ name: '', price: '', stock: '0', category: 'Pet Foods', manufacturingDate: '', expiryDate: '' });
  const fileInputRef = useRef(null);

  const load = () => {
    productsApi.getAll()
      .then(({ data }) => setList(data))
      .catch(() => setList([]));
  };

  useEffect(() => load(), []);

  const handleAdd = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await productsApi.create({ 
        name, 
        price: Number(price) || 0, 
        stock: Number(stock) || 0,
        category,
        manufacturing_date: manufacturingDate || null,
        expiry_date: expiryDate || null
      });
      if (isNewItem) {
        setIsNewItem(false);
      }
      setName('');
      setPrice('');
      setStock('0');
      setCategory('Pet Foods');
      setManufacturingDate('');
      setExpiryDate('');
      toast.success("Product added successfully");
      load();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to add product');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this product?')) return;
    try {
      await productsApi.delete(id);
      load();
      if (editingId === id) setEditingId(null);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to delete');
    }
  };

  const handleEdit = (p) => {
    setEditingId(p.id);
    setEditForm({ 
      name: p.name, 
      price: String(p.price), 
      stock: String(p.stock),
      category: p.category || 'Pet Foods',
      manufacturingDate: p.manufacturingDate ? p.manufacturingDate.substring(0, 10) : '',
      expiryDate: p.expiryDate ? p.expiryDate.substring(0, 10) : ''
    });
  };

  const handleEditChange = (field, value) => {
    setEditForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSaveEdit = async (id) => {
    setError('');
    setLoading(true);
    try {
      await productsApi.update(id, {
        name: editForm.name,
        price: Number(editForm.price) || 0,
        stock: Number(editForm.stock) || 0,
        category: editForm.category,
        manufacturing_date: editForm.manufacturingDate || null,
        expiry_date: editForm.expiryDate || null,
      });
      setEditingId(null);
      load();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to update product');
    } finally {
      setLoading(false);
    }
  };

  const handleCancelEdit = () => {
    setEditingId(null);
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const data = await file.arrayBuffer();
      const workbook = XLSX.read(data);
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      const rows = XLSX.utils.sheet_to_json(worksheet);

      if (rows.length === 0) {
        throw new Error('The uploaded Excel file is empty.');
      }

      let successCount = 0;
      let failureCount = 0;

      for (const row of rows) {
        // Map Excel headers to payload
        // Expected Columns: Name | Price | Stock | Category | Manufacturing Date | Expiry Date
        const name = row['Name'] || row['name'];
        const price = parseFloat(row['Price'] || row['price']);
        const stock = parseInt(row['Stock'] || row['stock']) || 0;
        const category = row['Category'] || row['category'] || 'Pet Foods';

        if (!name || isNaN(price)) {
          failureCount++;
          continue; // Skip invalid rows
        }

        let mfgDate = null;
        let expDate = null;

        if (category !== 'Accessories') {
          const rawMfg = row['Manufacturing Date'] || row['manufacturing_date'] || row['mfg_date'];
          const rawExp = row['Expiry Date'] || row['expiry_date'] || row['exp_date'];

          if (rawMfg) {
            const dateObj = new Date(rawMfg);
            if (!isNaN(dateObj.getTime())) mfgDate = dateObj.toISOString().slice(0, 10);
          }
          if (rawExp) {
            const dateObj = new Date(rawExp);
            if (!isNaN(dateObj.getTime())) expDate = dateObj.toISOString().slice(0, 10);
          }
        }

        try {
          await productsApi.create({
            name,
            price,
            stock,
            category,
            manufacturing_date: mfgDate,
            expiry_date: expDate
          });
          successCount++;
        } catch (apiErr) {
          console.error("Failed importing row:", row, apiErr);
          failureCount++;
        }
      }

      toast.success("Products imported successfully");
      load(); 
    } catch (err) {
      console.error(err);
      setError('Failed to parse the Excel file. Please ensure it follows the correct column format.');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
      setLoading(false);
    }
  };

  const today = new Date().toISOString().split('T')[0];
  const lowStockCount = list.filter((p) => Number(p.stock) < LOW_STOCK_THRESHOLD).length;
  const expiredCount = list.filter((p) => p.expiryDate && p.expiryDate.split('T')[0] <= today).length;
  const uniqueProductNames = [...new Set(list.map(p => p.name))].sort();

  return (
    <>
      <h2 style={{ marginBottom: '1rem' }}>Products</h2>
      {(lowStockCount > 0 || expiredCount > 0) && (
        <div className={`card ${expiredCount > 0 ? 'row-expired' : 'low-stock-alert'}`} style={{ borderLeft: '4px solid', borderLeftColor: expiredCount > 0 ? '#ff4d4f' : '#fa8c16', padding: '1rem' }}>
          {lowStockCount > 0 && <div><strong>Low stock:</strong> {lowStockCount} product(s) with stock &lt; {LOW_STOCK_THRESHOLD}.</div>}
          {expiredCount > 0 && <div><strong>Expired:</strong> {expiredCount} product(s) have expired.</div>}
          <div style={{ fontSize: '0.9rem', marginTop: '0.25rem', color: '#666' }}>Affected products are highlighted below.</div>
        </div>
      )}
      <div className="card">
        <form onSubmit={handleAdd} style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <div className="form-group" style={{ marginBottom: 0, position: 'relative' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <label>Name</label>
              <button 
                type="button" 
                onClick={() => {
                  setIsNewItem(!isNewItem);
                  setName('');
                }}
                className="btn"
                style={{
                  fontSize: '0.75rem', 
                  padding: '2px 6px', 
                  backgroundColor: isNewItem ? '#6c757d' : '#17a2b8', 
                  color: '#fff',
                  border: 'none',
                  borderRadius: '3px'
                }}
              >
                {isNewItem ? 'Cancel New' : '+ New Item'}
              </button>
            </div>
            
            {!isNewItem ? (
              <div style={{ position: 'relative' }}>
                <input
                  type="text"
                  placeholder="Select or type existing product..."
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    setShowDropdown(true);
                  }}
                  onFocus={() => setShowDropdown(true)}
                  onBlur={() => setShowDropdown(false)}
                  required
                  style={{ width: '100%', padding: '0.35rem', border: '1px solid #d9d9d9', borderRadius: 4 }}
                />
                {showDropdown && (
                  <ul style={{
                    position: 'absolute',
                    top: '100%',
                    left: 0,
                    right: 0,
                    zIndex: 10,
                    backgroundColor: '#fff',
                    border: '1px solid #d9d9d9',
                    borderRadius: 4,
                    maxHeight: '200px',
                    overflowY: 'auto',
                    margin: 0,
                    padding: 0,
                    listStyle: 'none',
                    boxShadow: '0 4px 6px rgba(0,0,0,0.1)'
                  }}>
                    {uniqueProductNames
                      .filter((n) => n.toLowerCase().includes(name.toLowerCase()))
                      .map((n, idx) => (
                        <li
                          key={idx}
                          onMouseDown={(e) => {
                            e.preventDefault();
                            setName(n);
                            setShowDropdown(false);
                          }}
                          style={{
                            padding: '0.4rem 0.5rem',
                            cursor: 'pointer',
                            borderBottom: '1px solid #eee',
                            fontSize: '0.9rem'
                          }}
                          onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f5f5f5'}
                          onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                        >
                          {n}
                        </li>
                    ))}
                    {uniqueProductNames.filter((n) => n.toLowerCase().includes(name.toLowerCase())).length === 0 && (
                      <li style={{ padding: '0.4rem 0.5rem', color: '#999', fontSize: '0.9rem' }}>No products found</li>
                    )}
                  </ul>
                )}
              </div>
            ) : (
              <input 
                value={name} 
                onChange={(e) => setName(e.target.value)} 
                required 
                placeholder="Type new product name"
                style={{ padding: '0.35rem', width: '100%' }}
              />
            )}
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label>Price</label>
            <input type="number" step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} required placeholder="0.00" />
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label>Stock</label>
            <input type="number" min="0" value={stock} onChange={(e) => setStock(e.target.value)} placeholder="0" />
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label>Category</label>
            <select 
              value={category} 
              onChange={(e) => {
                const val = e.target.value;
                setCategory(val);
                if (val === 'Accessories') {
                  setManufacturingDate('');
                  setExpiryDate('');
                }
              }} 
              style={{ padding: '0.35rem' }}
            >
              <option value="Pet Foods">Pet Foods</option>
              <option value="Accessories">Accessories</option>
              <option value="Vaccines">Vaccines</option>
            </select>
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label>MFG Date</label>
            <input 
              type="date" 
              value={manufacturingDate} 
              onChange={(e) => setManufacturingDate(e.target.value)} 
              disabled={category === 'Accessories'}
              style={{ padding: '0.35rem' }} 
            />
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label>EXP Date</label>
            <input 
              type="date" 
              value={expiryDate} 
              onChange={(e) => setExpiryDate(e.target.value)} 
              disabled={category === 'Accessories'}
              style={{ padding: '0.35rem' }} 
            />
          </div>
          <button type="submit" className="btn btn-primary" disabled={loading}>Add Product</button>
          
          <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'flex-end', gap: '0.5rem' }}>
            <input 
              type="file" 
              accept=".xlsx, .xls, .csv" 
              ref={fileInputRef} 
              style={{ display: 'none' }} 
              onChange={handleFileUpload}
            />
            <button 
              type="button" 
              className="btn" 
              style={{ backgroundColor: '#28a745', color: '#fff' }} 
              onClick={() => fileInputRef.current && fileInputRef.current.click()}
              disabled={loading}
            >
              Import Excel
            </button>
          </div>
        </form>
        {error && <p className="error-msg" style={{ marginTop: '0.5rem' }}>{error}</p>}
      </div>
      <div className="card">
        <ProductTable
          products={list}
          onDelete={handleDelete}
          onEdit={handleEdit}
          editingId={editingId}
          editForm={editForm}
          onEditChange={handleEditChange}
          onSaveEdit={handleSaveEdit}
          onCancelEdit={handleCancelEdit}
        />
      </div>
    </>
  );
}

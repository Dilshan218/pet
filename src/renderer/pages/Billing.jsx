import { useState, useEffect } from 'react';
import { products as productsApi, billing as billingApi, vaccinations as vaccinationsApi } from '../services/api';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { toast } from 'react-toastify';

export default function Billing() {
  const [productList, setProductList] = useState([]);
  const [cart, setCart] = useState([]); // { productId, name, price, quantity }
  const [category, setCategory] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [petName, setPetName] = useState('');
  const [dateAdministered, setDateAdministered] = useState(new Date().toISOString().split('T')[0]);
  const [nextDueDate, setNextDueDate] = useState('');
  const [vaccinationId, setVaccinationId] = useState('');
  const [email, setEmail] = useState('');
  const [showVaccineSearch, setShowVaccineSearch] = useState(false);
  const [vaccineIdSearch, setVaccineIdSearch] = useState('');
  const [vaccineResults, setVaccineResults] = useState([]);
  const [showVaccineIdDropdown, setShowVaccineIdDropdown] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [showDropdown, setShowDropdown] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const [pendingVaccinations, setPendingVaccinations] = useState([]);
  const [showVaccinationDropdown, setShowVaccinationDropdown] = useState(false);

  useEffect(() => {
    if (category) {
      productsApi.getAll({ category }).then(({ data }) => setProductList(data)).catch(() => setProductList([]));
    } else {
      setProductList([]);
    }
  }, [category]);

  useEffect(() => {
    if (category === 'Vaccines' && (phoneNumber || petName)) {
      const delayDebounceFn = setTimeout(() => {
        vaccinationsApi.getPending({ phone_number: phoneNumber, pet_name: petName })
          .then(({ data }) => {
            setPendingVaccinations(data);
          })
          .catch(() => setPendingVaccinations([]));
      }, 500);

      return () => clearTimeout(delayDebounceFn);
    } else {
      setPendingVaccinations([]);
    }
  }, [phoneNumber, petName, category]);

  useEffect(() => {
    if (vaccineIdSearch.length > 1) {
      vaccinationsApi.list({ vaccination_id: vaccineIdSearch }).then(({ data }) => {
        setVaccineResults(data);
        setShowVaccineIdDropdown(true);
      }).catch(() => setVaccineResults([]));
    } else {
      setVaccineResults([]);
      setShowVaccineIdDropdown(false);
    }
  }, [vaccineIdSearch]);

  const handleVaccineSelect = (v) => {
    setCategory('Vaccines');
    setVaccinationId(v.vaccination_id);
    setPetName(v.pet_name);
    if (v.phone_number) setPhoneNumber(v.phone_number);
    setSearchTerm(v.vaccine_name);
    if (v.next_due_date) {
      setDateAdministered(new Date(v.next_due_date).toISOString().split('T')[0]);
    }
    
    // Auto-fill product field
    productsApi.getAll({ category: 'Vaccines' }).then(({ data }) => {
      const p = data.find(x => x.name.toLowerCase() === v.vaccine_name.toLowerCase());
      if (p) setSelectedProduct(p.id);
    });

    setShowVaccineIdDropdown(false);
    setShowVaccineSearch(false);
    setVaccineIdSearch('');
  };

  const addToCart = () => {
    let p = productList.find((x) => x.id === Number(selectedProduct));
    if (!p) {
      p = productList.find((x) => x.name.toLowerCase() === searchTerm.toLowerCase());
    }
    if (!p || quantity < 1) {
      toast.error('Please select a valid product.');
      return;
    }

    if (category === 'Vaccines' && (!petName || !dateAdministered)) {
      toast.error('Please enter Pet Name and Date Administered for vaccines.');
      return;
    }

    const existing = cart.find((c) => c.productId === p.id && !c.isVaccine);
    const q = Number(quantity) || 1;

    if (existing && category !== 'Vaccines') {
      setCart(cart.map((c) => c.productId === p.id && !c.isVaccine ? { ...c, quantity: c.quantity + q } : c));
    } else {
      const cartItem = { productId: p.id, name: p.name, price: p.price, quantity: q };
      if (category === 'Vaccines') {
        cartItem.isVaccine = true;
        cartItem.petName = petName;
        cartItem.dateAdministered = dateAdministered;
        cartItem.nextDueDate = nextDueDate;
        cartItem.vaccinationId = vaccinationId;
      }
      setCart([...cart, cartItem]);
    }
    setQuantity(1);
    setSelectedProduct('');
    setSearchTerm('');
    if (category === 'Vaccines') {
      setPetName('');
      setNextDueDate('');
      setVaccinationId('');
    }
  };

  const removeFromCart = (index) => {
    setCart(cart.filter((_, i) => i !== index));
  };

  const total = cart.reduce((sum, i) => sum + Number(i.price) * i.quantity, 0);

  const generatePDF = () => {
    if (cart.length === 0) {
      setError('Add at least one product to generate a bill.');
      return;
    }

    const doc = new jsPDF();
    
    // Header
    doc.setFontSize(20);
    doc.text("Pet Clinic Management System", 14, 15);
    
    // Customer Info
    doc.setFontSize(12);
    if (phoneNumber) {
      doc.text("Phone Number: " + phoneNumber, 14, 25);
    }
    const dateText = "Date: " + new Date().toLocaleString('en-GB');
    doc.text(dateText, 14, phoneNumber ? 32 : 25);

    // Table mapping
    const startY = phoneNumber ? 40 : 33;
    autoTable(doc, {
      startY: startY,
      head: [["Product", "Price", "Qty", "Subtotal"]],
      body: cart.map(item => [
        item.name,
        `Rs. ${Number(item.price).toFixed(2)}`,
        item.quantity,
        `Rs. ${(Number(item.price) * item.quantity).toFixed(2)}`
      ]),
    });

    // Totals
    const finalY = doc.lastAutoTable.finalY || startY + 20;
    doc.setFontSize(14);
    doc.text(`Total Amount: Rs. ${total.toFixed(2)}`, 14, finalY + 10);

    // Trigger Download
    doc.save("bill_invoice.pdf");
    toast.success("Bill downloaded successfully");
  };

  const saveBill = async () => {
    if (!cart.length) {
      setError('Add at least one product to the bill');
      return;
    }
    
    if (phoneNumber && !/^\d{10}$/.test(phoneNumber)) {
      setError('Please enter a valid 10-digit phone number.');
      return;
    }

    setError('');
    setLoading(true);
    try {
      const items = cart.map((c) => ({ productId: c.productId, quantity: c.quantity, price: c.price }));
      const vaccinations = cart
        .filter(c => c.isVaccine)
        .map(c => ({
          pet_name: c.petName,
          vaccine_name: c.name,
          email: email || null,
          vaccination_date: c.dateAdministered,
          next_due_date: c.nextDueDate || null,
          vaccination_id: c.vaccinationId || null,
          amount: c.price
        }));
      const payload = { items, vaccinations, phone_number: phoneNumber || null, email: email || null };
      await billingApi.createBill(payload);
      setCart([]);
      setPhoneNumber('');
      toast.success("Bill saved successfully");
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save bill');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <h2 style={{ marginBottom: '1rem' }}>Billing</h2>
      <div className="card">
        <h3 style={{ marginBottom: '0.75rem' }}>Add to bill</h3>
        <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', minWidth: 200 }}>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label>Phone Number</label>
              <input 
                type="tel" 
                placeholder="Enter phone number" 
                value={phoneNumber} 
                onChange={(e) => setPhoneNumber(e.target.value.replace(/\D/g, '').slice(0, 10))}
                style={{ padding: '0.5rem 0.75rem', width: '100%' }}
              />
            </div>
            {category === 'Vaccines' && (
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label>Email</label>
                <input 
                  type="email" 
                  placeholder="Enter email address" 
                  value={email} 
                  onChange={(e) => setEmail(e.target.value)}
                  style={{ padding: '0.5rem 0.75rem', width: '100%', border: '1px solid #d9d9d9', borderRadius: 6 }}
                />
              </div>
            )}
          </div>
          <div className="form-group" style={{ marginBottom: 0, minWidth: 200 }}>
            <label>Category</label>
            <select
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                setSelectedProduct('');
                setSearchTerm('');
              }}
              style={{ width: '100%', padding: '0.5rem 0.75rem', border: '1px solid #d9d9d9', borderRadius: 6 }}
            >
              <option value="">Select category</option>
              <option value="Pet Foods">Pet Foods</option>
              <option value="Accessories">Accessories</option>
              <option value="Vaccines">Vaccines</option>
            </select>
          </div>
          <div className="form-group" style={{ marginBottom: 0, minWidth: 250, position: 'relative' }}>
            {category === 'Vaccines' && (
              <div style={{ marginBottom: '0.5rem' }}>
                {vaccinationId ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <div style={{ 
                      fontSize: '0.9rem', 
                      fontWeight: 'bold', 
                      color: '#1890ff',
                      padding: '4px 8px',
                      backgroundColor: '#e6f7ff',
                      border: '1px solid #91d5ff',
                      borderRadius: '4px'
                    }}>
                      ID: {vaccinationId}
                    </div>
                    <button 
                      type="button" 
                      onClick={() => {
                        setVaccinationId('');
                        setShowVaccineSearch(true);
                        setPetName('');
                        setSearchTerm('');
                      }}
                      style={{ border: 'none', background: 'none', cursor: 'pointer', color: '#ff4d4f', fontSize: '1rem' }}
                      title="Clear Selection"
                    >
                      ✕
                    </button>
                  </div>
                ) : (
                  <button 
                    type="button" 
                    className="btn" 
                    onClick={() => setShowVaccineSearch(!showVaccineSearch)}
                    style={{ 
                      fontSize: '0.75rem', 
                      padding: '4px 8px', 
                      backgroundColor: '#f0f0f0', 
                      border: '1px solid #d9d9d9',
                      borderRadius: '4px',
                      cursor: 'pointer'
                    }}
                  >
                    {showVaccineSearch ? '✕ Close Search' : '🔘 Existing Vaccine'}
                  </button>
                )}
              </div>
            )}
            {category === 'Vaccines' && showVaccineSearch && (
              <div style={{ marginBottom: '0.75rem', position: 'relative' }}>
                <label>Select Vaccine ID</label>
                <input
                  type="text"
                  placeholder="Search Vaccine ID"
                  value={vaccineIdSearch}
                  onChange={(e) => setVaccineIdSearch(e.target.value)}
                  onFocus={() => { if(vaccineResults.length > 0) setShowVaccineIdDropdown(true) }}
                  onBlur={() => setTimeout(() => setShowVaccineIdDropdown(false), 200)}
                  style={{ width: '100%', padding: '0.5rem 0.75rem', border: '1px solid #d9d9d9', borderRadius: 6 }}
                />
                {showVaccineIdDropdown && vaccineResults.length > 0 && (
                  <ul style={{
                    position: 'absolute',
                    top: '100%',
                    left: 0,
                    right: 0,
                    zIndex: 20,
                    backgroundColor: '#fff',
                    border: '1px solid #d9d9d9',
                    borderRadius: 6,
                    maxHeight: '200px',
                    overflowY: 'auto',
                    margin: 0,
                    padding: 0,
                    listStyle: 'none',
                    boxShadow: '0 4px 6px rgba(0,0,0,0.1)'
                  }}>
                    {vaccineResults.map((v) => (
                      <li
                        key={v.id}
                        onMouseDown={() => handleVaccineSelect(v)}
                        style={{
                          padding: '0.5rem 0.75rem',
                          cursor: 'pointer',
                          borderBottom: '1px solid #eee',
                          fontSize: '0.85rem'
                        }}
                        onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f5f5f5'}
                        onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                      >
                        <div><strong>{v.vaccination_id}</strong> - {v.vaccine_name}</div>
                        <div style={{ color: '#666', fontSize: '0.75rem' }}>Pet: {v.pet_name}</div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
            <label>Product</label>
            <input
              type="text"
              placeholder="Select or type product"
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setSelectedProduct('');
                setShowDropdown(true);
              }}
              onFocus={() => setShowDropdown(true)}
              onBlur={() => setShowDropdown(false)}
              style={{ width: '100%', padding: '0.5rem 0.75rem', border: '1px solid #d9d9d9', borderRadius: 6 }}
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
                borderRadius: 6,
                maxHeight: '200px',
                overflowY: 'auto',
                margin: 0,
                padding: 0,
                listStyle: 'none',
                boxShadow: '0 4px 6px rgba(0,0,0,0.1)'
              }}>
                {productList
                  .filter((p) => p.name.toLowerCase().includes(searchTerm.toLowerCase()))
                  .map((p) => (
                    <li
                      key={p.id}
                      onMouseDown={(e) => {
                        e.preventDefault(); // Prevent focus loss on the input
                        setSelectedProduct(p.id);
                        setSearchTerm(p.name);
                        setShowDropdown(false);
                      }}
                      style={{
                        padding: '0.5rem 0.75rem',
                        cursor: 'pointer',
                        borderBottom: '1px solid #eee',
                        fontSize: '0.9rem'
                      }}
                      onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f5f5f5'}
                      onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                    >
                      {p.name} — ₹{Number(p.price).toFixed(2)} (stock: {p.stock})
                    </li>
                ))}
                {productList.filter((p) => p.name.toLowerCase().includes(searchTerm.toLowerCase())).length === 0 && (
                  <li style={{ padding: '0.5rem 0.75rem', color: '#999', fontSize: '0.9rem' }}>No products found</li>
                )}
              </ul>
            )}
          </div>
          <div className="form-group" style={{ marginBottom: 0, width: 100 }}>
            <label>Qty</label>
            <input type="number" min="1" value={quantity} onChange={(e) => setQuantity(e.target.value)} />
          </div>
          {category === 'Vaccines' && (
            <>
              <div className="form-group" style={{ marginBottom: 0, minWidth: 150 }}>
                <label>Pet Name <span style={{color: 'red'}}>*</span></label>
                <input type="text" placeholder="Pet Name" value={petName} onChange={(e) => setPetName(e.target.value)} style={{ padding: '0.5rem 0.75rem', width: '100%', border: '1px solid #d9d9d9', borderRadius: 6 }} />
              </div>
              <div className="form-group" style={{ marginBottom: 0, minWidth: 150 }}>
                <label>Date Administered <span style={{color: 'red'}}>*</span></label>
                <input type="date" value={dateAdministered} onChange={(e) => setDateAdministered(e.target.value)} style={{ padding: '0.5rem 0.75rem', width: '100%', border: '1px solid #d9d9d9', borderRadius: 6 }} />
              </div>
              <div className="form-group" style={{ marginBottom: 0, minWidth: 150 }}>
                <label>Next Due Date</label>
                <input type="date" value={nextDueDate} onChange={(e) => setNextDueDate(e.target.value)} style={{ padding: '0.5rem 0.75rem', width: '100%', border: '1px solid #d9d9d9', borderRadius: 6 }} />
              </div>
            </>
          )}
          <button type="button" className="btn btn-primary" onClick={addToCart}>Add to bill</button>
        </div>

      </div>
      <div className="card bill-cart">
        <h3 style={{ marginBottom: '0.75rem' }}>Current bill</h3>
        {cart.length === 0 ? (
          <p className="empty-state">No items. Add products above.</p>
        ) : (
          <>
            {cart.length > 0 && (
              <table>
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Price</th>
                    <th>Qty</th>
                    <th>Subtotal</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {cart.map((c, index) => (
                    <tr key={index}>
                      <td>
                        {c.name}
                        {c.isVaccine && (
                          <div style={{ fontSize: '0.8rem', color: '#666', marginTop: '0.25rem' }}>
                            Pet: {c.petName} | Date: {c.dateAdministered ? new Date(c.dateAdministered).toLocaleDateString('en-GB') : ''} {c.nextDueDate && `| Next Due: ${new Date(c.nextDueDate).toLocaleDateString('en-GB')}`}
                            {c.vaccinationId && ` | ID: ${c.vaccinationId}`}
                          </div>
                        )}
                      </td>
                      <td>₹{Number(c.price).toFixed(2)}</td>
                      <td>{c.quantity}</td>
                      <td>₹{(Number(c.price) * c.quantity).toFixed(2)}</td>
                      <td>
                        <button type="button" className="btn btn-danger" onClick={() => removeFromCart(index)}>Remove</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            <div className="bill-total">Total: ₹{total.toFixed(2)}</div>
            <div style={{ display: 'flex', gap: '1rem', marginTop: '0.75rem' }}>
              <button type="button" className="btn btn-primary" onClick={saveBill} disabled={loading}>
                {loading ? 'Saving…' : 'Save bill'}
              </button>
              <button type="button" className="btn" style={{ backgroundColor: '#28a745', color: '#fff' }} onClick={generatePDF}>
                Generate Bill (PDF)
              </button>
            </div>
          </>
        )}
        {error && <p className="error-msg" style={{ marginTop: '0.5rem' }}>{error}</p>}
      </div>
    </>
  );
}

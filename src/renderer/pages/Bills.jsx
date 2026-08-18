import { useState, useEffect } from 'react';
import { Fragment } from 'react';
import { useLocation } from 'react-router-dom';
import { billing as billingApi, vaccinations as vaccinationsApi } from '../services/api';

function fetchBills(setBills, setLoading) {
  setLoading(true);
  billingApi.getBills()
    .then(({ data }) => setBills(data))
    .catch(() => setBills([]))
    .finally(() => setLoading(false));
}

export default function Bills() {
  const location = useLocation();
  const [bills, setBills] = useState([]);
  const [expandedId, setExpandedId] = useState(null);
  const [items, setItems] = useState({});
  const [vaccinationsByBill, setVaccinationsByBill] = useState({});
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  // Refetch whenever user navigates to Bill history so new bills appear after saving
  useEffect(() => {
    if (location.pathname === '/bills') {
      fetchBills(setBills, setLoading);
    }
  }, [location.pathname]);

  const toggleExpand = (billId) => {
    if (expandedId === billId) {
      setExpandedId(null);
      return;
    }
    setExpandedId(billId);
    if (!items[billId]) {
      billingApi.getBillItems(billId)
        .then(({ data }) => setItems((prev) => ({ ...prev, [billId]: data })))
        .catch(() => setItems((prev) => ({ ...prev, [billId]: [] })));
    }
    if (!vaccinationsByBill[billId]) {
      vaccinationsApi.list({ bill_id: billId })
        .then(({ data }) => setVaccinationsByBill((prev) => ({ ...prev, [billId]: data })))
        .catch(() => setVaccinationsByBill((prev) => ({ ...prev, [billId]: [] })));
    }
  };

  if (loading) return <p>Loading bills…</p>;

  const filteredBills = bills
    .filter((b) => !searchTerm || (b.phone_number && b.phone_number.includes(searchTerm)))
    .sort((a, b) => b.id - a.id);

  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <h2 style={{ margin: 0 }}>Bill history</h2>
        <input
          type="text"
          placeholder="Search mobile number..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          style={{ padding: '0.5rem', borderRadius: '4px', border: '1px solid #ccc', width: '250px' }}
        />
      </div>
      <div className="card">
        {filteredBills.length === 0 ? (
          <p className="empty-state">No bills found.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th style={{ width: 60 }}></th>
                <th>Bill ID</th>
                <th>Phone Number</th>
                <th>Date</th>
                <th style={{ textAlign: 'right' }}>Total</th>
              </tr>
            </thead>
            <tbody>
              {filteredBills.map((b) => (
                <Fragment key={b.id}>
                  <tr>
                    <td>
                      <button
                        type="button"
                        className="btn"
                        onClick={() => toggleExpand(b.id)}
                        aria-label={expandedId === b.id ? 'Collapse' : 'Expand'}
                      >
                        {expandedId === b.id ? '−' : '+'}
                      </button>
                    </td>
                    <td>{b.id}</td>
                    <td>{b.phone_number || '—'}</td>
                    <td>{b.created_at ? new Date(b.created_at).toLocaleDateString('en-GB') : '—'}</td>
                    <td style={{ textAlign: 'right' }}>₹{Number(b.total_amount).toFixed(2)}</td>
                  </tr>
                  {expandedId === b.id && (
                    <tr key={`${b.id}-items`}>
                      <td colSpan={5} style={{ paddingLeft: '2rem', background: '#fafafa' }}>
                        {items[b.id] === undefined ? (
                          <p style={{ padding: '0.5rem 0' }}>Loading items…</p>
                        ) : (items[b.id] || []).length === 0 && (vaccinationsByBill[b.id] || []).length === 0 ? (
                          <p style={{ padding: '0.5rem 0', color: '#666' }}>No product items or vaccinations.</p>
                        ) : (
                          <table style={{ margin: '0.5rem 0', width: '100%' }}>
                            <thead>
                              <tr>
                                <th>Product</th>
                                <th>Qty</th>
                                <th style={{ textAlign: 'right' }}>Price</th>
                                <th style={{ textAlign: 'right' }}>Subtotal</th>
                              </tr>
                            </thead>
                            <tbody>
                              {(items[b.id] || []).filter(i => {
                                // Filter out items that are vaccines and have a corresponding vaccination record
                                const matchingVacCount = (vaccinationsByBill[b.id] || []).filter(v => v.vaccine_name === i.product_name).length;
                                return !(matchingVacCount > 0 && i.category === 'Vaccines');
                              }).map((i) => (
                                <tr key={`item-${i.id}`}>
                                  <td>{i.product_name || `Product #${i.product_id}`}</td>
                                  <td>{i.quantity}</td>
                                  <td style={{ textAlign: 'right' }}>₹{Number(i.price).toFixed(2)}</td>
                                  <td style={{ textAlign: 'right' }}>₹{(Number(i.price) * i.quantity).toFixed(2)}</td>
                                </tr>
                              ))}
                              {(vaccinationsByBill[b.id] || []).map((v) => (
                                <tr key={`vacc-${v.id || v.record_id}`}>
                                  <td>
                                    <div style={{ fontWeight: '500' }}>Vaccination: {v.pet_name} — {v.vaccine_name}</div>
                                    <div style={{ fontSize: '0.8rem', color: '#666' }}>
                                      {v.vaccination_date ? new Date(v.vaccination_date).toLocaleDateString('en-GB') : '—'} 
                                      {v.vaccination_id ? ` | ID: ${v.vaccination_id}` : ''}
                                      {v.next_due_date ? ` | Next Due: ${new Date(v.next_due_date).toLocaleDateString('en-GB')}` : ''}
                                    </div>
                                  </td>
                                  <td>1</td>
                                  <td style={{ textAlign: 'right' }}>₹{Number(v.amount || 0).toFixed(2)}</td>
                                  <td style={{ textAlign: 'right' }}>₹{Number(v.amount || 0).toFixed(2)}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        )}
                      </td>
                    </tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}

import { useState, useEffect, Fragment } from 'react';
import { vaccinations as vaccinationsApi } from '../services/api';
import { toast } from 'react-toastify';

export default function Vaccination() {
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [overdueFilterDate, setOverdueFilterDate] = useState('');
  const [expandedId, setExpandedId] = useState(null);
  const [showFilters, setShowFilters] = useState(false);
  const [statusFilter, setStatusFilter] = useState('All');
  const [vaccineFilter, setVaccineFilter] = useState('');

  const load = () => {
    setLoading(true);
    vaccinationsApi.list()
      .then(({ data }) => setList(data))
      .catch(() => setList([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => load(), []);

  // Helper to get YYYY-MM-DD in local time
  const getLocalDate = (dateInput) => {
    if (!dateInput) return '';
    const date = new Date(dateInput);
    if (isNaN(date.getTime())) return '';
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const filteredList = list.filter(v => {
    const q = searchQuery.toLowerCase();
    const matchesSearch = !searchQuery || 
      (v.vaccination_id && v.vaccination_id.toLowerCase().includes(q)) ||
      (v.phone_number && String(v.phone_number).includes(q));
    
    if (!matchesSearch) return false;

    // Status filter
    if (statusFilter !== 'All' && v.status !== statusFilter) return false;

    // Vaccine name filter
    if (vaccineFilter && !(v.vaccine_name || '').toLowerCase().includes(vaccineFilter.toLowerCase())) return false;
    
    // Date filter
    if (overdueFilterDate) {
      if (v.status === 'Completed' || !v.next_due_date) return false;
      const dueDate = getLocalDate(v.next_due_date);
      if (dueDate !== overdueFilterDate) return false;
    }

    return true;
  });

  // Group by Vaccination ID
  const groupedData = filteredList.reduce((acc, v) => {
    const id = v.vaccination_id || `TEMP-${v.record_id}`;
    if (!acc[id]) acc[id] = [];
    acc[id].push(v);
    return acc;
  }, {});

  const sortedGroups = Object.keys(groupedData).sort((a, b) => {
    const latestA = Math.max(...groupedData[a].map(v => v.record_id));
    const latestB = Math.max(...groupedData[b].map(v => v.record_id));
    return latestB - latestA;
  });

  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <h2 style={{ margin: 0 }}>Vaccinations</h2>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <div className="form-group" style={{ marginBottom: 0, width: '250px' }}>
            <input 
              type="text" 
              placeholder="Search ID or Mobile Number..." 
              value={searchQuery} 
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{ padding: '0.4rem 0.75rem', fontSize: '0.9rem' }}
            />
          </div>
          <div style={{ position: 'relative' }}>
            <button 
              className="btn" 
              onClick={() => setShowFilters(!showFilters)}
              style={{ 
                display: 'flex', 
                alignItems: 'center', 
                gap: '0.5rem',
                backgroundColor: showFilters ? '#e6f7ff' : '#fff',
                borderColor: showFilters ? '#91d5ff' : '#d9d9d9',
                color: showFilters ? '#1890ff' : 'inherit'
              }}
            >
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"></polygon>
              </svg>
              {(statusFilter !== 'All' || vaccineFilter || overdueFilterDate) && (
                <span style={{ 
                  backgroundColor: '#1890ff', 
                  color: '#fff', 
                  borderRadius: '50%', 
                  width: '18px', 
                  height: '18px', 
                  fontSize: '0.7rem', 
                  display: 'flex', 
                  alignItems: 'center', 
                  justifyContent: 'center' 
                }}>!</span>
              )}
            </button>

            {showFilters && (
              <div style={{ 
                position: 'absolute', 
                top: '100%', 
                right: 0, 
                backgroundColor: '#fff', 
                border: '1px solid #d9d9d9', 
                borderRadius: '8px', 
                boxShadow: '0 4px 12px rgba(0,0,0,0.15)', 
                padding: '1rem', 
                zIndex: 100,
                minWidth: '280px',
                marginTop: '0.5rem'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                  <h4 style={{ margin: 0 }}>Filters</h4>
                  <button 
                    style={{ border: 'none', background: 'none', color: '#1890ff', cursor: 'pointer', fontSize: '0.8rem' }}
                    onClick={() => {
                        setStatusFilter('All');
                        setVaccineFilter('');
                        setOverdueFilterDate('');
                    }}
                  >
                    Reset All
                  </button>
                </div>

                <div className="form-group" style={{ marginBottom: '1rem' }}>
                  <label style={{ fontSize: '0.8rem', fontWeight: 'bold' }}>Status</label>
                  <select 
                    value={statusFilter} 
                    onChange={(e) => setStatusFilter(e.target.value)}
                    style={{ width: '100%', padding: '0.4rem', border: '1px solid #d9d9d9', borderRadius: '4px' }}
                  >
                    <option value="All">All Statuses</option>
                    <option value="Pending">Pending</option>
                    <option value="Completed">Completed</option>
                  </select>
                </div>

                <div className="form-group" style={{ marginBottom: '1rem' }}>
                  <label style={{ fontSize: '0.8rem', fontWeight: 'bold' }}>Vaccine Name</label>
                  <input 
                    type="text" 
                    placeholder="e.g. Parvo"
                    value={vaccineFilter}
                    onChange={(e) => setVaccineFilter(e.target.value)}
                    style={{ width: '100%', padding: '0.4rem', border: '1px solid #d9d9d9', borderRadius: '4px' }}
                  />
                </div>

                <div className="form-group" style={{ marginBottom: '0' }}>
                  <label style={{ fontSize: '0.8rem', fontWeight: 'bold' }}>Due Date</label>
                  <input 
                    type="date" 
                    value={overdueFilterDate} 
                    onChange={(e) => setOverdueFilterDate(e.target.value)}
                    style={{ width: '100%', padding: '0.4rem', border: '1px solid #d9d9d9', borderRadius: '4px' }}
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="card">
        {loading ? (
          <p className="empty-state">Loading vaccinations…</p>
        ) : filteredList.length === 0 ? (
          <p className="empty-state">No matching vaccinations found.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th style={{ width: 50 }}></th>
                <th>Vaccination ID</th>
                <th>Pet Name</th>
                <th>Vaccine</th>
                <th>Customer Phone</th>
                <th>Latest Date</th>
                <th>Next Due Date</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {sortedGroups.map((vacId) => {
                const group = groupedData[vacId];
                // Newest record for summary based on database ID (higher ID = newer round)
                const main = group.sort((a, b) => b.record_id - a.record_id)[0];
                const isExpanded = expandedId === vacId;
                const hasHistory = group.length > 1;

                const isCompleted = main.status === 'Completed';
                const todayStr = getLocalDate(new Date());
                const referenceDateStr = overdueFilterDate || todayStr;
                const dueDateStr = getLocalDate(main.next_due_date);
                const isOverdue = !isCompleted && dueDateStr && dueDateStr < referenceDateStr;
                const refDate = new Date(referenceDateStr);
                const thirtyDaysLater = getLocalDate(new Date(refDate.getTime() + 30 * 24 * 60 * 60 * 1000));
                const isSoon = !isCompleted && dueDateStr && dueDateStr <= thirtyDaysLater && !isOverdue;

                return (
                  <Fragment key={vacId}>
                    <tr style={{ backgroundColor: isOverdue ? '#fff0f0' : isSoon ? '#fffdf0' : 'transparent' }}>
                      <td>
                        {hasHistory && (
                          <button
                            type="button"
                            className="btn"
                            style={{ padding: '2px 8px', fontSize: '1rem', minWidth: '32px' }}
                            onClick={() => setExpandedId(isExpanded ? null : vacId)}
                          >
                            {isExpanded ? '−' : '+'}
                          </button>
                        )}
                      </td>
                      <td>{main.vaccination_id || '—'}</td>
                      <td>{main.pet_name || '—'}</td>
                      <td>{main.vaccine_name || '—'}</td>
                      <td>{main.phone_number || '—'}</td>
                      <td>{main.vaccination_date ? new Date(main.vaccination_date).toLocaleDateString('en-GB') : '—'}</td>
                      <td>
                        {main.next_due_date ? new Date(main.next_due_date).toLocaleDateString('en-GB') : '—'}
                        {isOverdue && <span style={{ color: 'red', marginLeft: '0.5rem', fontSize: '0.8rem' }}>(Overdue)</span>}
                        {isSoon && !isOverdue && dueDateStr !== referenceDateStr && <span style={{ color: 'orange', marginLeft: '0.5rem', fontSize: '0.8rem' }}>(Soon)</span>}
                        {dueDateStr === referenceDateStr && overdueFilterDate && <span style={{ color: '#0056b3', marginLeft: '0.5rem', fontSize: '0.8rem' }}>(Due on Day)</span>}
                      </td>
                      <td>
                        <span style={{
                          padding: '0.2rem 0.5rem',
                          borderRadius: '4px',
                          fontSize: '0.85rem',
                          backgroundColor: isCompleted ? '#d4edda' : '#fff3cd',
                          color: isCompleted ? '#155724' : '#856404'
                        }}>
                          {main.status || 'Pending'}
                        </span>
                      </td>
                    </tr>
                    {isExpanded && (
                      <tr>
                        <td colSpan={8} style={{ padding: '0 0 1rem 3rem' }}>
                          <div style={{ backgroundColor: '#fcfcfc', border: '1px solid #eee', borderRadius: '4px', overflow: 'hidden' }}>
                            <table style={{ margin: 0, width: '100%', fontSize: '0.9rem' }}>
                              <thead style={{ backgroundColor: '#f5f5f5' }}>
                                <tr>
                                  <th>Round</th>
                                  <th>Date Administered</th>
                                  <th>Next Due</th>
                                  <th>Status</th>
                                  <th>Bill Link</th>
                                </tr>
                              </thead>
                              <tbody>
                                {group.map((v, i) => (
                                  <tr key={v.record_id || i}>
                                    <td>Round {group.length - i}</td>
                                    <td>{v.vaccination_date ? new Date(v.vaccination_date).toLocaleDateString('en-GB') : '—'}</td>
                                    <td>{v.next_due_date ? new Date(v.next_due_date).toLocaleDateString('en-GB') : '—'}</td>
                                    <td>
                                      <span style={{
                                        padding: '0.1rem 0.4rem',
                                        borderRadius: '4px',
                                        fontSize: '0.75rem',
                                        backgroundColor: v.status === 'Completed' ? '#e6ffed' : '#fff7e6',
                                        color: v.status === 'Completed' ? '#28a745' : '#faad14',
                                        border: `1px solid ${v.status === 'Completed' ? '#b7eb8f' : '#ffe58f'}`
                                      }}>
                                        {v.status}
                                      </span>
                                    </td>
                                    <td>{v.bill_id ? `Bill #${v.bill_id}` : '—'}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}

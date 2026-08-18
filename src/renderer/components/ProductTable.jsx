const LOW_STOCK_THRESHOLD = 5;

export default function ProductTable({ products, onDelete, onEdit, editingId, editForm, onEditChange, onSaveEdit, onCancelEdit }) {
  if (!products?.length) {
    return <p className="empty-state">No products yet. Add one above.</p>;
  }

  return (
    <table>
      <thead>
        <tr>
          <th>Name</th>
          <th>Price</th>
          <th>Stock</th>
          <th>Category</th>
          <th>MFG Date</th>
          <th>EXP Date</th>
          <th></th>
        </tr>
      </thead>
      <tbody>
        {products.map((p) => {
          const isLowStock = Number(p.stock) < LOW_STOCK_THRESHOLD;
          const today = new Date().toISOString().split('T')[0];
          const isExpired = p.expiryDate && p.expiryDate.split('T')[0] <= today;
          const isEditing = editingId === p.id;

          let rowClass = '';
          if (isExpired) rowClass = 'row-expired';
          else if (isLowStock) rowClass = 'row-low-stock';

          return (
            <tr key={p.id} className={rowClass}>
              {isEditing ? (
                <>
                  <td>
                    <input
                      value={editForm.name}
                      onChange={(e) => onEditChange('name', e.target.value)}
                      placeholder="Name"
                      style={{ width: '100%', padding: '0.35rem' }}
                    />
                  </td>
                  <td>
                    <input
                      type="number"
                      step="0.01"
                      value={editForm.price}
                      onChange={(e) => onEditChange('price', e.target.value)}
                      placeholder="Price"
                      style={{ width: 80, padding: '0.35rem' }}
                    />
                  </td>
                  <td>
                    <input
                      type="number"
                      min="0"
                      value={editForm.stock}
                      onChange={(e) => onEditChange('stock', e.target.value)}
                      placeholder="Stock"
                      style={{ width: 70, padding: '0.35rem' }}
                    />
                  </td>
                  <td>
                    <select
                      value={editForm.category}
                      onChange={(e) => {
                        const val = e.target.value;
                        onEditChange('category', val);
                        if (val === 'Accessories') {
                          onEditChange('manufacturingDate', '');
                          onEditChange('expiryDate', '');
                        }
                      }}
                      style={{ width: '100%', padding: '0.35rem' }}
                    >
                      <option value="Pet Foods">Pet Foods</option>
                      <option value="Accessories">Accessories</option>
                      <option value="Vaccines">Vaccines</option>
                    </select>
                  </td>
                  <td>
                    <input
                      type="date"
                      value={editForm.manufacturingDate}
                      onChange={(e) => onEditChange('manufacturingDate', e.target.value)}
                      disabled={editForm.category === 'Accessories'}
                      style={{ width: '100%', padding: '0.35rem' }}
                    />
                  </td>
                  <td>
                    <input
                      type="date"
                      value={editForm.expiryDate}
                      onChange={(e) => onEditChange('expiryDate', e.target.value)}
                      disabled={editForm.category === 'Accessories'}
                      style={{ width: '100%', padding: '0.35rem' }}
                    />
                  </td>
                  <td>
                    <button type="button" className="btn btn-primary" onClick={() => onSaveEdit(p.id)}>Save</button>
                    {' '}
                    <button type="button" className="btn" onClick={onCancelEdit}>Cancel</button>
                  </td>
                </>
              ) : (
                <>
                  <td>{p.name}</td>
                  <td>₹{Number(p.price).toFixed(2)}</td>
                  <td>{p.stock}</td>
                  <td>{p.category || 'Pet Foods'}</td>
                  <td>{p.manufacturingDate ? new Date(p.manufacturingDate).toLocaleDateString('en-GB') : '-'}</td>
                  <td>{p.expiryDate ? new Date(p.expiryDate).toLocaleDateString('en-GB') : '-'}</td>
                  <td>
                    <button type="button" className="btn" onClick={() => onEdit(p)} style={{ marginRight: '0.5rem' }}>
                      Edit
                    </button>
                    <button type="button" className="btn btn-danger" onClick={() => onDelete(p.id)}>
                      Delete
                    </button>
                  </td>
                </>
              )}
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

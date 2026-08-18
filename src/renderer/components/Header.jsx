import { useNavigate } from 'react-router-dom';

export default function Header() {
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  return (
    <header className="header">
      <h2 style={{ fontSize: '1.25rem', fontWeight: 600 }}>Pet Clinic Management</h2>
      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
        <span style={{ color: '#666' }}>{user.name || user.email}</span>
        <button type="button" className="btn" onClick={handleLogout}>Logout</button>
      </div>
    </header>
  );
}

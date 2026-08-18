import { useState, useEffect } from 'react';
import { analytics } from '../services/api';
import { 
  BarChart, Bar, 
  LineChart, Line, 
  PieChart, Pie, Cell, 
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer 
} from 'recharts';
import * as XLSX from 'xlsx';
import { toast } from 'react-toastify';

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#a28CFE', '#ff6666'];

export default function Analytics() {
  const [data, setData] = useState({
    yearly: [],
    monthly: [],
    daily: [],
    category: []
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    analytics.getStats()
      .then((res) => setData(res.data))
      .catch((err) => console.error("Failed to fetch analytics:", err))
      .finally(() => setLoading(false));
  }, []);

  const downloadExcel = (chartData, type) => {
    if (!chartData || chartData.length === 0) return;

    let formattedData = [];
    let filename = '';

    if (type === 'yearly') {
      formattedData = chartData.map(r => ({ 'Year': r.year, 'Revenue': `₹${r.revenue}` }));
      filename = 'yearly_revenue_report.xlsx';
    } else if (type === 'monthly') {
      formattedData = chartData.map(r => ({ 'Month': r.month, 'Revenue': `₹${r.revenue}` }));
      filename = 'monthly_revenue_report.xlsx';
    } else if (type === 'daily') {
      formattedData = chartData.map(r => ({ 'Date': r.day, 'Revenue': `₹${r.revenue}` }));
      filename = 'daily_revenue_report.xlsx';
    } else if (type === 'category') {
      formattedData = chartData.map(r => ({ 'Category': r.name, 'Total Products': r.value }));
      filename = 'product_category_report.xlsx';
    }

    const worksheet = XLSX.utils.json_to_sheet(formattedData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Report");
    XLSX.writeFile(workbook, filename);
    toast.success("Analytics report downloaded");
  };

  if (loading) return <p>Loading Analytics...</p>;

  return (
    <div style={{ padding: '0 0.5rem' }}>
      <h2 style={{ marginBottom: '1.5rem' }}>Business Analytics</h2>
      
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
        
        {/* Yearly Revenue - Bar */}
        <div className="card" style={{ padding: '1.5rem', margin: 0 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h3 style={{ margin: 0, color: '#555' }}>Yearly Revenue</h3>
            <button 
              className="btn" 
              style={{ backgroundColor: '#28a745', color: '#fff', padding: '0.25rem 0.6rem', fontSize: '0.85rem' }}
              onClick={() => downloadExcel(data.yearly, 'yearly')}
            >
              Download Excel
            </button>
          </div>
          {(!data.yearly || data.yearly.length === 0) ? (
            <p style={{ textAlign: 'center', color: '#999', padding: '2rem 0' }}>No analytics data available yet.</p>
          ) : (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={data.yearly}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eee" />
                <XAxis dataKey="year" axisLine={false} tickLine={false} tick={{fill: '#666'}} />
                <YAxis axisLine={false} tickLine={false} tick={{fill: '#666'}} tickFormatter={(value) => `₹${value}`} />
                <Tooltip formatter={(value) => `₹${Number(value).toFixed(2)}`} cursor={{fill: '#f4f4f4'}} />
                <Bar dataKey="revenue" fill="#3b82f6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Monthly Revenue - Line */}
        <div className="card" style={{ padding: '1.5rem', margin: 0 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h3 style={{ margin: 0, color: '#555' }}>Monthly Revenue (Current Year)</h3>
            <button 
              className="btn" 
              style={{ backgroundColor: '#28a745', color: '#fff', padding: '0.25rem 0.6rem', fontSize: '0.85rem' }}
              onClick={() => downloadExcel(data.monthly, 'monthly')}
            >
              Download Excel
            </button>
          </div>
          {(!data.monthly || data.monthly.length === 0) ? (
            <p style={{ textAlign: 'center', color: '#999', padding: '2rem 0' }}>No analytics data available yet.</p>
          ) : (
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={data.monthly}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eee" />
                <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{fill: '#666'}} />
                <YAxis axisLine={false} tickLine={false} tick={{fill: '#666'}} tickFormatter={(value) => `₹${value}`} />
                <Tooltip formatter={(value) => `₹${Number(value).toFixed(2)}`} />
                <Line type="monotone" dataKey="revenue" stroke="#10b981" strokeWidth={3} dot={{r: 4}} activeDot={{r: 6}} />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Daily Revenue - Line */}
        <div className="card" style={{ padding: '1.5rem', margin: 0 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h3 style={{ margin: 0, color: '#555' }}>Daily Revenue (Current Month)</h3>
            <button 
              className="btn" 
              style={{ backgroundColor: '#28a745', color: '#fff', padding: '0.25rem 0.6rem', fontSize: '0.85rem' }}
              onClick={() => downloadExcel(data.daily, 'daily')}
            >
              Download Excel
            </button>
          </div>
          {(!data.daily || data.daily.length === 0) ? (
            <p style={{ textAlign: 'center', color: '#999', padding: '2rem 0' }}>No analytics data available yet.</p>
          ) : (
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={data.daily}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eee" />
                <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{fill: '#666'}} />
                <YAxis axisLine={false} tickLine={false} tick={{fill: '#666'}} tickFormatter={(value) => `₹${value}`} />
                <Tooltip formatter={(value) => `₹${Number(value).toFixed(2)}`} />
                <Line type="stepAfter" dataKey="revenue" stroke="#f59e0b" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Category Distribution - Pie */}
        <div className="card" style={{ padding: '1.5rem', margin: 0 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h3 style={{ margin: 0, color: '#555' }}>Products per Category</h3>
            <button 
              className="btn" 
              style={{ backgroundColor: '#28a745', color: '#fff', padding: '0.25rem 0.6rem', fontSize: '0.85rem' }}
              onClick={() => downloadExcel(data.category, 'category')}
            >
              Download Excel
            </button>
          </div>
          {(!data.category || data.category.length === 0) ? (
            <p style={{ textAlign: 'center', color: '#999', padding: '2rem 0' }}>No analytics data available yet.</p>
          ) : (
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={data.category}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={5}
                  dataKey="value"
                  nameKey="name"
                  label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                >
                  {data.category.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend verticalAlign="bottom" height={36}/>
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>

      </div>
    </div>
  );
}

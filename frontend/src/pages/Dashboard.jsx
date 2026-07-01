import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { 
  Users, UserCheck, GraduationCap, Award, Search, 
  Plus, Edit, Trash2, X, RefreshCw, LogOut, ChevronLeft, ChevronRight 
} from 'lucide-react';

export default function Dashboard() {
  const { token, user, logout, apiUrl } = useAuth();

  // Student list state
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  
  // Search / Filter / Pagination states
  const [search, setSearch] = useState('');
  const [department, setDepartment] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(5);
  const [totalPages, setTotalPages] = useState(1);
  const [totalStudents, setTotalStudents] = useState(0);

  // Stats state
  const [stats, setStats] = useState(null);
  const [statsLoading, setStatsLoading] = useState(true);

  // Add / Edit Modal state
  const [modal, setModal] = useState({ open: false, type: 'add', studentId: null });
  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    enrollment_number: '',
    department: 'Computer Science',
    status: 'Active',
    gpa: 0.0
  });
  const [saving, setSaving] = useState(false);

  // Fetch Dashboard Stats
  const fetchStats = async () => {
    setStatsLoading(true);
    try {
      const response = await fetch(`${apiUrl}/students/stats/summary`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (!response.ok) throw new Error('Failed to load metrics summary');
      const data = await response.json();
      setStats(data);
    } catch (err) {
      console.error(err);
    } finally {
      setStatsLoading(false);
    }
  };

  // Fetch paginated student list
  const fetchStudents = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      let queryParams = `page=${page}&size=${size}`;
      if (search) queryParams += `&search=${encodeURIComponent(search)}`;
      if (department) queryParams += `&department=${encodeURIComponent(department)}`;
      if (status) queryParams += `&status=${encodeURIComponent(status)}`;

      const response = await fetch(`${apiUrl}/students/?${queryParams}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) throw new Error('Could not load student records');
      const data = await response.json();
      setStudents(data.items);
      setTotalPages(data.pages);
      setTotalStudents(data.total);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchStudents();
    }
  }, [token, page, size, department, status]);

  // Handle live search (debounced or on submit, we can do live search by listening to input change or just triggering fetch when search term changes. Let's trigger search when search changes but reset to page 1)
  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      if (token) {
        setPage(1);
        fetchStudents();
      }
    }, 400);

    return () => clearTimeout(delayDebounceFn);
  }, [search]);

  useEffect(() => {
    if (token) {
      fetchStats();
    }
  }, [token, students]); // refetch stats if students change

  // Actions
  const handleOpenAdd = () => {
    setFormData({
      first_name: '',
      last_name: '',
      email: '',
      phone: '',
      enrollment_number: '',
      department: 'Computer Science',
      status: 'Active',
      gpa: 0.0
    });
    setModal({ open: true, type: 'add', studentId: null });
  };

  const handleOpenEdit = (student) => {
    setFormData({
      first_name: student.first_name,
      last_name: student.last_name,
      email: student.email,
      phone: student.phone || '',
      enrollment_number: student.enrollment_number,
      department: student.department,
      status: student.status,
      gpa: student.gpa
    });
    setModal({ open: true, type: 'edit', studentId: student.id });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg('');
    try {
      const isAdd = modal.type === 'add';
      const endpoint = isAdd ? `${apiUrl}/students/` : `${apiUrl}/students/${modal.studentId}`;
      const method = isAdd ? 'POST' : 'PUT';

      const response = await fetch(endpoint, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(formData)
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.detail || 'Could not save student data.');
      }

      setModal({ open: false, type: 'add', studentId: null });
      fetchStudents();
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (studentId) => {
    if (!window.confirm('Are you sure you want to delete this student record? This action cannot be undone.')) return;
    setErrorMsg('');
    try {
      const response = await fetch(`${apiUrl}/students/${studentId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) throw new Error('Could not delete student record.');
      fetchStudents();
    } catch (err) {
      setErrorMsg(err.message);
    }
  };

  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= totalPages) {
      setPage(newPage);
    }
  };

  return (
    <div className="container anim-fade-in" style={{ paddingTop: '2.5rem', paddingBottom: '4rem' }}>
      {/* Header bar */}
      <header className="flex-between glass-card" style={{ padding: '1rem 2rem', marginBottom: '2rem' }}>
        <div>
          <h1 style={{ fontSize: '1.4rem', fontWeight: 800, background: 'var(--primary-grad)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
            STUDENT PORTAL
          </h1>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
            Logged in as: <strong style={{ color: 'var(--text-primary)' }}>{user?.full_name}</strong> {user?.is_admin ? '(Admin)' : '(Staff)'}
          </p>
        </div>
        <button onClick={logout} className="btn btn-secondary" style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }}>
          <LogOut size={16} /> Sign Out
        </button>
      </header>

      {/* Stats KPI Widgets */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon-wrapper stat-icon-primary">
            <Users size={22} />
          </div>
          <div>
            <div className="stat-label">Total Enrollment</div>
            <div className="stat-val">{statsLoading ? '...' : stats?.total_students}</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon-wrapper stat-icon-success">
            <UserCheck size={22} />
          </div>
          <div>
            <div className="stat-label">Active Students</div>
            <div className="stat-val">{statsLoading ? '...' : stats?.active_students}</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon-wrapper stat-icon-info">
            <GraduationCap size={22} />
          </div>
          <div>
            <div className="stat-label">Alumni / Graduated</div>
            <div className="stat-val">{statsLoading ? '...' : stats?.graduated_students}</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon-wrapper stat-icon-warning">
            <Award size={22} />
          </div>
          <div>
            <div className="stat-label">Average GPA</div>
            <div className="stat-val">{statsLoading ? '...' : stats?.average_gpa.toFixed(2)}</div>
          </div>
        </div>
      </div>

      {errorMsg && (
        <div style={{
          background: 'rgba(239, 68, 68, 0.1)',
          border: '1px solid rgba(239, 68, 68, 0.2)',
          color: 'var(--danger)',
          padding: '0.75rem 1.25rem',
          borderRadius: 'var(--radius-sm)',
          marginBottom: '1.5rem',
          fontSize: '0.9rem'
        }}>
          {errorMsg}
        </div>
      )}

      {/* Main Student Directory Workspace */}
      <div className="glass-card" style={{ padding: '2rem' }}>
        <div className="flex-between" style={{ marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
          <h2 style={{ fontSize: '1.2rem', fontWeight: 700 }}>Students Directory</h2>
          
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button onClick={() => { fetchStudents(); fetchStats(); }} className="btn btn-secondary" style={{ padding: '0.5rem' }} title="Refresh">
              <RefreshCw size={16} />
            </button>
            <button onClick={handleOpenAdd} className="btn btn-primary" style={{ fontSize: '0.85rem' }}>
              <Plus size={16} /> Add Student
            </button>
          </div>
        </div>

        {/* Toolbar: Search and Filters */}
        <div className="toolbar">
          <div className="search-input-wrapper">
            <Search size={18} className="search-icon" />
            <input
              type="text"
              placeholder="Search name, email, or roll number..."
              className="form-control"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <select
              className="form-control"
              style={{ width: '180px' }}
              value={department}
              onChange={(e) => { setDepartment(e.target.value); setPage(1); }}
            >
              <option value="">All Departments</option>
              <option value="Computer Science">Computer Science</option>
              <option value="Mechanical Engineering">Mechanical Engineering</option>
              <option value="Electrical Engineering">Electrical Engineering</option>
              <option value="Civil Engineering">Civil Engineering</option>
            </select>

            <select
              className="form-control"
              style={{ width: '130px' }}
              value={status}
              onChange={(e) => { setStatus(e.target.value); setPage(1); }}
            >
              <option value="">All Statuses</option>
              <option value="Active">Active</option>
              <option value="Graduated">Graduated</option>
              <option value="Suspended">Suspended</option>
            </select>
          </div>
        </div>

        {/* Students Table */}
        {loading ? (
          <div className="flex-center" style={{ minHeight: '30vh', flexDirection: 'column', gap: '1rem' }}>
            <div className="spinner"></div>
            <p style={{ color: 'var(--text-secondary)' }}>Loading students record directory...</p>
          </div>
        ) : students.length === 0 ? (
          <div className="flex-center" style={{ minHeight: '35vh', flexDirection: 'column', color: 'var(--text-secondary)', gap: '0.5rem' }}>
            <p style={{ fontSize: '1.1rem', fontWeight: 600 }}>No Student Records Found</p>
            <p style={{ fontSize: '0.85rem' }}>Try modifying search keywords or clearing filters.</p>
          </div>
        ) : (
          <div>
            <div className="custom-table-container">
              <table className="custom-table">
                <thead>
                  <tr>
                    <th>Enrollment No</th>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Department</th>
                    <th>GPA</th>
                    <th>Status</th>
                    <th style={{ textAlign: 'center' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {students.map((student) => (
                    <tr key={student.id}>
                      <td style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{student.enrollment_number}</td>
                      <td style={{ fontWeight: 600 }}>{student.first_name} {student.last_name}</td>
                      <td style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>{student.email}</td>
                      <td>{student.department}</td>
                      <td style={{ fontWeight: 600 }}>{student.gpa.toFixed(2)}</td>
                      <td>
                        <span className={`badge badge-${student.status.toLowerCase()}`}>
                          {student.status}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', justifyContent: 'center', gap: '0.5rem' }}>
                          <button onClick={() => handleOpenEdit(student)} className="btn btn-secondary" style={{ padding: '0.4rem', color: '#6366f1' }} title="Edit Record">
                            <Edit size={14} />
                          </button>
                          <button onClick={() => handleDelete(student.id)} className="btn btn-secondary" style={{ padding: '0.4rem', color: '#ef4444' }} title="Delete Record">
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination Controls */}
            <div className="pagination-container">
              <div className="pagination-info">
                Showing <strong style={{ color: 'var(--text-primary)' }}>{students.length}</strong> of{' '}
                <strong style={{ color: 'var(--text-primary)' }}>{totalStudents}</strong> student records
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
                {/* Page Size Select */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Show:</span>
                  <select
                    className="form-control"
                    style={{ padding: '0.25rem 0.5rem', width: '70px', fontSize: '0.85rem' }}
                    value={size}
                    onChange={(e) => { setSize(parseInt(e.target.value)); setPage(1); }}
                  >
                    <option value={5}>5</option>
                    <option value={10}>10</option>
                    <option value={20}>20</option>
                    <option value={50}>50</option>
                  </select>
                </div>

                <div className="pagination-btn-group">
                  <button
                    onClick={() => handlePageChange(page - 1)}
                    disabled={page === 1}
                    className="btn btn-secondary"
                    style={{ padding: '0.4rem' }}
                  >
                    <ChevronLeft size={16} />
                  </button>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                    <span>Page</span>
                    <strong style={{ color: 'var(--text-primary)' }}>{page}</strong>
                    <span>of</span>
                    <strong style={{ color: 'var(--text-primary)' }}>{totalPages}</strong>
                  </div>

                  <button
                    onClick={() => handlePageChange(page + 1)}
                    disabled={page === totalPages || totalPages === 0}
                    className="btn btn-secondary"
                    style={{ padding: '0.4rem' }}
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ADD / EDIT STUDENT MODAL */}
      {modal.open && (
        <div className="modal-overlay">
          <div className="modal-content glass-card">
            <button onClick={() => setModal({ open: false, type: 'add', studentId: null })} className="modal-close">
              <X size={20} />
            </button>

            <h3 style={{ fontSize: '1.4rem', marginBottom: '1.5rem', background: 'var(--primary-grad)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
              {modal.type === 'add' ? 'Register New Student Profile' : 'Modify Student Profile'}
            </h3>

            <form onSubmit={handleSubmit}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group">
                  <label className="form-label" htmlFor="first_name">First Name</label>
                  <input
                    type="text"
                    id="first_name"
                    required
                    className="form-control"
                    placeholder="e.g. Alice"
                    value={formData.first_name}
                    onChange={(e) => setFormData({ ...formData, first_name: e.target.value })}
                  />
                </div>
                
                <div className="form-group">
                  <label className="form-label" htmlFor="last_name">Last Name</label>
                  <input
                    type="text"
                    id="last_name"
                    required
                    className="form-control"
                    placeholder="e.g. Johnson"
                    value={formData.last_name}
                    onChange={(e) => setFormData({ ...formData, last_name: e.target.value })}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: '1rem' }}>
                <div className="form-group">
                  <label className="form-label" htmlFor="email">Email Address</label>
                  <input
                    type="email"
                    id="email"
                    required
                    className="form-control"
                    placeholder="alice@example.com"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="phone">Phone Number</label>
                  <input
                    type="text"
                    id="phone"
                    className="form-control"
                    placeholder="e.g. 555-0199"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1.1fr 0.9fr', gap: '1rem' }}>
                <div className="form-group">
                  <label className="form-label" htmlFor="enrollment_number">Enrollment Roll No</label>
                  <input
                    type="text"
                    id="enrollment_number"
                    required
                    className="form-control"
                    placeholder="e.g. CS-2025-001"
                    value={formData.enrollment_number}
                    onChange={(e) => setFormData({ ...formData, enrollment_number: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="gpa">Current GPA</label>
                  <input
                    type="number"
                    id="gpa"
                    step="0.01"
                    min="0.0"
                    max="4.0"
                    required
                    className="form-control"
                    placeholder="e.g. 3.82"
                    value={formData.gpa}
                    onChange={(e) => setFormData({ ...formData, gpa: parseFloat(e.target.value) || 0.0 })}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: '1rem', marginBottom: '2rem' }}>
                <div className="form-group">
                  <label className="form-label" htmlFor="department">Academic Department</label>
                  <select
                    id="department"
                    required
                    className="form-control"
                    value={formData.department}
                    onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                  >
                    <option value="Computer Science">Computer Science</option>
                    <option value="Mechanical Engineering">Mechanical Engineering</option>
                    <option value="Electrical Engineering">Electrical Engineering</option>
                    <option value="Civil Engineering">Civil Engineering</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="status">Enrollment Status</label>
                  <select
                    id="status"
                    required
                    className="form-control"
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                  >
                    <option value="Active">Active</option>
                    <option value="Graduated">Graduated</option>
                    <option value="Suspended">Suspended</option>
                  </select>
                </div>
              </div>

              <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '1.5rem', display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
                <button type="button" onClick={() => setModal({ open: false, type: 'add', studentId: null })} className="btn btn-secondary">
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="btn btn-primary">
                  {saving ? 'Saving...' : 'Save Profile'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

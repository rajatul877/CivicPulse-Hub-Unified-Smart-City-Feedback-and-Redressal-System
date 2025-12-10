const API_BASE = process.env.NEXT_PUBLIC_API_BASE || '';

export async function loginOfficer(email, password, department) {
  const res = await fetch(`${API_BASE}/api/officer/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  });

  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(json.message || 'Login failed');
  }

  const { token, role, userId } = json;
  if (!role || !role.startsWith('OFFICER')) {
    throw new Error('User is not an officer');
  }

  // Save token and officer info. Department comes from the login form (UI) and is stored client-side.
  localStorage.setItem('token', token);
  localStorage.setItem('role', role);
  localStorage.setItem('officerId', String(userId));
  localStorage.setItem('department', department);

  return json;
}

export async function getAssignedComplaints(officerId, token) {
  const res = await fetch(`${API_BASE}/api/officer/assigned`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  if (!res.ok) {
    const json = await res.json().catch(() => ({}));
    throw new Error(json.message || 'Failed to fetch complaints');
  }
  return res.json();
}

export async function updateComplaintStatus(complaintId, status, token) {
  const res = await fetch(`${API_BASE}/api/officer/complaints/${complaintId}/update-status?status=${encodeURIComponent(status)}`, {
    method: 'PUT',
    headers: { Authorization: `Bearer ${token}` }
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.message || 'Failed to update complaint');
  return json;
}

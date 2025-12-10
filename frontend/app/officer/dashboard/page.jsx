"use client";
import React, { useEffect, useState } from "react";
import useOfficerAuth from "../../../hooks/useOfficerAuth";
import { getAssignedComplaints, updateComplaintStatus } from "../../../utils/officerApi";

function StatusBadge({ status }) {
  const base = "inline-block px-2 py-1 rounded text-xs font-medium";
  if (!status) return <span className={`${base} bg-gray-100 text-gray-800`}>Unknown</span>;
  if (status === "IN_PROGRESS") return <span className={`${base} bg-yellow-100 text-yellow-800`}>In Progress</span>;
  if (status === "RESOLVED") return <span className={`${base} bg-green-100 text-green-800`}>Resolved</span>;
  if (status === "OPEN" || status === "NEW") return <span className={`${base} bg-blue-100 text-blue-800`}>Open</span>;
  return <span className={`${base} bg-gray-100 text-gray-800`}>{status}</span>;
}

export default function OfficerDashboardPage() {
  const { loading, officerId, department, token, logout } = useOfficerAuth();
  const [complaints, setComplaints] = useState([]);
  const [loadingList, setLoadingList] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (loading) return;
    if (!token) return;
    fetchComplaints();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, token]);

  async function fetchComplaints() {
    setError(null);
    setLoadingList(true);
    try {
      const data = await getAssignedComplaints(officerId, token);
      // Ensure only complaints for this department are shown (extra safety)
      const filtered = (data || []).filter(c => !c.department || c.department.toLowerCase() === (department || '').toLowerCase());
      setComplaints(filtered);
    } catch (err) {
      setError(err.message || 'Failed to load complaints');
    } finally {
      setLoadingList(false);
    }
  }

  async function handleUpdateStatus(id, status) {
    try {
      await updateComplaintStatus(id, status, token);
      setComplaints(prev => prev.map(c => c.id === id ? { ...c, status } : c));
    } catch (err) {
      setError(err.message || 'Failed to update status');
    }
  }

  if (loading) return <div className="p-6">Loading...</div>;

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-5xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-xl font-semibold">Officer Dashboard</h1>
          <div className="flex items-center gap-4">
            <div className="text-sm text-gray-600">Dept: <strong>{department}</strong></div>
            <button onClick={logout} className="px-3 py-1 rounded bg-red-50 text-red-700">Logout</button>
          </div>
        </div>

        {error && <div className="mb-4 p-3 bg-red-50 text-red-700 rounded">{error}</div>}

        <div className="bg-white rounded shadow p-4">
          <h2 className="text-lg font-medium mb-4">Assigned Complaints</h2>

          {loadingList ? (
            <div>Loading complaints...</div>
          ) : complaints.length === 0 ? (
            <div className="text-gray-500">No complaints assigned to your department.</div>
          ) : (
            <div className="space-y-4">
              {complaints.map((c) => (
                <div key={c.id} className="border rounded p-4 flex flex-col md:flex-row md:justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <h3 className="text-md font-semibold">{c.title}</h3>
                      <StatusBadge status={c.status} />
                    </div>
                    <div className="text-sm text-gray-600 mt-1">Category: {c.category}</div>
                    <p className="mt-2 text-gray-700">{c.description}</p>
                    <div className="mt-2 text-sm text-gray-500">Location: {c.location || '—'}</div>
                  </div>

                  <div className="flex-shrink-0 flex flex-col items-end gap-2">
                    <button
                      onClick={() => handleUpdateStatus(c.id, 'IN_PROGRESS')}
                      className="px-3 py-1 bg-yellow-100 text-yellow-800 rounded disabled:opacity-60"
                      disabled={c.status === 'IN_PROGRESS' || c.status === 'RESOLVED'}
                    >
                      Start Work
                    </button>

                    <button
                      onClick={() => handleUpdateStatus(c.id, 'RESOLVED')}
                      className="px-3 py-1 bg-green-100 text-green-800 rounded disabled:opacity-60"
                      disabled={c.status === 'RESOLVED'}
                    >
                      Mark Resolved
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Navbar from '@/components/Navbar';
import apiClient from '@/lib/api';

export default function AccessRulesPage() {
  const { id: projectId } = useParams();
  const [project, setProject] = useState(null);
  const [allKeys, setAllKeys] = useState([]);
  const [assignedKeys, setAssignedKeys] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchData();
  }, [projectId]);

  const fetchData = async () => {
    try {
      const [projectRes, keysRes, accessRes] = await Promise.all([
        apiClient.get(`/api/projects/${projectId}`),
        apiClient.get('/api/api-keys'),
        apiClient.get(`/api/projects/${projectId}/keys`),
      ]);

      if (projectRes.success) setProject(projectRes.data);
      if (keysRes.success) setAllKeys(keysRes.data?.items || keysRes.data || []);
      if (accessRes.success) setAssignedKeys(accessRes.data || []);
    } catch (err) {
      setError('Failed to load data.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleAssign = async (apiKeyId) => {
    try {
      const result = await apiClient.post(`/api/projects/${projectId}/keys/assign`, { api_key_id: apiKeyId });
      if (result.success) {
        fetchData();
      } else {
        alert(result.message);
      }
    } catch (err) {
      alert('Failed to assign key.');
    }
  };

  const handleRevoke = async (apiKeyId) => {
    if (!confirm('Revoke this API key from project?')) return;
    try {
      const result = await apiClient.post(`/api/projects/${projectId}/keys/revoke`, { api_key_id: apiKeyId });
      if (result.success) {
        fetchData();
      } else {
        alert(result.message);
      }
    } catch (err) {
      alert('Failed to revoke key.');
    }
  };

  const assignedIds = assignedKeys.map(a => a.api_key_id);

  return (
    <div>
      <Navbar />
      <main className="max-w-7xl mx-auto px-4 py-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-2">
          Access Rules: {project?.name || `Project #${projectId}`}
        </h2>
        <p className="text-gray-500 mb-6">Manage which API keys this project can access.</p>

        {error && (
          <div className="bg-red-50 text-red-600 px-4 py-3 rounded-lg text-sm mb-6 border border-red-200">{error}</div>
        )}

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="text-left px-6 py-3 font-medium text-gray-500">API Key Name</th>
                  <th className="text-left px-6 py-3 font-medium text-gray-500">Provider</th>
                  <th className="text-left px-6 py-3 font-medium text-gray-500">Key</th>
                  <th className="text-left px-6 py-3 font-medium text-gray-500">Status</th>
                  <th className="text-right px-6 py-3 font-medium text-gray-500">Access</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {loading ? (
                  <tr><td colSpan="5" className="px-6 py-8 text-center text-gray-500">Loading...</td></tr>
                ) : allKeys.length === 0 ? (
                  <tr><td colSpan="5" className="px-6 py-8 text-center text-gray-500">No API keys available.</td></tr>
                ) : allKeys.map((key) => {
                  const isAssigned = assignedIds.includes(key.id);
                  return (
                    <tr key={key.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 font-medium text-gray-900">{key.name}</td>
                      <td className="px-6 py-4 text-gray-600">{key.provider}</td>
                      <td className="px-6 py-4 font-mono text-gray-500">****{key.last4}</td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${key.is_active ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                          {key.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        {isAssigned ? (
                          <button
                            onClick={() => handleRevoke(key.id)}
                            className="px-3 py-1 bg-red-100 text-red-700 rounded-md text-xs font-medium hover:bg-red-200 transition-colors"
                          >
                            Revoke
                          </button>
                        ) : (
                          <button
                            onClick={() => handleAssign(key.id)}
                            className="px-3 py-1 bg-green-100 text-green-700 rounded-md text-xs font-medium hover:bg-green-200 transition-colors"
                          >
                            Assign
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
}
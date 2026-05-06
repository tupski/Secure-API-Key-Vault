'use client';

import { useEffect, useState } from 'react';
import Navbar from '@/components/Navbar';
import apiClient from '@/lib/api';

export default function ApiKeysPage() {
  const [keys, setKeys] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingKey, setEditingKey] = useState(null);
  const [form, setForm] = useState({ name: '', provider: '', apiKey: '', notes: '' });
  const [error, setError] = useState('');

  useEffect(() => { fetchKeys(); }, []);

  const fetchKeys = async () => {
    try {
      const result = await apiClient.get('/api/api-keys');
      if (result.success) {
        setKeys(result.data?.items || result.data || []);
      }
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  const resetForm = () => {
    setForm({ name: '', provider: '', apiKey: '', notes: '' });
    setEditingKey(null);
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      if (editingKey) {
        const payload = { name: form.name, provider: form.provider, notes: form.notes };
        if (form.apiKey) payload.apiKey = form.apiKey;
        const result = await apiClient.put(`/api/api-keys/${editingKey.id}`, payload);
        if (!result.success) { setError(result.message); return; }
      } else {
        const result = await apiClient.post('/api/api-keys', form);
        if (!result.success) { setError(result.message); return; }
      }
      setShowForm(false);
      resetForm();
      fetchKeys();
    } catch (err) { setError('An error occurred.'); }
  };

  const handleEdit = (key) => {
    setEditingKey(key);
    setForm({ name: key.name, provider: key.provider, apiKey: '', notes: key.notes || '' });
    setShowForm(true);
  };

  const handleCopy = async (key) => {
    try {
      const result = await apiClient.post(`/api/api-keys/${key.id}/reveal`);
      if (result.success && result.data?.apiKey) {
        await navigator.clipboard.writeText(result.data.apiKey);
        alert('API key copied to clipboard!');
      } else {
        alert('Failed to reveal API key.');
      }
    } catch (err) {
      console.error(err);
      alert('Failed to copy API key.');
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to delete this API key?')) return;
    try {
      await apiClient.delete(`/api/api-keys/${id}`);
      fetchKeys();
    } catch (err) { console.error(err); }
  };

  const filtered = keys.filter(k =>
    k.name.toLowerCase().includes(search.toLowerCase()) ||
    k.provider.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div>
      <Navbar />
      <main className="max-w-7xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-gray-900">API Keys</h2>
          <button
            onClick={() => { resetForm(); setShowForm(!showForm); }}
            className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors text-sm font-medium"
          >
            {showForm ? 'Cancel' : '+ Add API Key'}
          </button>
        </div>

        {showForm && (
          <form onSubmit={handleSubmit} className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              {editingKey ? 'Edit API Key' : 'Add New API Key'}
            </h3>
            {error && <div className="bg-red-50 text-red-600 px-4 py-2 rounded-lg text-sm mb-4 border border-red-200">{error}</div>}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Name *</label>
                <input type="text" value={form.name} onChange={(e) => setForm({...form, name: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-gray-900" required />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Provider *</label>
                <input type="text" value={form.provider} onChange={(e) => setForm({...form, provider: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-gray-900" required />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  API Key Value {editingKey ? '(leave blank to keep current)' : '*'}
                </label>
                <input type="text" value={form.apiKey} onChange={(e) => setForm({...form, apiKey: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-gray-900"
                  required={!editingKey} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
                <input type="text" value={form.notes} onChange={(e) => setForm({...form, notes: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-gray-900" />
              </div>
            </div>
            <button type="submit" className="mt-4 px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors text-sm font-medium">
              {editingKey ? 'Update' : 'Save'}
            </button>
          </form>
        )}

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="p-4 border-b border-gray-200">
            <input type="text" placeholder="Search API keys..." value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full md:w-1/3 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-gray-900 text-sm" />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="text-left px-6 py-3 font-medium text-gray-500">Name</th>
                  <th className="text-left px-6 py-3 font-medium text-gray-500">Provider</th>
                  <th className="text-left px-6 py-3 font-medium text-gray-500">Key</th>
                  <th className="text-left px-6 py-3 font-medium text-gray-500">Status</th>
                  <th className="text-right px-6 py-3 font-medium text-gray-500">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {loading ? (
                  <tr><td colSpan="5" className="px-6 py-8 text-center text-gray-500">Loading...</td></tr>
                ) : filtered.length === 0 ? (
                  <tr><td colSpan="5" className="px-6 py-8 text-center text-gray-500">No API keys found.</td></tr>
                ) : filtered.map((key) => (
                  <tr key={key.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 font-medium text-gray-900">{key.name}</td>
                    <td className="px-6 py-4 text-gray-600">{key.provider}</td>
                    <td className="px-6 py-4 font-mono text-gray-500">****{key.last4}</td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${key.is_active ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                        {key.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right space-x-2">
                      <button onClick={() => handleCopy(key)} className="text-blue-600 hover:text-blue-800 text-sm font-medium" title="Copy API key">Copy</button>
                      <button onClick={() => handleEdit(key)} className="text-indigo-600 hover:text-indigo-800 text-sm font-medium">Edit</button>
                      <button onClick={() => handleDelete(key.id)} className="text-red-600 hover:text-red-800 text-sm font-medium">Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
}
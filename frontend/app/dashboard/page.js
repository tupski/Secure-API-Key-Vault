'use client';

import { useEffect, useState } from 'react';
import Navbar from '@/components/Navbar';
import apiClient from '@/lib/api';

export default function DashboardPage() {
  const [stats, setStats] = useState({ apiKeys: 0, projects: 0, auditLogs: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchStats() {
      try {
        const [keysRes, projectsRes, logsRes] = await Promise.all([
          apiClient.get('/api/api-keys'),
          apiClient.get('/api/projects'),
          apiClient.get('/api/audit-logs?limit=1'),
        ]);

        setStats({
          apiKeys: keysRes.data?.items?.length || keysRes.data?.length || 0,
          projects: projectsRes.data?.items?.length || projectsRes.data?.length || 0,
          auditLogs: logsRes.data?.pagination?.total || 0,
        });
      } catch (err) {
        console.error('Failed to fetch stats:', err);
      } finally {
        setLoading(false);
      }
    }
    fetchStats();
  }, []);

  return (
    <div>
      <Navbar />
      <main className="max-w-7xl mx-auto px-4 py-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-6">Dashboard</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-500">Total API Keys</p>
                <p className="text-3xl font-bold text-indigo-600 mt-1">
                  {loading ? '...' : stats.apiKeys}
                </p>
              </div>
              <div className="w-12 h-12 bg-indigo-100 rounded-lg flex items-center justify-center">
                🔑
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-500">Projects</p>
                <p className="text-3xl font-bold text-green-600 mt-1">
                  {loading ? '...' : stats.projects}
                </p>
              </div>
              <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                📁
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-500">Audit Logs</p>
                <p className="text-3xl font-bold text-orange-600 mt-1">
                  {loading ? '...' : stats.auditLogs}
                </p>
              </div>
              <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center">
                📋
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
import { useEffect, useState } from 'react';
import { api } from '../services/api';

function Executions() {
  const [executions, setExecutions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadExecutions();
    const interval = setInterval(loadExecutions, 5000);
    return () => clearInterval(interval);
  }, []);

  const loadExecutions = async () => {
    try {
      const { data } = await api.getExecutions();
      setExecutions(data);
      setLoading(false);
    } catch (error) {
      console.error('Failed to load executions', error);
      setLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const styles: Record<string, string> = {
      passed: 'bg-gradient-to-r from-green-500 to-green-600 text-white',
      failed: 'bg-gradient-to-r from-red-500 to-red-600 text-white',
      running: 'bg-gradient-to-r from-blue-500 to-blue-600 text-white animate-pulse',
      pending: 'bg-gradient-to-r from-yellow-500 to-yellow-600 text-white',
    };
    
    return (
      <span className={`px-3 py-1 rounded-full text-xs font-bold ${styles[status] || 'bg-gray-500 text-white'}`}>
        {status.toUpperCase()}
      </span>
    );
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-slide-up">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold text-slate-800">Test Executions</h2>
          <p className="text-slate-500 mt-1">Monitor all test runs in real-time</p>
        </div>
        <div className="flex items-center space-x-2">
          <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm font-medium">
            {executions.length} Total
          </span>
        </div>
      </div>

      {/* Executions Table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-gradient-to-r from-slate-100 to-slate-50 border-b border-slate-200">
                <th className="text-left py-4 px-6 text-sm font-semibold text-slate-600">ID</th>
                <th className="text-left py-4 px-6 text-sm font-semibold text-slate-600">Status</th>
                <th className="text-left py-4 px-6 text-sm font-semibold text-slate-600">Started</th>
                <th className="text-left py-4 px-6 text-sm font-semibold text-slate-600">Duration</th>
                <th className="text-left py-4 px-6 text-sm font-semibold text-slate-600">Environment</th>
              </tr>
            </thead>
            <tbody>
              {executions.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center">
                    <div className="flex flex-col items-center">
                      <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mb-4">
                        <svg className="w-8 h-8 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                        </svg>
                      </div>
                      <p className="text-slate-500 font-medium">No executions yet</p>
                      <p className="text-slate-400 text-sm mt-1">Run a test to see results here</p>
                    </div>
                  </td>
                </tr>
              ) : (
                executions.map((execution) => (
                  <tr 
                    key={execution.id} 
                    className="border-b border-slate-100 hover:bg-slate-50 transition-colors"
                  >
                    <td className="py-4 px-6">
                      <code className="px-2 py-1 bg-slate-100 text-slate-700 rounded text-sm font-mono">
                        {execution.id.substring(0, 8)}
                      </code>
                    </td>
                    <td className="py-4 px-6">
                      {getStatusBadge(execution.status)}
                    </td>
                    <td className="py-4 px-6 text-slate-600 text-sm">
                      {new Date(execution.started_at).toLocaleString()}
                    </td>
                    <td className="py-4 px-6">
                      <span className="px-3 py-1 bg-slate-100 text-slate-700 rounded-lg text-sm font-medium">
                        {execution.duration ? `${(execution.duration / 1000).toFixed(2)}s` : '-'}
                      </span>
                    </td>
                    <td className="py-4 px-6 text-slate-600 text-sm">
                      {execution.environment || 'local'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default Executions;
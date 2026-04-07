import { useState, useEffect } from 'react';
import { Plus, Copy, Trash2, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { createNewKey, getAllKeys, deactivateKey, renewKey } from '@/lib/supabaseKeys';
import { VPNKey } from '@/lib/supabase';

export default function SupabaseKeyManager() {
  const [keys, setKeys] = useState<VPNKey[]>([]);
  const [loading, setLoading] = useState(false);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [formData, setFormData] = useState({
    role: 'Member' as 'Member' | 'Owner',
    duration: '30',
    email: '',
    name: '',
  });

  // Load all keys on mount
  useEffect(() => {
    loadKeys();
  }, []);

  const loadKeys = async () => {
    setLoading(true);
    try {
      const allKeys = await getAllKeys();
      setKeys(allKeys);
    } catch (err) {
      toast.error('Failed to load keys');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateKey = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const newKey = await createNewKey(
        formData.role,
        parseInt(formData.duration),
        formData.email || undefined,
        formData.name || undefined
      );

      if (newKey) {
        toast.success(`Key created: ${newKey.access_key}`);
        setFormData({ role: 'Member', duration: '30', email: '', name: '' });
        setShowCreateForm(false);
        await loadKeys();
      } else {
        toast.error('Failed to create key');
      }
    } catch (err) {
      toast.error('Error creating key');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleCopyKey = (key: string) => {
    navigator.clipboard.writeText(key);
    toast.success('Key copied to clipboard');
  };

  const handleDeactivateKey = async (accessKey: string) => {
    if (!confirm('Are you sure you want to deactivate this key?')) return;

    setLoading(true);
    try {
      const success = await deactivateKey(accessKey);
      if (success) {
        toast.success('Key deactivated');
        await loadKeys();
      } else {
        toast.error('Failed to deactivate key');
      }
    } catch (err) {
      toast.error('Error deactivating key');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleRenewKey = async (accessKey: string) => {
    const days = prompt('Enter renewal duration (days):', '30');
    if (!days) return;

    setLoading(true);
    try {
      const success = await renewKey(accessKey, parseInt(days));
      if (success) {
        toast.success('Key renewed');
        await loadKeys();
      } else {
        toast.error('Failed to renew key');
      }
    } catch (err) {
      toast.error('Error renewing key');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString();
  };

  return (
    <div className="w-full max-w-4xl mx-auto p-6 bg-gradient-to-br from-slate-900 to-slate-800 rounded-2xl border border-slate-700">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-white">VPN Key Manager</h2>
        <div className="flex gap-2">
          <button
            onClick={loadKeys}
            disabled={loading}
            className="p-2 bg-slate-700 hover:bg-slate-600 rounded-lg text-white transition-colors"
            title="Refresh keys"
          >
            <RefreshCw className="w-5 h-5" />
          </button>
          <button
            onClick={() => setShowCreateForm(!showCreateForm)}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg text-white font-semibold transition-colors"
          >
            <Plus className="w-5 h-5" />
            Create Key
          </button>
        </div>
      </div>

      {/* Create Form */}
      {showCreateForm && (
        <form onSubmit={handleCreateKey} className="mb-6 p-4 bg-slate-800 rounded-lg border border-slate-600">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Role</label>
              <select
                value={formData.role}
                onChange={(e) => setFormData({ ...formData, role: e.target.value as 'Member' | 'Owner' })}
                className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded text-white focus:outline-none focus:border-blue-500"
              >
                <option value="Member">Member</option>
                <option value="Owner">Owner</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Duration (days)</label>
              <input
                type="number"
                min="1"
                max="365"
                value={formData.duration}
                onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded text-white focus:outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Email (optional)</label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                placeholder="user@example.com"
                className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded text-white focus:outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Name (optional)</label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="User Name"
                className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded text-white focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div className="flex gap-2">
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 bg-green-600 hover:bg-green-700 rounded text-white font-semibold transition-colors disabled:opacity-50"
            >
              {loading ? 'Creating...' : 'Create Key'}
            </button>
            <button
              type="button"
              onClick={() => setShowCreateForm(false)}
              className="px-4 py-2 bg-slate-600 hover:bg-slate-700 rounded text-white font-semibold transition-colors"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Keys Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-sm text-slate-300">
          <thead className="border-b border-slate-600">
            <tr>
              <th className="text-left py-3 px-4 font-semibold">Access Key</th>
              <th className="text-left py-3 px-4 font-semibold">Role</th>
              <th className="text-left py-3 px-4 font-semibold">Email</th>
              <th className="text-left py-3 px-4 font-semibold">Expiry</th>
              <th className="text-left py-3 px-4 font-semibold">Status</th>
              <th className="text-center py-3 px-4 font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody>
            {keys.length === 0 ? (
              <tr>
                <td colSpan={6} className="text-center py-8 text-slate-400">
                  {loading ? 'Loading keys...' : 'No keys found'}
                </td>
              </tr>
            ) : (
              keys.map((key) => (
                <tr key={key.id} className="border-b border-slate-700 hover:bg-slate-700/50 transition-colors">
                  <td className="py-3 px-4 font-mono text-blue-400">{key.access_key}</td>
                  <td className="py-3 px-4">
                    <span
                      className={`px-2 py-1 rounded text-xs font-semibold ${
                        key.role === 'Owner' ? 'bg-purple-600 text-white' : 'bg-slate-600 text-slate-200'
                      }`}
                    >
                      {key.role}
                    </span>
                  </td>
                  <td className="py-3 px-4">{key.email || '-'}</td>
                  <td className="py-3 px-4">{formatDate(key.expiry_date)}</td>
                  <td className="py-3 px-4">
                    <span className={`px-2 py-1 rounded text-xs font-semibold ${
                      key.is_active ? 'bg-green-600 text-white' : 'bg-red-600 text-white'
                    }`}>
                      {key.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex justify-center gap-2">
                      <button
                        onClick={() => handleCopyKey(key.access_key)}
                        className="p-1 hover:bg-slate-600 rounded transition-colors"
                        title="Copy key"
                      >
                        <Copy className="w-4 h-4 text-blue-400" />
                      </button>
                      <button
                        onClick={() => handleRenewKey(key.access_key)}
                        disabled={!key.is_active || loading}
                        className="p-1 hover:bg-slate-600 rounded transition-colors disabled:opacity-50"
                        title="Renew key"
                      >
                        <RefreshCw className="w-4 h-4 text-yellow-400" />
                      </button>
                      <button
                        onClick={() => handleDeactivateKey(key.access_key)}
                        disabled={!key.is_active || loading}
                        className="p-1 hover:bg-slate-600 rounded transition-colors disabled:opacity-50"
                        title="Deactivate key"
                      >
                        <Trash2 className="w-4 h-4 text-red-400" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

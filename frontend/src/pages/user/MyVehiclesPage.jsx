import React, { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Car, Pencil, Plus, Trash2 } from 'lucide-react';
import { UserShell } from '../../layouts/UserShell';
import { api, extractApiError } from '../../services/api';
import { SkeletonTable } from '../../components/ui/Skeleton';

export function MyVehiclesPage() {
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState(null);
  const [vehicleNumber, setVehicleNumber] = useState('');
  const [vehicleType, setVehicleType] = useState('Car');
  const [vehicleModel, setVehicleModel] = useState('');
  const [vehicleColor, setVehicleColor] = useState('');
  const [saving, setSaving] = useState(false);

  const loadVehicles = async () => {
    try {
      const { data } = await api.get('/vehicles');
      if (data.success) setVehicles(data.vehicles);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadVehicles();
  }, []);

  const resetForm = () => {
    setEditingId(null);
    setVehicleNumber('');
    setVehicleType('Car');
    setVehicleModel('');
    setVehicleColor('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingId) {
        const { data } = await api.put(`/vehicles/${editingId}`, {
          vehicleNumber,
          vehicleType,
          vehicleModel,
          vehicleColor,
        });
        setVehicles((prev) =>
          prev.map((v) => (v._id === editingId ? data.vehicle : v))
        );
        toast.success('Vehicle updated');
      } else {
        const { data } = await api.post('/vehicles', {
          vehicleNumber,
          vehicleType,
          vehicleModel,
          vehicleColor,
        });
        setVehicles((prev) => [data.vehicle, ...prev]);
        toast.success('Vehicle registered');
      }
      resetForm();
    } catch (err) {
      toast.error(extractApiError(err, 'Could not save vehicle'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/vehicles/${id}`);
      setVehicles((prev) => prev.filter((v) => v._id !== id));
      toast.success('Vehicle removed');
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to remove vehicle'));
    }
  };

  const startEdit = (v) => {
    setEditingId(v._id);
    setVehicleNumber(v.vehicleNumber);
    setVehicleType(v.vehicleType);
    setVehicleModel(v.vehicleModel);
    setVehicleColor(v.vehicleColor);
  };

  return (
    <UserShell pageTitle="My Vehicles">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              {editingId ? 'Edit Vehicle' : 'Register New Vehicle'}
            </h2>
            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Registration Number
                </label>
                <input
                  type="text"
                  required
                  value={vehicleNumber}
                  onChange={(e) => setVehicleNumber(e.target.value.toUpperCase())}
                  placeholder="KA01AB1234"
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 font-mono text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Vehicle Category
                </label>
                <select
                  value={vehicleType}
                  onChange={(e) => setVehicleType(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                >
                  <option value="Car">Car</option>
                  <option value="SUV">SUV</option>
                  <option value="Bike">Bike</option>
                  <option value="EV">EV</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Vehicle Model
                </label>
                <input
                  type="text"
                  required
                  value={vehicleModel}
                  onChange={(e) => setVehicleModel(e.target.value)}
                  placeholder="Hyundai Ioniq 5"
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Vehicle Color
                </label>
                <input
                  type="text"
                  required
                  value={vehicleColor}
                  onChange={(e) => setVehicleColor(e.target.value)}
                  placeholder="Arctic Silver"
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>

              <div className="flex gap-2 pt-2">
                {editingId && (
                  <button
                    type="button"
                    onClick={resetForm}
                    className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 dark:border-slate-700 dark:text-slate-300"
                  >
                    Cancel
                  </button>
                )}
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50 dark:bg-blue-600 dark:hover:bg-blue-500"
                >
                  <Plus className="h-4 w-4" />
                  {saving ? 'Saving...' : editingId ? 'Update Vehicle' : 'Add Vehicle'}
                </button>
              </div>
            </form>
          </div>
        </div>

        <div className="lg:col-span-8">
          {loading ? (
            <SkeletonTable rows={4} />
          ) : vehicles.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-10 text-center dark:border-slate-800 dark:bg-slate-900">
              <Car className="mx-auto h-8 w-8 text-slate-400" />
              <h3 className="mt-3 font-display text-base font-semibold text-slate-900 dark:text-white">
                No vehicles registered
              </h3>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Add your first vehicle using the form to speed up slot reservations.
              </p>
            </div>
          ) : (
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
                  <tr>
                    <th className="px-5 py-3">Registration</th>
                    <th className="px-5 py-3">Category</th>
                    <th className="px-5 py-3">Model</th>
                    <th className="px-5 py-3">Color</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {vehicles.map((v) => (
                    <tr
                      key={v._id}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                    >
                      <td className="px-5 py-3.5 font-mono font-semibold text-slate-900 dark:text-white">
                        {v.vehicleNumber}
                      </td>
                      <td className="px-5 py-3.5 text-slate-700 dark:text-slate-300">
                        {v.vehicleType}
                      </td>
                      <td className="px-5 py-3.5 text-slate-700 dark:text-slate-300">
                        {v.vehicleModel}
                      </td>
                      <td className="px-5 py-3.5 text-slate-500 dark:text-slate-400">
                        {v.vehicleColor}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => startEdit(v)}
                            className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-white"
                            aria-label="Edit vehicle"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDelete(v._id)}
                            className="rounded-md p-1.5 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/50"
                            aria-label="Delete vehicle"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </UserShell>
  );
}

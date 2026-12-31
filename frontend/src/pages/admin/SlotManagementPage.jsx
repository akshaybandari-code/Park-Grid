import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { AdminShell } from '../../layouts/AdminShell';
import { useSocket } from '../../context/SocketContext';
import { api, extractApiError } from '../../services/api';

export function SlotManagementPage() {
  const { socket } = useSocket();
  const [slots, setSlots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState(null);
  const [slotNumber, setSlotNumber] = useState('');
  const [floor, setFloor] = useState('Ground');
  const [parkingType, setParkingType] = useState('Car');
  const [status, setStatus] = useState('Available');
  const [hourlyRate, setHourlyRate] = useState(30);
  const [saving, setSaving] = useState(false);

  const loadSlots = async () => {
    try {
      const { data } = await api.get('/parking/slots');
      if (data.success) setSlots(data.slots);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadSlots();
  }, []);

  useEffect(() => {
    if (!socket) return;
    const onUpdate = (u) => {
      setSlots((prev) =>
        prev.some((s) => s._id === u._id)
          ? prev.map((s) => (s._id === u._id ? u : s))
          : [...prev, u]
      );
    };
    const onDelete = ({ _id }) => {
      setSlots((prev) => prev.filter((s) => s._id !== _id));
    };
    socket.on('slot:updated', onUpdate);
    socket.on('slot:created', onUpdate);
    socket.on('slot:deleted', onDelete);
    return () => {
      socket.off('slot:updated', onUpdate);
      socket.off('slot:created', onUpdate);
      socket.off('slot:deleted', onDelete);
    };
  }, [socket]);

  const resetForm = () => {
    setEditingId(null);
    setSlotNumber('');
    setFloor('Ground');
    setParkingType('Car');
    setStatus('Available');
    setHourlyRate(30);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingId) {
        await api.put(`/admin/parking/slots/${editingId}`, {
          slotNumber,
          floor,
          parkingType,
          status,
          hourlyRate: Number(hourlyRate),
        });
        toast.success('Parking slot updated');
      } else {
        await api.post('/admin/parking/slots', {
          slotNumber,
          floor,
          parkingType,
          status,
          hourlyRate: Number(hourlyRate),
        });
        toast.success('Parking slot created');
      }
      resetForm();
      await loadSlots();
    } catch (err) {
      toast.error(extractApiError(err, 'Slot operation failed'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/admin/parking/slots/${id}`);
      toast.success('Slot deleted');
      await loadSlots();
    } catch (err) {
      toast.error(extractApiError(err, 'Cannot delete slot'));
    }
  };

  return (
    <AdminShell pageTitle="Parking Slot Management">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              {editingId ? 'Edit Parking Slot' : 'Add Parking Slot'}
            </h2>
            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Unique Slot Number
                </label>
                <input
                  type="text"
                  required
                  value={slotNumber}
                  onChange={(e) => setSlotNumber(e.target.value.toUpperCase())}
                  placeholder="L2-01"
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm dark:border-slate-700 dark:bg-slate-950"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Floor
                  </label>
                  <input
                    type="text"
                    required
                    value={floor}
                    onChange={(e) => setFloor(e.target.value)}
                    placeholder="Ground"
                    className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Type
                  </label>
                  <select
                    value={parkingType}
                    onChange={(e) => setParkingType(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                  >
                    <option value="Car">Car</option>
                    <option value="SUV">SUV</option>
                    <option value="Bike">Bike</option>
                    <option value="EV">EV</option>
                    <option value="General">General</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Hourly Rate (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={hourlyRate}
                    onChange={(e) => setHourlyRate(Number(e.target.value))}
                    className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm dark:border-slate-700 dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Status
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                  >
                    <option value="Available">Available</option>
                    <option value="Maintenance">Maintenance</option>
                    {editingId && <option value="Reserved">Reserved</option>}
                    {editingId && <option value="Occupied">Occupied</option>}
                  </select>
                </div>
              </div>

              <div className="flex gap-2">
                {editingId && (
                  <button
                    type="button"
                    onClick={resetForm}
                    className="flex-1 rounded-lg border border-slate-200 py-2 text-xs font-medium dark:border-slate-700"
                  >
                    Cancel
                  </button>
                )}
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 py-2 text-sm font-medium text-white hover:bg-slate-800 dark:bg-blue-600"
                >
                  <Plus className="h-4 w-4" />
                  {saving ? 'Saving...' : editingId ? 'Update Slot' : 'Add Slot'}
                </button>
              </div>
            </form>
          </div>
        </div>

        <div className="lg:col-span-8">
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3">Slot</th>
                  <th className="px-4 py-3">Floor</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Rate</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                      Loading slots...
                    </td>
                  </tr>
                ) : (
                  slots.map((s) => (
                    <tr key={s._id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                      <td className="px-4 py-3 font-mono font-semibold text-slate-900 dark:text-white">
                        {s.slotNumber}
                      </td>
                      <td className="px-4 py-3">{s.floor}</td>
                      <td className="px-4 py-3">{s.parkingType}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`font-medium ${
                            s.status === 'Available'
                              ? 'text-emerald-600'
                              : s.status === 'Reserved'
                              ? 'text-blue-600'
                              : s.status === 'Occupied'
                              ? 'text-rose-600'
                              : 'text-slate-500'
                          }`}
                        >
                          {s.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums">
                        ₹{s.hourlyRate}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(s._id);
                              setSlotNumber(s.slotNumber);
                              setFloor(s.floor);
                              setParkingType(s.parkingType);
                              setStatus(s.status);
                              setHourlyRate(s.hourlyRate);
                            }}
                            className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDelete(s._id)}
                            className="rounded-md p-1.5 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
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
      </div>
    </AdminShell>
  );
}

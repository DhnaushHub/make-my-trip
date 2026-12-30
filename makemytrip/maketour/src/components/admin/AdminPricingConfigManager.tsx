import { useCallback, useEffect, useState } from 'react';
import { Edit2, Plus, Search } from 'lucide-react';
import {
  fetchAdminPricingConfigurations,
  fetchAdminActivePricingConfigurations,
  createAdminPricingConfiguration,
  updateAdminPricingConfiguration,
  deleteAdminPricingConfiguration,
  type PricingConfiguration,
} from '../../services/tourism/tourismService';
import { AdminConfirmDialog } from './AdminConfirmDialog';
import { AdminDataTable, type Column } from './AdminDataTable';
import { AdminFormField } from './AdminFormField';
import { AdminPagination } from './AdminPagination';

const SERVICE_TYPES = ['flight', 'train', 'bus', 'cab', 'hotel', 'restaurant'] as const;
type ServiceType = typeof SERVICE_TYPES[number];

export function AdminPricingConfigManager({ notify }: { notify: (message: string, type: 'success' | 'error') => void }) {
  const [items, setItems] = useState<PricingConfiguration[]>([]);
  const [activeItems, setActiveItems] = useState<PricingConfiguration[]>([]);
  const [page, setPage] = useState({ currentPage: 0, pageSize: 20, totalRecords: 0, totalPages: 0 });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [selected, setSelected] = useState<PricingConfiguration | null>(null);
  const [form, setForm] = useState<Record<string, string>>({});
  const [dialogItem, setDialogItem] = useState<PricingConfiguration | null>(null);
  const [activeOnly, setActiveOnly] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetchAdminPricingConfigurations();
      setItems(response);
      setPage({ currentPage: 0, pageSize: 20, totalRecords: response.length, totalPages: Math.ceil(response.length / 20) });
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Could not load pricing configurations.', 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  const loadActive = useCallback(async () => {
    try {
      const response = await fetchAdminActivePricingConfigurations();
      setActiveItems(response);
    } catch (error) {
      console.error('Failed to load active pricing configs:', error);
    }
  }, []);

  useEffect(() => { void load(); void loadActive(); }, [load, loadActive]);

  const openForm = (item?: PricingConfiguration) => {
    setSelected(item ?? null);
    setFormError('');
    const initial: Record<string, string> = {};
    initial.serviceType = item?.serviceType?.toLowerCase() || '';
    initial.taxPercentage = item?.taxPercentage?.toString() || '';
    initial.taxCode = item?.taxCode || 'DEMO_TAX';
    initial.taxLabel = item?.taxLabel || 'DEMO tax';
    initial.fixedCharge = item?.fixedCharge?.toString() || '';
    initial.fixedCode = item?.fixedCode || 'DEMO_FEE';
    initial.fixedLabel = item?.fixedLabel || 'DEMO service charge';
    initial.cancellationPercentage = item?.cancellationPercentage?.toString() || '';
    initial.active = item?.active !== false ? 'true' : 'false';
    setForm(initial);
  };

  const columns: Column<PricingConfiguration>[] = [
    { key: 'serviceType', label: 'Service Type', render: (row) => <strong>{row.serviceType?.toUpperCase() || '—'}</strong> },
    { key: 'taxPercentage', label: 'Tax %', render: (row) => row.taxPercentage ? `${row.taxPercentage}%` : '—' },
    { key: 'fixedCharge', label: 'Fixed Fee', render: (row) => row.fixedCharge ? `₹${row.fixedCharge}` : '—' },
    { key: 'cancellationPercentage', label: 'Cancel %', render: (row) => row.cancellationPercentage ? `${row.cancellationPercentage}%` : '—' },
    { key: 'active', label: 'Status', render: (row) => <span className={`status-badge ${row.active === false ? 'status-badge--cancelled' : 'status-badge--confirmed'}`}>{row.active === false ? 'Inactive' : 'Active'}</span> },
    { key: 'createdAt', label: 'Created', render: (row) => row.createdAt ? new Date(row.createdAt).toLocaleDateString() : '—' },
    { key: 'actions', label: 'Actions', render: (row) => (
      <div style={{ display: 'flex', gap: 6 }}>
        <button type="button" className="button button-quiet" aria-label={`Edit ${row.serviceType}`} onClick={(event) => { event.stopPropagation(); openForm(row); }} style={{ padding: '6px 8px' }}><Edit2 size={15} /></button>
        <button type="button" className="button button-quiet" aria-label="Deactivate" onClick={() => setDialogItem(row)} style={{ padding: '6px 8px', color: row.active === false ? 'var(--success-text)' : 'var(--danger-text)' }}>{row.active === false ? 'Reactivate' : 'Deactivate'}</button>
      </div>
    ) },
  ];

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const errors: string[] = [];
    const values: Partial<PricingConfiguration> = {};

    const serviceType = form.serviceType?.trim();
    if (!serviceType || !SERVICE_TYPES.includes(serviceType.toLowerCase() as ServiceType)) {
      errors.push('Service type must be one of: flight, train, bus, cab, hotel, restaurant.');
    } else {
      values.serviceType = serviceType.toLowerCase();
    }

    const taxPercent = Number(form.taxPercentage);
    if (form.taxPercentage && (isNaN(taxPercent) || taxPercent < 0 || taxPercent > 100)) {
      errors.push('Tax percentage must be between 0 and 100.');
    } else if (form.taxPercentage) {
      values.taxPercentage = taxPercent;
    }

    const fixedCharge = Number(form.fixedCharge);
    if (form.fixedCharge && (isNaN(fixedCharge) || fixedCharge < 0 || fixedCharge > 1000000)) {
      errors.push('Fixed charge must be between 0 and 1,000,000 INR.');
    } else if (form.fixedCharge) {
      values.fixedCharge = fixedCharge;
    }

    const cancelPercent = Number(form.cancellationPercentage);
    if (form.cancellationPercentage && (isNaN(cancelPercent) || cancelPercent < 0 || cancelPercent > 100)) {
      errors.push('Cancellation percentage must be between 0 and 100.');
    } else if (form.cancellationPercentage) {
      values.cancellationPercentage = cancelPercent;
    }

    values.taxCode = form.taxCode?.trim() || 'DEMO_TAX';
    values.taxLabel = form.taxLabel?.trim() || 'DEMO tax';
    values.fixedCode = form.fixedCode?.trim() || 'DEMO_FEE';
    values.fixedLabel = form.fixedLabel?.trim() || 'DEMO service charge';
    values.active = form.active === 'true';

    if (errors.length) { setFormError(errors[0]); return; }

    setSaving(true);
    setFormError('');
    try {
      if (selected) {
        await updateAdminPricingConfiguration(selected.id, values);
        notify('Pricing configuration updated successfully.', 'success');
      } else {
        await createAdminPricingConfiguration(values as PricingConfiguration);
        notify('Pricing configuration created successfully.', 'success');
      }
      setSelected(null);
      setForm({});
      await load();
      await loadActive();
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Could not save pricing configuration.');
    } finally {
      setSaving(false);
    }
  };

  const changeStatus = async () => {
    if (!dialogItem) return;
    try {
      if (dialogItem.active === false) {
        await updateAdminPricingConfiguration(dialogItem.id, { serviceType: dialogItem.serviceType, active: true });
        notify('Pricing configuration reactivated.', 'success');
      } else {
        await deleteAdminPricingConfiguration(dialogItem.id);
        notify('Pricing configuration deactivated.', 'success');
      }
      setDialogItem(null);
      await load();
      await loadActive();
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Could not update configuration status.', 'error');
    }
  };

  const displayedItems = activeOnly ? activeItems : items.slice(page.currentPage * page.pageSize, (page.currentPage + 1) * page.pageSize);

  return (
    <section style={{ display: 'grid', gap: 18 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <h1 className="display" style={{ fontSize: 'clamp(1.5rem, 3vw, 2rem)', margin: 0 }}>Pricing Configuration</h1>
        <div style={{ display: 'flex', gap: 8 }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14 }}>
            <input type="checkbox" checked={activeOnly} onChange={(e) => setActiveOnly(e.target.checked)} />
            Active only
          </label>
          <button type="button" className="button button-coral" onClick={() => openForm()}><Plus size={16} /> Add Configuration</button>
        </div>
      </div>

      <div className="glass-panel" style={{ padding: 14, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Search size={17} aria-hidden="true" />
          <span className="muted" style={{ fontSize: 13 }}>Configurations are applied to the pricing engine. Inactive configurations fall back to file-based defaults.</span>
        </label>
      </div>

      <AdminDataTable data={displayedItems} columns={columns} rowIdKey="id" loading={loading} emptyMessage="No pricing configurations found." />
      {!activeOnly && <AdminPagination currentPage={page.currentPage} pageSize={page.pageSize} totalRecords={page.totalRecords} onPageChange={(currentPage) => setPage((current) => ({ ...current, currentPage }))} onPageSizeChange={(pageSize) => setPage((current) => ({ ...current, currentPage: 0, pageSize }))} />}

      {selected !== null || Object.keys(form).length > 0 ? (
        <div role="dialog" aria-modal="true" aria-label={`${selected ? 'Edit' : 'Add'} pricing configuration`} style={{ position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(0,0,0,.55)', display: 'grid', placeItems: 'center', padding: 16 }} onMouseDown={(event) => { if (event.target === event.currentTarget) { setSelected(null); setForm({}); } }}>
          <form className="glass-panel" onSubmit={submit} style={{ width: 'min(600px, 100%)', maxHeight: '92vh', overflowY: 'auto', padding: 22 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 18 }}>
              <h2 style={{ margin: 0, fontFamily: 'var(--serif)' }}>{selected ? 'Edit' : 'Add'} Pricing Configuration</h2>
              <button type="button" className="button button-quiet" onClick={() => { setSelected(null); setForm({}); }}>Close</button>
            </div>
            {formError && <p role="alert" style={{ color: 'var(--danger-text)' }}>{formError}</p>}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))', gap: 14 }}>
              <AdminFormField label="Service Type" required>
                <select value={form.serviceType || ''} onChange={(event) => setForm((current) => ({ ...current, serviceType: event.target.value }))} disabled={!!selected} style={{ width: '100%', padding: '10px 12px', borderRadius: 8, border: '1px solid var(--field-border)', background: 'var(--field-background)', color: 'var(--cloud)' }}>
                  <option value="">Select service type</option>
                  {SERVICE_TYPES.map((type) => <option key={type} value={type}>{type.toUpperCase()}</option>)}
                </select>
              </AdminFormField>
              <AdminFormField label="Tax Percentage (%)" description="DEMO tax percentage (0-100)">
                <input type="number" value={form.taxPercentage || ''} onChange={(event) => setForm((current) => ({ ...current, taxPercentage: event.target.value }))} min="0" max="100" step="0.01" style={{ width: '100%', padding: '10px 12px', borderRadius: 8, border: '1px solid var(--field-border)', background: 'var(--field-background)', color: 'var(--cloud)' }} />
              </AdminFormField>
              <AdminFormField label="Fixed Charge (INR)" description="DEMO fixed service fee">
                <input type="number" value={form.fixedCharge || ''} onChange={(event) => setForm((current) => ({ ...current, fixedCharge: event.target.value }))} min="0" max="1000000" step="0.01" style={{ width: '100%', padding: '10px 12px', borderRadius: 8, border: '1px solid var(--field-border)', background: 'var(--field-background)', color: 'var(--cloud)' }} />
              </AdminFormField>
              <AdminFormField label="Cancellation Percentage (%)" description="Cancellation fee percentage (0-100)">
                <input type="number" value={form.cancellationPercentage || ''} onChange={(event) => setForm((current) => ({ ...current, cancellationPercentage: event.target.value }))} min="0" max="100" step="0.01" style={{ width: '100%', padding: '10px 12px', borderRadius: 8, border: '1px solid var(--field-border)', background: 'var(--field-background)', color: 'var(--cloud)' }} />
              </AdminFormField>
              <AdminFormField label="Tax Code">
                <input type="text" value={form.taxCode || ''} onChange={(event) => setForm((current) => ({ ...current, taxCode: event.target.value }))} style={{ width: '100%', padding: '10px 12px', borderRadius: 8, border: '1px solid var(--field-border)', background: 'var(--field-background)', color: 'var(--cloud)' }} />
              </AdminFormField>
              <AdminFormField label="Tax Label">
                <input type="text" value={form.taxLabel || ''} onChange={(event) => setForm((current) => ({ ...current, taxLabel: event.target.value }))} style={{ width: '100%', padding: '10px 12px', borderRadius: 8, border: '1px solid var(--field-border)', background: 'var(--field-background)', color: 'var(--cloud)' }} />
              </AdminFormField>
              <AdminFormField label="Fixed Code">
                <input type="text" value={form.fixedCode || ''} onChange={(event) => setForm((current) => ({ ...current, fixedCode: event.target.value }))} style={{ width: '100%', padding: '10px 12px', borderRadius: 8, border: '1px solid var(--field-border)', background: 'var(--field-background)', color: 'var(--cloud)' }} />
              </AdminFormField>
              <AdminFormField label="Fixed Label">
                <input type="text" value={form.fixedLabel || ''} onChange={(event) => setForm((current) => ({ ...current, fixedLabel: event.target.value }))} style={{ width: '100%', padding: '10px 12px', borderRadius: 8, border: '1px solid var(--field-border)', background: 'var(--field-background)', color: 'var(--cloud)' }} />
              </AdminFormField>
              <AdminFormField label="Active">
                <select value={form.active || 'true'} onChange={(event) => setForm((current) => ({ ...current, active: event.target.value }))} style={{ width: '100%', padding: '10px 12px', borderRadius: 8, border: '1px solid var(--field-border)', background: 'var(--field-background)', color: 'var(--cloud)' }}>
                  <option value="true">Yes</option>
                  <option value="false">No</option>
                </select>
              </AdminFormField>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 20 }}>
              <button type="button" className="button button-quiet" disabled={saving} onClick={() => { setSelected(null); setForm({}); }}>Cancel</button>
              <button type="submit" className="button button-coral" disabled={saving}>{saving ? 'Saving…' : 'Save Configuration'}</button>
            </div>
          </form>
        </div>
      ) : null}

      <AdminConfirmDialog isOpen={Boolean(dialogItem)} title={`${dialogItem?.active === false ? 'Reactivate' : 'Deactivate'} configuration?`} message={`This will ${dialogItem?.active === false ? 'activate' : 'deactivate'} the pricing configuration. The pricing engine will ${dialogItem?.active === false ? 'use' : 'fall back from'} this configuration.`} confirmLabel={dialogItem?.active === false ? 'Reactivate' : 'Deactivate'} variant={dialogItem?.active === false ? 'info' : 'warning'} onCancel={() => setDialogItem(null)} onConfirm={() => void changeStatus()} />
    </section>
  );
}

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HelmetProvider } from 'react-helmet-async';
import PatientTreatmentPlans from '../pages/PatientTreatmentPlans';
import { getPatientTreatmentPlans, getPatientTreatmentVersions } from '../services/api';
vi.mock('../services/api', () => ({ getPatientTreatmentPlans: vi.fn(), getPatientTreatmentVersions: vi.fn() }));
const content = { title: 'Signed personal plan', nutrition: 'Current nutrition guidance', items: [{ kind: 'booster', name: 'Recorded booster', dose: '1', unit: 'test unit', route: 'test route', frequency: 'test frequency', duration: 'test duration', instructions: 'Recorded instructions' }, { kind: 'supplement', name: 'Recorded supplement', dose: '2', unit: 'test unit', route: 'test route', frequency: 'test frequency', duration: 'test duration', instructions: '' }], startsOn: '2026-10-01', endsOn: null, status: 'discontinued', stopReason: 'Care-team decision', notes: 'Follow-up recorded', concurrentTreatments: 'Concurrent care', adverseEvents: 'Reported event' };
const current = { _id: 'version-2', version: 2, content, signerName: 'Care Team Member', signedAt: '2026-10-23T12:00:00Z', amendmentReason: 'Follow-up amendment' };
const earlier = { ...current, _id: 'version-1', version: 1, content: { ...content, status: 'active', nutrition: 'Earlier nutrition guidance' }, amendmentReason: 'Initial plan' };
const plan = { _id: 'plan-a', signedVersion: 2, current };
const page = data => ({ data, pagination: { page: 1, pages: 1, total: data.length } });
function mount() { return render(<HelmetProvider><PatientTreatmentPlans /></HelmetProvider>); }
beforeEach(() => {
  getPatientTreatmentPlans.mockResolvedValue(page([plan]));
  getPatientTreatmentVersions.mockResolvedValue({ ...page([current, earlier]), currentVersion: 2 });
});

describe('patient signed treatment plans', () => {
  it('shows clinician-entered nutrition, item instructions, signature and discontinuation without editing controls', async () => {
    mount();
    expect(await screen.findByText('Current nutrition guidance')).toBeVisible();
    expect(screen.getByText('Recorded booster (booster)')).toBeVisible();
    expect(screen.getByText('Recorded supplement (supplement)')).toBeVisible();
    expect(screen.getByText('Recorded instructions')).toBeVisible();
    expect(screen.getByText(/Signed by Care Team Member/)).toBeVisible();
    expect(screen.getByText('This plan has been discontinued. Reason: Care-team decision')).toBeVisible();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Save|Sign saved|Create amendment/ })).not.toBeInTheDocument();
  });

  it('loads signed version history and labels earlier instructions as historical', async () => {
    const user = userEvent.setup(); mount();
    await user.click(await screen.findByRole('button', { name: 'View version history for Signed personal plan' }));
    const summary = await screen.findByText('Version 1 — historical · Care Team Member');
    await user.click(summary);
    expect(screen.getByText('Earlier nutrition guidance')).toBeVisible();
    expect(screen.getByText(/This is an earlier signed record/)).toBeVisible();
    expect(getPatientTreatmentVersions).toHaveBeenCalledWith('plan-a', 1, expect.any(AbortSignal));
  });

  it('shows an empty state before any plan is signed', async () => {
    getPatientTreatmentPlans.mockResolvedValue(page([])); mount();
    expect(await screen.findByText('No signed treatment plans yet.')).toBeVisible();
    expect(screen.queryByText('Current nutrition guidance')).not.toBeInTheDocument();
  });

  it('offers retry on network errors instead of presenting a false empty record', async () => {
    getPatientTreatmentPlans.mockRejectedValueOnce(new Error('offline'));
    const user = userEvent.setup(); mount();
    expect(await screen.findByRole('alert')).toHaveTextContent('Unable to load');
    expect(screen.queryByText('No signed treatment plans yet.')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Refresh plans' }));
    expect(await screen.findByText('Current nutrition guidance')).toBeVisible();
  });
});

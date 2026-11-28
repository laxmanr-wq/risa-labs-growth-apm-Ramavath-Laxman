import React, { useEffect, useState, useCallback } from 'react';
import {
  Activity,
  BarChart3,
  Bot,
  Calendar,
  CheckSquare,
  Handshake,
  Plus,
  RefreshCw,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Target,
  Trash2,
  TrendingUp,
  Users,
} from 'lucide-react';
import { CampaignMetric, DashboardData, SponsorData, TaskItem } from './types';
import { ChannelEfficiencyChart, DailyTrendChart, GrowthFunnel } from './components/FunnelAndCharts';
import { CopilotDrawer } from './components/CopilotDrawer';
import { SponsorView } from './components/SponsorView';

const fmt = (n: number) => Math.round(n).toLocaleString('en-IN');
const fmtInr = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`;
const fmtPct = (n: number) => `${(n * 100).toFixed(1)}%`;

type TabKey = 'overview' | 'campaigns' | 'execution' | 'sponsors';

export default function App() {
  const [tab, setTab] = useState<TabKey>('overview');
  const [asOfDate, setAsOfDate] = useState('2025-04-20');
  const [attribution, setAttribution] = useState<'first_touch' | 'checkin_touch'>('first_touch');
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [sponsors, setSponsors] = useState<SponsorData | null>(null);
  const [storageMode, setStorageMode] = useState<string>('local-file');
  const [copilotOpen, setCopilotOpen] = useState(true);
  const [loading, setLoading] = useState(true);

  // Simulator state
  const [simFrom, setSimFrom] = useState('C02');
  const [simTo, setSimTo] = useState('C04');
  const [simAmt, setSimAmt] = useState(45000);
  const [simResult, setSimResult] = useState<Record<string, unknown> | null>(null);

  // Edit campaign modal
  const [editingCamp, setEditingCamp] = useState<CampaignMetric | null>(null);
  const [showNewCamp, setShowNewCamp] = useState(false);
  const [newCampForm, setNewCampForm] = useState({
    campaign_name: '',
    channel: 'campus_clubs',
    owner_name: 'Meera Iyer',
    budget_cap_inr: 20000,
    added_spend_inr: 0,
    added_leads: 0,
    added_registrations: 0,
    added_visitors: 0,
  });

  // New task form
  const [newTask, setNewTask] = useState({
    title: '',
    campaign_id: 'C04',
    owner_name: 'Meera Iyer',
    deadline: '2025-04-10',
    priority: 'P0' as 'P0' | 'P1' | 'P2',
    expected_impact: '',
  });
  const [taskFilter, setTaskFilter] = useState<string>('ALL');

  // Target edit form
  const [targetForm, setTargetForm] = useState({
    identified_external_people_goal: 3600,
    registration_goal: 3200,
    unique_external_visitors_goal: 2200,
    marketing_budget_inr: 300000,
  });

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const [dRes, sRes, hRes] = await Promise.all([
        fetch(`/api/dashboard?asOfDate=${asOfDate}&attribution=${attribution}`),
        fetch(`/api/sponsors?asOfDate=${asOfDate}`),
        fetch('/api/health'),
      ]);
      const dData: DashboardData = await dRes.json();
      const sData: SponsorData = await sRes.json();
      const hData = await hRes.json();
      setDashboard(dData);
      setSponsors(sData);
      if (hData?.storage) setStorageMode(hData.storage);
      setTargetForm({
        identified_external_people_goal: dData.target.identified_external_people_goal,
        registration_goal: dData.target.registration_goal,
        unique_external_visitors_goal: dData.target.unique_external_visitors_goal,
        marketing_budget_inr: dData.target.marketing_budget_inr,
      });
    } finally {
      setLoading(false);
    }
  }, [asOfDate, attribution]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const runSimulation = async () => {
    const res = await fetch('/api/simulate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fromId: simFrom, toId: simTo, amountInr: simAmt }),
    });
    setSimResult(await res.json());
  };

  const applySimulation = async () => {
    if (!simResult || (simResult as { error?: string }).error) return;
    await fetch('/api/copilot/execute', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: {
          type: 'REALLOCATE_BUDGET',
          payload: {
            fromId: simFrom,
            toId: simTo,
            amountInr: simAmt,
            taskTitle: `Execute simulated ${fmtInr(simAmt)} shift (${simFrom} → ${simTo})`,
          },
        },
      }),
    });
    setSimResult(null);
    fetchAll();
  };

  const saveCampaignEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCamp) return;
    await fetch(`/api/campaigns/${editingCamp.campaign_id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        status: editingCamp.status,
        budget_cap_inr: editingCamp.budget_cap_inr,
        owner_name: editingCamp.owner_name,
        notes: editingCamp.notes,
        added_spend_inr: editingCamp.added_spend_inr ?? 0,
        added_leads: editingCamp.added_leads ?? 0,
        added_registrations: editingCamp.added_registrations ?? 0,
        added_visitors: editingCamp.added_visitors ?? 0,
      }),
    });
    setEditingCamp(null);
    fetchAll();
  };

  const createCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCampForm.campaign_name.trim()) return;
    await fetch('/api/campaigns', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newCampForm),
    });
    setShowNewCamp(false);
    setNewCampForm({
      campaign_name: '',
      channel: 'campus_clubs',
      owner_name: 'Meera Iyer',
      budget_cap_inr: 20000,
      added_spend_inr: 0,
      added_leads: 0,
      added_registrations: 0,
      added_visitors: 0,
    });
    fetchAll();
  };

  const addTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTask.title.trim()) return;
    const campName = dashboard?.campaigns.find((c) => c.campaign_id === newTask.campaign_id)?.campaign_name || newTask.campaign_id;
    await fetch('/api/tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...newTask, campaign_name: campName }),
    });
    setNewTask({ ...newTask, title: '', expected_impact: '' });
    fetchAll();
  };

  const updateTaskStatus = async (id: string, status: TaskItem['status']) => {
    await fetch(`/api/tasks/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    fetchAll();
  };

  const deleteTask = async (id: string) => {
    await fetch(`/api/tasks/${id}`, { method: 'DELETE' });
    fetchAll();
  };

  const saveTargets = async (e: React.FormEvent) => {
    e.preventDefault();
    await fetch('/api/targets', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...targetForm, target_version: 'Live Custom Plan' }),
    });
    fetchAll();
  };

  const handleReset = async () => {
    await fetch('/api/reset', { method: 'POST' });
    setSimResult(null);
    fetchAll();
  };

  if (!dashboard || !sponsors) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-950 text-slate-300 text-sm">
        <RefreshCw className="mr-2 h-4 w-4 animate-spin text-indigo-400" /> Loading CampusFest 2025 datasets...
      </div>
    );
  }

  const s = dashboard.summary;

  return (
    <div className="flex h-screen overflow-hidden bg-slate-950 text-slate-100">
      {/* Main Content Area */}
      <div className="flex flex-1 flex-col overflow-hidden">
        {/* Top Navigation Bar */}
        <header className="border-b border-slate-800 bg-slate-950/90 px-5 py-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-emerald-500 text-white font-bold text-sm shadow">
                CF
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-base font-bold text-white">CampusFest 2025 · Growth Command Center</h1>
                  <span className="rounded-full bg-indigo-500/15 border border-indigo-500/30 px-2 py-0.5 text-[10px] font-semibold text-indigo-300">
                    Bengaluru · Challenge A
                  </span>
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold border ${
                    storageMode === 'supabase'
                      ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                      : 'bg-slate-800 border-slate-700 text-slate-300'
                  }`}>
                    {storageMode === 'supabase' ? 'DB: Supabase Postgres' : storageMode === 'tmp-ephemeral' ? 'DB: Serverless Tmp' : 'DB: Local JSON'}
                  </span>
                </div>
                <p className="text-[11px] text-slate-400">
                  Target Plan: <span className="text-slate-200">{dashboard.target.target_version}</span> · Deduped & External-Filtered
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-xs">
                <Calendar className="h-3.5 w-3.5 text-indigo-400" />
                <span className="text-slate-400">As of:</span>
                <input
                  type="date"
                  min="2025-01-15"
                  max="2025-04-20"
                  value={asOfDate}
                  onChange={(e) => setAsOfDate(e.target.value)}
                  className="bg-transparent text-white focus:outline-none text-xs"
                />
              </div>

              <select
                value={attribution}
                onChange={(e) => setAttribution(e.target.value as 'first_touch' | 'checkin_touch')}
                className="rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none"
                title="Attribution definition"
              >
                <option value="first_touch">Attribution: First-Touch Campaign</option>
                <option value="checkin_touch">Attribution: Check-in Campaign</option>
              </select>

              <button
                onClick={handleReset}
                title="Reset edits back to original CampusFest 2025 datasets"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-300 hover:border-slate-700 hover:text-white transition cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Reset Data
              </button>

              <button
                onClick={() => setCopilotOpen((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                  copilotOpen ? 'bg-indigo-600 text-white' : 'border border-slate-700 bg-slate-900 text-slate-200'
                }`}
              >
                <Bot className="h-3.5 w-3.5" /> AI Analyst
              </button>
            </div>
          </div>

          {/* Sub-navigation Tabs */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <nav className="flex gap-1">
              {[
                { id: 'overview', label: 'Overview & Funnel', icon: BarChart3 },
                { id: 'campaigns', label: 'Campaigns & Simulator', icon: SlidersHorizontal },
                { id: 'execution', label: `Execution & Targets (${dashboard.tasks.filter((t) => t.status !== 'done').length})`, icon: CheckSquare },
                { id: 'sponsors', label: `Sponsors & Activations (${sponsors.summary.confirmed_partnerships}/${sponsors.target.confirmed_partnerships_goal})`, icon: Handshake },
              ].map((item) => {
                const Icon = item.icon;
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => setTab(item.id as TabKey)}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                      active
                        ? 'bg-slate-800 text-white border border-slate-700'
                        : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" /> {item.label}
                  </button>
                );
              })}
            </nav>

            <div className="flex items-center gap-1 text-[11px] text-slate-400">
              <span>Snapshots:</span>
              {['2025-02-28', '2025-03-15', '2025-04-11', '2025-04-20'].map((d) => (
                <button
                  key={d}
                  onClick={() => setAsOfDate(d)}
                  className={`rounded px-1.5 py-0.5 cursor-pointer ${
                    asOfDate === d ? 'bg-indigo-600 text-white' : 'bg-slate-900 text-slate-400 hover:text-white'
                  }`}
                >
                  {d.slice(5)}
                </button>
              ))}
              {loading && <RefreshCw className="ml-1 h-3 w-3 animate-spin text-indigo-400" />}
            </div>
          </div>
        </header>

        {/* Scrollable Workspace Body */}
        <main className="flex-1 overflow-y-auto p-5 space-y-6">
          {tab === 'overview' && (
            <>
              {/* KPI Grid */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-4">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>Verified External Visitors</span>
                    <Users className="h-4 w-4 text-emerald-400" />
                  </div>
                  <div className="mt-1.5 flex items-baseline justify-between">
                    <span className="text-2xl font-bold text-white">{fmt(s.verified_external_visitors)}</span>
                    <span className={`text-xs font-medium ${s.visitor_gap <= 0 ? 'text-emerald-400' : 'text-amber-400'}`}>
                      Goal {fmt(dashboard.target.unique_external_visitors_goal)} ({s.visitor_gap > 0 ? `-${fmt(s.visitor_gap)}` : `+${fmt(Math.abs(s.visitor_gap))}`})
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 w-full rounded-full bg-slate-800">
                    <div
                      className="h-full rounded-full bg-emerald-500"
                      style={{ width: `${Math.min(100, (s.verified_external_visitors / Math.max(1, dashboard.target.unique_external_visitors_goal)) * 100)}%` }}
                    />
                  </div>
                </div>

                <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-4">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>External Registrations</span>
                    <Target className="h-4 w-4 text-violet-400" />
                  </div>
                  <div className="mt-1.5 flex items-baseline justify-between">
                    <span className="text-2xl font-bold text-white">{fmt(s.registrations)}</span>
                    <span className={`text-xs font-medium ${s.registration_gap <= 0 ? 'text-emerald-400' : 'text-amber-400'}`}>
                      Goal {fmt(dashboard.target.registration_goal)} ({s.registration_gap > 0 ? `-${fmt(s.registration_gap)}` : 'Met'})
                    </span>
                  </div>
                  <div className="mt-1.5 text-[11px] text-slate-400">
                    {fmt(s.confirmed)} confirmed · {fmt(s.waitlisted)} waitlisted · {fmt(s.cancelled)} cancelled
                  </div>
                </div>

                <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-4">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>Net Marketing Spend & CPA</span>
                    <TrendingUp className="h-4 w-4 text-amber-400" />
                  </div>
                  <div className="mt-1.5 flex items-baseline justify-between">
                    <span className="text-2xl font-bold text-white">{fmtInr(s.total_spend_inr)}</span>
                    <span className="text-xs font-mono text-indigo-300">CPA {fmtInr(s.blended_cpa_inr)}</span>
                  </div>
                  <div className="mt-1.5 text-[11px] text-slate-400">
                    Budget {fmtInr(dashboard.target.marketing_budget_inr)} · {fmtInr(s.budget_remaining_inr)} remaining
                  </div>
                </div>

                <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-4">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>Show-Up & Opt-Out Health</span>
                    <Activity className="h-4 w-4 text-rose-400" />
                  </div>
                  <div className="mt-1.5 flex items-baseline justify-between">
                    <span className="text-2xl font-bold text-white">{fmtPct(s.confirmed_show_rate)}</span>
                    <span className="text-xs text-rose-400">{fmt(s.opt_outs)} opt-outs</span>
                  </div>
                  <div className="mt-1.5 text-[11px] text-slate-400">
                    {fmt(s.confirmed - s.registered_visitors)} confirmed no-shows · {fmt(s.denied_external_checkins + s.pending_unverified_checkins)} gate friction
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
                <GrowthFunnel data={dashboard} />
                <ChannelEfficiencyChart campaigns={dashboard.campaigns} />
              </div>

              <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
                <div className="xl:col-span-2">
                  <DailyTrendChart series={dashboard.daily_series} />
                </div>
                <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-5 space-y-3">
                  <h3 className="text-sm font-semibold text-white">Event Gate & Check-In Diagnostics</h3>
                  <div className="grid grid-cols-2 gap-2.5 text-xs">
                    <div className="rounded-lg bg-slate-950/90 border border-slate-800 p-3">
                      <div className="text-slate-400">Day 1 (Apr 12)</div>
                      <div className="mt-0.5 text-lg font-bold text-white">{fmt(s.day1_visitors)}</div>
                    </div>
                    <div className="rounded-lg bg-slate-950/90 border border-slate-800 p-3">
                      <div className="text-slate-400">Day 2 (Apr 13)</div>
                      <div className="mt-0.5 text-lg font-bold text-white">{fmt(s.day2_visitors)}</div>
                    </div>
                    <div className="rounded-lg bg-slate-950/90 border border-slate-800 p-3">
                      <div className="text-slate-400">Both Days Repeat</div>
                      <div className="mt-0.5 text-lg font-bold text-indigo-300">{fmt(s.repeat_both_days)}</div>
                    </div>
                    <div className="rounded-lg bg-slate-950/90 border border-slate-800 p-3">
                      <div className="text-slate-400">Walk-ins (₹0 spend)</div>
                      <div className="mt-0.5 text-lg font-bold text-emerald-300">{fmt(s.walk_in_visitors)}</div>
                    </div>
                  </div>
                  <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-3 text-[11px] text-slate-300 space-y-1">
                    <div>Scanner verified: <strong>{fmt(s.scanner_visitors)}</strong> · Manual verified: <strong>{fmt(s.manual_visitors)}</strong></div>
                    <div>Denied external check-ins: <strong className="text-rose-300">{fmt(s.denied_external_checkins)}</strong> · Pending/Unverified: <strong className="text-amber-300">{fmt(s.pending_unverified_checkins)}</strong></div>
                    <div className="text-slate-500">Deduped {dashboard.dedup_stats.checkins_removed} check-in retries & {dashboard.dedup_stats.daily_marketing_removed} marketing retries</div>
                  </div>
                </div>
              </div>
            </>
          )}

          {tab === 'campaigns' && (
            <>
              {/* Budget Reallocation Simulator */}
              <div className="rounded-xl border border-indigo-500/30 bg-indigo-950/15 p-5">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-white flex items-center gap-1.5">
                      <Sparkles className="h-4 w-4 text-indigo-400" /> What-If Budget Reallocation Simulator
                    </h3>
                    <p className="text-xs text-slate-400">Model shifting budget from high-CPA channels (Paid Social/Creators) to high-efficiency channels (with 15% diminishing-returns buffer)</p>
                  </div>
                </div>
                <div className="flex flex-wrap items-end gap-3">
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">Cut From</label>
                    <select value={simFrom} onChange={(e) => setSimFrom(e.target.value)} className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-white">
                      {dashboard.campaigns.filter((c) => !c.isVirtual && c.spend_inr > 0).map((c) => (
                        <option key={c.campaign_id} value={c.campaign_id}>{c.campaign_name} (CPA ₹{Math.round(c.cpa)})</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">Scale Into</label>
                    <select value={simTo} onChange={(e) => setSimTo(e.target.value)} className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-white">
                      {dashboard.campaigns.filter((c) => !c.isVirtual && c.spend_inr > 0).map((c) => (
                        <option key={c.campaign_id} value={c.campaign_id}>{c.campaign_name} (CPA ₹{Math.round(c.cpa)})</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">Shift Amount (INR)</label>
                    <input
                      type="number"
                      step={5000}
                      min={5000}
                      value={simAmt}
                      onChange={(e) => setSimAmt(Number(e.target.value))}
                      className="w-32 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-white"
                    />
                  </div>
                  <button
                    onClick={runSimulation}
                    className="rounded-lg bg-indigo-600 px-4 py-1.5 text-xs font-medium text-white hover:bg-indigo-500 cursor-pointer"
                  >
                    Run Simulation
                  </button>
                  {simResult && !(simResult as { error?: string }).error && (
                    <button
                      onClick={applySimulation}
                      className="rounded-lg bg-emerald-600 px-4 py-1.5 text-xs font-medium text-white hover:bg-emerald-500 cursor-pointer"
                    >
                      Apply & Persist Reallocation
                    </button>
                  )}
                </div>
                {simResult && (
                  <div className="mt-3 rounded-lg border border-slate-800 bg-slate-900/90 p-3 text-xs text-slate-200">
                    {(simResult as { error?: string }).error ? (
                      <span className="text-rose-300">{String((simResult as { error?: string }).error)}</span>
                    ) : (
                      <div className="flex flex-wrap gap-5">
                        <span>Shifted: <strong>{fmtInr(Number(simResult.shifted_inr))}</strong></span>
                        <span>Forgone: <strong className="text-rose-300">-{String(simResult.visitors_lost_estimate)}</strong></span>
                        <span>Gained: <strong className="text-emerald-300">+{String(simResult.visitors_gained_estimate)}</strong></span>
                        <span>Net Lift: <strong className="text-indigo-300">{Number(simResult.net_visitor_delta) >= 0 ? '+' : ''}{String(simResult.net_visitor_delta)} visitors</strong></span>
                        <span>Projected Total: <strong>{fmt(Number(simResult.projected_total_visitors))}</strong> (Goal {fmt(Number(simResult.goal))})</span>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Campaign Table */}
              <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-5">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-white">Campaign Performance & Threshold Decisions</h3>
                    <p className="text-xs text-slate-400">Click Edit on any campaign to update status, budget cap, or log live spend/visitors</p>
                  </div>
                  <button
                    onClick={() => setShowNewCamp(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-500 cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Campaign Experiment
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-800 text-slate-400">
                      <tr>
                        <th className="py-2 pr-3">Campaign</th>
                        <th className="py-2 px-2">Status</th>
                        <th className="py-2 px-2">Owner</th>
                        <th className="py-2 px-2 text-right">Spend</th>
                        <th className="py-2 px-2 text-right">Leads</th>
                        <th className="py-2 px-2 text-right">Regs</th>
                        <th className="py-2 px-2 text-right">Visitors</th>
                        <th className="py-2 px-2 text-right">CPA</th>
                        <th className="py-2 px-2 text-right">Show %</th>
                        <th className="py-2 px-2 text-right">Opt-Out</th>
                        <th className="py-2 px-2">Signal</th>
                        <th className="py-2 pl-2 text-right">Edit</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/70">
                      {dashboard.campaigns.map((c) => (
                        <tr key={c.campaign_id} className="hover:bg-slate-800/40">
                          <td className="py-2.5 pr-3">
                            <div className="font-medium text-white">{c.campaign_id} · {c.campaign_name}</div>
                            {c.sponsor_activations.length > 0 && (
                              <div className="text-[10px] text-amber-300">Sponsor link: {c.sponsor_activations.join(', ')}</div>
                            )}
                          </td>
                          <td className="py-2.5 px-2">
                            <span className={`rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase ${
                              c.status === 'scaling' ? 'bg-emerald-500/20 text-emerald-300' :
                              c.status === 'paused' || c.status === 'stopped' ? 'bg-rose-500/20 text-rose-300' :
                              'bg-slate-800 text-slate-300'
                            }`}>
                              {c.status}
                            </span>
                          </td>
                          <td className="py-2.5 px-2 text-slate-300">{c.owner_name}</td>
                          <td className="py-2.5 px-2 text-right font-mono">{fmtInr(c.spend_inr)}</td>
                          <td className="py-2.5 px-2 text-right font-mono">{fmt(c.leads)}</td>
                          <td className="py-2.5 px-2 text-right font-mono">{fmt(c.registrations)}</td>
                          <td className="py-2.5 px-2 text-right font-mono font-semibold text-white">{fmt(c.visitors)}</td>
                          <td className="py-2.5 px-2 text-right font-mono">{c.visitors > 0 ? fmtInr(c.cpa) : '—'}</td>
                          <td className="py-2.5 px-2 text-right font-mono">{c.confirmed > 0 ? fmtPct(c.confirmedToVisitorRate) : '—'}</td>
                          <td className="py-2.5 px-2 text-right font-mono">{c.leads > 0 ? fmtPct(c.optOutRate) : '—'}</td>
                          <td className="py-2.5 px-2" title={c.recommendation_reason}>
                            <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                              c.recommendation === 'SCALE' ? 'bg-emerald-500/20 text-emerald-300' :
                              c.recommendation === 'STOP' ? 'bg-rose-500/20 text-rose-300' :
                              c.recommendation === 'CHANGE' ? 'bg-amber-500/20 text-amber-300' :
                              'bg-sky-500/20 text-sky-300'
                            }`}>
                              {c.recommendation}
                            </span>
                          </td>
                          <td className="py-2.5 pl-2 text-right">
                            {!c.isVirtual && (
                              <button
                                onClick={() => setEditingCamp({ ...c })}
                                className="rounded border border-slate-700 px-2 py-0.5 text-[11px] text-slate-300 hover:bg-slate-800 hover:text-white cursor-pointer"
                              >
                                Edit
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}

          {tab === 'execution' && (
            <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
              {/* Task Manager */}
              <div className="xl:col-span-2 space-y-4">
                <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-5">
                  <h3 className="text-sm font-semibold text-white mb-3">Create Execution Action Item</h3>
                  <form onSubmit={addTask} className="grid grid-cols-1 gap-3 sm:grid-cols-6">
                    <input
                      value={newTask.title}
                      onChange={(e) => setNewTask({ ...newTask, title: e.target.value })}
                      placeholder="Task title (e.g., Launch WhatsApp reminder for 575 no-show risk)"
                      className="sm:col-span-4 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                    />
                    <select
                      value={newTask.campaign_id}
                      onChange={(e) => setNewTask({ ...newTask, campaign_id: e.target.value })}
                      className="sm:col-span-2 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2 text-xs text-white"
                    >
                      {dashboard.campaigns.filter((c) => !c.isVirtual).map((c) => (
                        <option key={c.campaign_id} value={c.campaign_id}>{c.campaign_id} · {c.campaign_name}</option>
                      ))}
                    </select>
                    <input
                      value={newTask.owner_name}
                      onChange={(e) => setNewTask({ ...newTask, owner_name: e.target.value })}
                      placeholder="Owner"
                      className="sm:col-span-2 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                    />
                    <input
                      type="date"
                      value={newTask.deadline}
                      onChange={(e) => setNewTask({ ...newTask, deadline: e.target.value })}
                      className="sm:col-span-2 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                    />
                    <select
                      value={newTask.priority}
                      onChange={(e) => setNewTask({ ...newTask, priority: e.target.value as 'P0' | 'P1' | 'P2' })}
                      className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2 text-xs text-white"
                    >
                      <option value="P0">P0</option>
                      <option value="P1">P1</option>
                      <option value="P2">P2</option>
                    </select>
                    <button type="submit" className="rounded-lg bg-indigo-600 px-3 py-2 text-xs font-medium text-white hover:bg-indigo-500 cursor-pointer">
                      Add Task
                    </button>
                  </form>
                </div>

                <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-5">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-white">Campaign Action Tracker</h3>
                    <div className="flex gap-1 text-xs">
                      {['ALL', 'todo', 'in_progress', 'done'].map((st) => (
                        <button
                          key={st}
                          onClick={() => setTaskFilter(st)}
                          className={`rounded-md px-2.5 py-1 cursor-pointer ${
                            taskFilter === st ? 'bg-indigo-600 text-white' : 'bg-slate-800 text-slate-400 hover:text-white'
                          }`}
                        >
                          {st}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-2.5">
                    {dashboard.tasks
                      .filter((t) => taskFilter === 'ALL' || t.status === taskFilter)
                      .map((t) => (
                        <div key={t.id} className="rounded-lg border border-slate-800 bg-slate-950/80 p-3.5 flex flex-wrap items-start justify-between gap-3">
                          <div className="space-y-1 flex-1 min-w-[220px]">
                            <div className="flex items-center gap-2">
                              <span className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                                t.priority === 'P0' ? 'bg-rose-500/20 text-rose-300' : 'bg-amber-500/20 text-amber-300'
                              }`}>{t.priority}</span>
                              <span className="text-xs font-semibold text-white">{t.title}</span>
                              {t.source === 'copilot' && (
                                <span className="rounded bg-indigo-500/20 px-1.5 py-0.5 text-[10px] text-indigo-300">AI Copilot</span>
                              )}
                            </div>
                            {t.description && <p className="text-[11px] text-slate-400">{t.description}</p>}
                            <div className="flex flex-wrap gap-3 text-[11px] text-slate-500">
                              <span>Campaign: <strong className="text-slate-300">{t.campaign_name}</strong></span>
                              <span>Owner: <strong className="text-slate-300">{t.owner_name}</strong></span>
                              <span>Due: <strong className="text-slate-300">{t.deadline}</strong></span>
                              {t.expected_impact && <span className="text-emerald-400">Impact: {t.expected_impact}</span>}
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <select
                              value={t.status}
                              onChange={(e) => updateTaskStatus(t.id, e.target.value as TaskItem['status'])}
                              className="rounded border border-slate-700 bg-slate-900 px-2 py-1 text-xs text-white"
                            >
                              <option value="todo">To Do</option>
                              <option value="in_progress">In Progress</option>
                              <option value="done">Done</option>
                              <option value="blocked">Blocked</option>
                            </select>
                            <button onClick={() => deleteTask(t.id)} className="p-1 text-slate-500 hover:text-rose-400 cursor-pointer">
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                  </div>
                </div>
              </div>

              {/* Targets Editor & Audit Log */}
              <div className="space-y-4">
                <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-5">
                  <h3 className="text-sm font-semibold text-white mb-3">Live Target & Budget Plan</h3>
                  <form onSubmit={saveTargets} className="space-y-3 text-xs">
                    <div>
                      <label className="block text-slate-400 mb-1">Unique External Visitors Goal</label>
                      <input
                        type="number"
                        value={targetForm.unique_external_visitors_goal}
                        onChange={(e) => setTargetForm({ ...targetForm, unique_external_visitors_goal: Number(e.target.value) })}
                        className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-400 mb-1">Registration Goal</label>
                      <input
                        type="number"
                        value={targetForm.registration_goal}
                        onChange={(e) => setTargetForm({ ...targetForm, registration_goal: Number(e.target.value) })}
                        className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-400 mb-1">Identified External People Goal</label>
                      <input
                        type="number"
                        value={targetForm.identified_external_people_goal}
                        onChange={(e) => setTargetForm({ ...targetForm, identified_external_people_goal: Number(e.target.value) })}
                        className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-400 mb-1">Marketing Budget Cap (INR)</label>
                      <input
                        type="number"
                        value={targetForm.marketing_budget_inr}
                        onChange={(e) => setTargetForm({ ...targetForm, marketing_budget_inr: Number(e.target.value) })}
                        className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-white"
                      />
                    </div>
                    <button type="submit" className="w-full rounded-lg bg-indigo-600 py-2 font-medium text-white hover:bg-indigo-500 cursor-pointer">
                      Save Live Targets
                    </button>
                  </form>
                </div>

                <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-5">
                  <h3 className="text-sm font-semibold text-white mb-3">Persistent Audit Log</h3>
                  <div className="space-y-2 max-h-64 overflow-y-auto">
                    {dashboard.audit_log.map((log, i) => (
                      <div key={i} className="rounded-lg border border-slate-800/80 bg-slate-950/70 p-2.5 text-[11px]">
                        <div className="flex justify-between text-slate-400">
                          <span className="font-semibold text-indigo-300">{log.action}</span>
                          <span>{log.actor}</span>
                        </div>
                        <div className="mt-0.5 text-slate-200">{log.detail}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === 'sponsors' && <SponsorView data={sponsors} onRefresh={fetchAll} />}
        </main>
      </div>

      {/* Persistent Embedded AI Copilot Drawer */}
      {copilotOpen && (
        <div className="fixed inset-0 z-40 lg:static lg:w-[410px] xl:w-[440px] shrink-0">
          <CopilotDrawer
            asOfDate={asOfDate}
            attribution={attribution}
            onDataMutated={fetchAll}
            isOpen={copilotOpen}
            onClose={() => setCopilotOpen(false)}
          />
        </div>
      )}

      {/* Edit Campaign Modal */}
      {editingCamp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <form onSubmit={saveCampaignEdit} className="w-full max-w-md rounded-xl border border-slate-700 bg-slate-900 p-5 space-y-3 text-xs">
            <h3 className="text-sm font-bold text-white">Edit {editingCamp.campaign_id} · {editingCamp.campaign_name}</h3>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-400 mb-1">Status</label>
                <select
                  value={editingCamp.status}
                  onChange={(e) => setEditingCamp({ ...editingCamp, status: e.target.value })}
                  className="w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-white"
                >
                  <option value="scaling">scaling</option>
                  <option value="active">active</option>
                  <option value="paused">paused</option>
                  <option value="stopped">stopped</option>
                </select>
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Owner</label>
                <input
                  value={editingCamp.owner_name}
                  onChange={(e) => setEditingCamp({ ...editingCamp, owner_name: e.target.value })}
                  className="w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Budget Cap (INR)</label>
                <input
                  type="number"
                  value={editingCamp.budget_cap_inr}
                  onChange={(e) => setEditingCamp({ ...editingCamp, budget_cap_inr: Number(e.target.value) })}
                  className="w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Incremental Spend Adjustment (INR)</label>
                <input
                  type="number"
                  value={editingCamp.added_spend_inr ?? 0}
                  onChange={(e) => setEditingCamp({ ...editingCamp, added_spend_inr: Number(e.target.value) })}
                  className="w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Incremental Leads Adjustment</label>
                <input
                  type="number"
                  value={editingCamp.added_leads ?? 0}
                  onChange={(e) => setEditingCamp({ ...editingCamp, added_leads: Number(e.target.value) })}
                  className="w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Incremental Registrations Adjustment</label>
                <input
                  type="number"
                  value={editingCamp.added_registrations ?? 0}
                  onChange={(e) => setEditingCamp({ ...editingCamp, added_registrations: Number(e.target.value) })}
                  className="w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Incremental Verified Visitors</label>
                <input
                  type="number"
                  value={editingCamp.added_visitors ?? 0}
                  onChange={(e) => setEditingCamp({ ...editingCamp, added_visitors: Number(e.target.value) })}
                  className="w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-white"
                />
              </div>
            </div>
            <div>
              <label className="block text-slate-400 mb-1">Notes</label>
              <textarea
                rows={2}
                value={editingCamp.notes}
                onChange={(e) => setEditingCamp({ ...editingCamp, notes: e.target.value })}
                className="w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-white"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditingCamp(null)} className="rounded bg-slate-800 px-3 py-1.5 text-slate-300 cursor-pointer">Cancel</button>
              <button type="submit" className="rounded bg-indigo-600 px-3 py-1.5 font-medium text-white cursor-pointer">Save & Recalculate</button>
            </div>
          </form>
        </div>
      )}

      {/* New Campaign Modal */}
      {showNewCamp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <form onSubmit={createCampaign} className="w-full max-w-md rounded-xl border border-slate-700 bg-slate-900 p-5 space-y-3 text-xs">
            <h3 className="text-sm font-bold text-white">Launch New Campaign Experiment</h3>
            <input
              required
              placeholder="Campaign Name (e.g., Bengaluru Hack-Club Bundle)"
              value={newCampForm.campaign_name}
              onChange={(e) => setNewCampForm({ ...newCampForm, campaign_name: e.target.value })}
              className="w-full rounded border border-slate-700 bg-slate-950 px-3 py-2 text-white"
            />
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-400 mb-1">Channel</label>
                <input value={newCampForm.channel} onChange={(e) => setNewCampForm({ ...newCampForm, channel: e.target.value })} className="w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-white" />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Owner</label>
                <input value={newCampForm.owner_name} onChange={(e) => setNewCampForm({ ...newCampForm, owner_name: e.target.value })} className="w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-white" />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Initial Spend (INR)</label>
                <input type="number" value={newCampForm.added_spend_inr} onChange={(e) => setNewCampForm({ ...newCampForm, added_spend_inr: Number(e.target.value) })} className="w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-white" />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Initial Visitors</label>
                <input type="number" value={newCampForm.added_visitors} onChange={(e) => setNewCampForm({ ...newCampForm, added_visitors: Number(e.target.value) })} className="w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-white" />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowNewCamp(false)} className="rounded bg-slate-800 px-3 py-1.5 text-slate-300 cursor-pointer">Cancel</button>
              <button type="submit" className="rounded bg-indigo-600 px-3 py-1.5 font-medium text-white cursor-pointer">Create Campaign</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

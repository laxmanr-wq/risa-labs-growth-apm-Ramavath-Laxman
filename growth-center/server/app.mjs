import express from 'express';
import cors from 'cors';
import {
  computeAttendeeAnalytics,
  computeSponsorAnalytics,
  getStorageMode,
  loadState,
  resetState,
  saveState,
  simulateBudgetReallocation,
} from './analytics.mjs';
import { executeCopilotAction, runCopilotChat } from './copilot.mjs';

const app = express();

app.use(cors());
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'CampusFest 2025 Growth Command Center',
    storage: getStorageMode(),
  });
});

app.get('/api/dashboard', async (req, res) => {
  const asOfDate = req.query.asOfDate || '2025-04-20';
  const attribution = req.query.attribution || 'first_touch';
  res.json(await computeAttendeeAnalytics({ asOfDate, attribution }));
});

app.get('/api/sponsors', async (req, res) => {
  const asOfDate = req.query.asOfDate || '2025-04-20';
  res.json(await computeSponsorAnalytics({ asOfDate }));
});

app.post('/api/simulate', async (req, res) => {
  const { fromId, toId, amountInr } = req.body || {};
  res.json(await simulateBudgetReallocation({ fromId, toId, amountInr }));
});

app.patch('/api/campaigns/:id', async (req, res) => {
  const { id } = req.params;
  const state = await loadState();
  const customIdx = state.customCampaigns.findIndex((c) => c.campaign_id === id);
  if (customIdx >= 0) {
    state.customCampaigns[customIdx] = { ...state.customCampaigns[customIdx], ...req.body };
  } else {
    state.campaignOverrides[id] = { ...(state.campaignOverrides[id] || {}), ...req.body };
  }
  state.auditLog.push({
    timestamp: new Date().toISOString(),
    actor: 'User',
    action: 'UPDATE_CAMPAIGN',
    detail: `Updated ${id}: ${JSON.stringify(req.body)}`,
  });
  await saveState(state);
  res.json({ ok: true, dashboard: await computeAttendeeAnalytics() });
});

app.post('/api/campaigns', async (req, res) => {
  const state = await loadState();
  const body = req.body || {};
  const cid = `C${String(10 + state.customCampaigns.length).padStart(2, '0')}`;
  const newCamp = {
    campaign_id: cid,
    campaign_name: body.campaign_name || 'New Growth Experiment',
    channel: body.channel || 'experiment',
    target_audience: body.target_audience || 'Bengaluru college students',
    objective: body.objective || 'Incremental verified attendance',
    owner_name: body.owner_name || 'Meera Iyer',
    planned_start_at: body.planned_start_at || '2025-04-01T09:00:00+05:30',
    planned_end_at: body.planned_end_at || '2025-04-13T20:00:00+05:30',
    status: body.status || 'active',
    budget_cap_inr: Number(body.budget_cap_inr || 15000),
    added_spend_inr: Number(body.added_spend_inr || 0),
    added_leads: Number(body.added_leads || 0),
    added_registrations: Number(body.added_registrations || 0),
    added_confirmed: Number(body.added_confirmed || 0),
    added_visitors: Number(body.added_visitors || 0),
    notes: body.notes || '',
    isCustom: true,
  };
  state.customCampaigns.push(newCamp);
  state.auditLog.push({
    timestamp: new Date().toISOString(),
    actor: 'User',
    action: 'ADD_CAMPAIGN',
    detail: `Created ${cid} (${newCamp.campaign_name})`,
  });
  await saveState(state);
  res.json({ ok: true, campaign: newCamp, dashboard: await computeAttendeeAnalytics() });
});

app.post('/api/tasks', async (req, res) => {
  const state = await loadState();
  const body = req.body || {};
  const task = {
    id: `TSK-${Math.floor(100 + Math.random() * 900)}`,
    title: body.title || 'Untitled Task',
    description: body.description || '',
    campaign_id: body.campaign_id || 'C04',
    campaign_name: body.campaign_name || 'College Partnerships',
    owner_name: body.owner_name || 'Meera Iyer',
    deadline: body.deadline || '2025-04-10',
    status: body.status || 'todo',
    priority: body.priority || 'P1',
    expected_impact: body.expected_impact || '',
    source: 'manual',
    created_at: new Date().toISOString(),
  };
  state.tasks.unshift(task);
  state.auditLog.push({
    timestamp: new Date().toISOString(),
    actor: 'User',
    action: 'CREATE_TASK',
    detail: `${task.id}: ${task.title}`,
  });
  await saveState(state);
  res.json({ ok: true, task, tasks: state.tasks });
});

app.patch('/api/tasks/:id', async (req, res) => {
  const { id } = req.params;
  const state = await loadState();
  const idx = state.tasks.findIndex((t) => t.id === id);
  if (idx < 0) return res.status(404).json({ error: 'Task not found' });
  state.tasks[idx] = { ...state.tasks[idx], ...req.body };
  state.auditLog.push({
    timestamp: new Date().toISOString(),
    actor: 'User',
    action: 'UPDATE_TASK',
    detail: `${id} → ${JSON.stringify(req.body)}`,
  });
  await saveState(state);
  res.json({ ok: true, task: state.tasks[idx], tasks: state.tasks });
});

app.delete('/api/tasks/:id', async (req, res) => {
  const { id } = req.params;
  const state = await loadState();
  state.tasks = state.tasks.filter((t) => t.id !== id);
  state.auditLog.push({
    timestamp: new Date().toISOString(),
    actor: 'User',
    action: 'DELETE_TASK',
    detail: `Removed ${id}`,
  });
  await saveState(state, { deletedTaskId: id });
  res.json({ ok: true, tasks: state.tasks });
});

app.put('/api/targets', async (req, res) => {
  const state = await loadState();
  state.targetOverride = {
    ...(state.targetOverride || {}),
    ...req.body,
    target_version: req.body?.target_version || 'Live Revised Plan',
  };
  state.auditLog.push({
    timestamp: new Date().toISOString(),
    actor: 'User',
    action: 'UPDATE_TARGETS',
    detail: JSON.stringify(state.targetOverride),
  });
  await saveState(state);
  res.json({ ok: true, dashboard: await computeAttendeeAnalytics() });
});

app.patch('/api/sponsors/opportunities/:id', async (req, res) => {
  const { id } = req.params;
  const state = await loadState();
  state.sponsorOppOverrides[id] = { ...(state.sponsorOppOverrides[id] || {}), ...req.body };
  state.auditLog.push({
    timestamp: new Date().toISOString(),
    actor: 'User',
    action: 'UPDATE_SPONSOR_OPP',
    detail: `${id} → ${JSON.stringify(req.body)}`,
  });
  await saveState(state);
  res.json({ ok: true, sponsors: await computeSponsorAnalytics() });
});

app.post('/api/copilot/chat', async (req, res) => {
  const { message, history, asOfDate, attribution, apiKey } = req.body || {};
  if (!message || !String(message).trim()) {
    return res.status(400).json({ error: 'Message is required' });
  }
  const result = await runCopilotChat({
    message: String(message),
    history: history || [],
    asOfDate: asOfDate || '2025-04-20',
    attribution: attribution || 'first_touch',
    apiKey,
  });
  res.json(result);
});

app.post('/api/copilot/execute', async (req, res) => {
  const { action } = req.body || {};
  if (!action) return res.status(400).json({ error: 'Action object is required' });
  const result = await executeCopilotAction(action);
  res.json({ ...result, dashboard: await computeAttendeeAnalytics() });
});

app.post('/api/reset', async (_req, res) => {
  await resetState();
  res.json({
    ok: true,
    dashboard: await computeAttendeeAnalytics(),
    sponsors: await computeSponsorAnalytics(),
  });
});

export default app;

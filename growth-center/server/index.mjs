import express from 'express';
import cors from 'cors';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  computeAttendeeAnalytics,
  computeSponsorAnalytics,
  loadState,
  resetState,
  saveState,
  simulateBudgetReallocation,
} from './analytics.mjs';
import { executeCopilotAction, runCopilotChat } from './copilot.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'CampusFest 2025 Growth Command Center' });
});

app.get('/api/dashboard', (req, res) => {
  const asOfDate = req.query.asOfDate || '2025-04-20';
  const attribution = req.query.attribution || 'first_touch';
  res.json(computeAttendeeAnalytics({ asOfDate, attribution }));
});

app.get('/api/sponsors', (req, res) => {
  const asOfDate = req.query.asOfDate || '2025-04-20';
  res.json(computeSponsorAnalytics({ asOfDate }));
});

app.post('/api/simulate', (req, res) => {
  const { fromId, toId, amountInr } = req.body || {};
  res.json(simulateBudgetReallocation({ fromId, toId, amountInr }));
});

app.patch('/api/campaigns/:id', (req, res) => {
  const { id } = req.params;
  const state = loadState();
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
  saveState(state);
  res.json({ ok: true, dashboard: computeAttendeeAnalytics() });
});

app.post('/api/campaigns', (req, res) => {
  const state = loadState();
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
  saveState(state);
  res.json({ ok: true, campaign: newCamp, dashboard: computeAttendeeAnalytics() });
});

app.post('/api/tasks', (req, res) => {
  const state = loadState();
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
  saveState(state);
  res.json({ ok: true, task, tasks: state.tasks });
});

app.patch('/api/tasks/:id', (req, res) => {
  const { id } = req.params;
  const state = loadState();
  const idx = state.tasks.findIndex((t) => t.id === id);
  if (idx < 0) return res.status(404).json({ error: 'Task not found' });
  state.tasks[idx] = { ...state.tasks[idx], ...req.body };
  state.auditLog.push({
    timestamp: new Date().toISOString(),
    actor: 'User',
    action: 'UPDATE_TASK',
    detail: `${id} → ${JSON.stringify(req.body)}`,
  });
  saveState(state);
  res.json({ ok: true, task: state.tasks[idx], tasks: state.tasks });
});

app.delete('/api/tasks/:id', (req, res) => {
  const { id } = req.params;
  const state = loadState();
  state.tasks = state.tasks.filter((t) => t.id !== id);
  state.auditLog.push({
    timestamp: new Date().toISOString(),
    actor: 'User',
    action: 'DELETE_TASK',
    detail: `Removed ${id}`,
  });
  saveState(state);
  res.json({ ok: true, tasks: state.tasks });
});

app.put('/api/targets', (req, res) => {
  const state = loadState();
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
  saveState(state);
  res.json({ ok: true, dashboard: computeAttendeeAnalytics() });
});

app.patch('/api/sponsors/opportunities/:id', (req, res) => {
  const { id } = req.params;
  const state = loadState();
  state.sponsorOppOverrides[id] = { ...(state.sponsorOppOverrides[id] || {}), ...req.body };
  state.auditLog.push({
    timestamp: new Date().toISOString(),
    actor: 'User',
    action: 'UPDATE_SPONSOR_OPP',
    detail: `${id} → ${JSON.stringify(req.body)}`,
  });
  saveState(state);
  res.json({ ok: true, sponsors: computeSponsorAnalytics() });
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

app.post('/api/copilot/execute', (req, res) => {
  const { action } = req.body || {};
  if (!action) return res.status(400).json({ error: 'Action object is required' });
  const result = executeCopilotAction(action);
  res.json({ ...result, dashboard: computeAttendeeAnalytics() });
});

app.post('/api/reset', (_req, res) => {
  resetState();
  res.json({
    ok: true,
    dashboard: computeAttendeeAnalytics(),
    sponsors: computeSponsorAnalytics(),
  });
});

// Serve built frontend in production
const distDir = path.resolve(__dirname, '../dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`CampusFest 2025 Growth Center API running on http://localhost:${PORT}`);
});

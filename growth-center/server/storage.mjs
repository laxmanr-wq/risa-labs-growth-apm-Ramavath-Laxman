import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createClient } from '@supabase/supabase-js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, '../data');
const LOCAL_STATE_PATH = path.join(DATA_DIR, 'state.json');
const TMP_STATE_PATH = '/tmp/campusfest_growth_state.json';

const SUPABASE_URL = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const SUPABASE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_ANON_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  '';

const supabase = SUPABASE_URL && SUPABASE_KEY ? createClient(SUPABASE_URL, SUPABASE_KEY) : null;

export function getStorageMode() {
  if (supabase) return 'supabase';
  if (process.env.VERCEL) return 'tmp-ephemeral';
  return 'local-file';
}

export function createDefaultState() {
  return {
    version: 1,
    lastUpdated: new Date().toISOString(),
    targetOverride: null,
    sponsorTargetOverride: null,
    campaignOverrides: {
      C01: { status: 'scaling', budget_cap_inr: 45000, added_spend_inr: 0, added_leads: 0, added_registrations: 0, added_confirmed: 0, added_visitors: 0, notes: 'High peer conversion; expand pod incentives.' },
      C02: { status: 'paused', budget_cap_inr: 93000, added_spend_inr: 0, added_leads: 0, added_registrations: 0, added_confirmed: 0, added_visitors: 0, notes: 'CPA ₹273.5 & 12.2% opt-out; flagged to reallocate.' },
      C03: { status: 'active', budget_cap_inr: 59000, added_spend_inr: 0, added_leads: 0, added_registrations: 0, added_confirmed: 0, added_visitors: 0, notes: 'CPA ₹337.1; shift to sponsor-co-funded creator drops (Beardo).' },
      C04: { status: 'scaling', budget_cap_inr: 45000, added_spend_inr: 0, added_leads: 0, added_registrations: 0, added_confirmed: 0, added_visitors: 0, notes: 'Best quality (77% L→V, 91.7% show rate); Mosaic Mobility partner.' },
      C05: { status: 'scaling', budget_cap_inr: 30000, added_spend_inr: 0, added_leads: 0, added_registrations: 0, added_confirmed: 0, added_visitors: 0, notes: 'Lowest CPA (₹69.1); double down with tiered squad pass.' },
      C06: { status: 'scaling', budget_cap_inr: 18000, added_spend_inr: 0, added_leads: 0, added_registrations: 0, added_confirmed: 0, added_visitors: 0, notes: 'Strong intent (CPA ₹71.8); capture last-week search demand.' },
      C07: { status: 'active', budget_cap_inr: 20000, added_spend_inr: 0, added_leads: 0, added_registrations: 0, added_confirmed: 0, added_visitors: 0, notes: 'Strong show rate (89.2%); Maple Devices community activation.' },
    },
    customCampaigns: [],
    sponsorOppOverrides: {},
    tasks: [
      {
        id: 'TSK-101',
        title: 'Pause broad Paid Social ad sets & reallocate ₹45,000',
        description: 'Paid Social (C02) hit ₹273.5 CPA and 117 opt-outs (51% of all opt-outs). Freeze top-of-funnel generic ads and shift ₹25K to College Partnerships (C04) + ₹20K to Student Referrals (C05).',
        campaign_id: 'C02',
        campaign_name: 'Paid Social',
        owner_name: 'Arjun Verma',
        deadline: '2025-04-05',
        status: 'in_progress',
        priority: 'P0',
        expected_impact: '+380 verified visitors at ~₹75 blended CPA',
        source: 'strategy',
        created_at: '2025-04-01T10:00:00+05:30',
      },
      {
        id: 'TSK-102',
        title: 'Launch 3-for-2 Bengaluru College Club Cohort Pass',
        description: 'Activate top 25 engineering & design clubs (RVCE, PES, BMSCE, Christ, IIIT-B) via College Partnerships (C04) with Mosaic Mobility co-branded passes.',
        campaign_id: 'C04',
        campaign_name: 'College Partnerships',
        owner_name: 'Meera Iyer',
        deadline: '2025-04-07',
        status: 'in_progress',
        priority: 'P0',
        expected_impact: '+260 verified visitors (91% show-up cohort)',
        source: 'strategy',
        created_at: '2025-04-01T10:15:00+05:30',
      },
      {
        id: 'TSK-103',
        title: 'Deploy instant WhatsApp/QR ticket + Day-1 reminder for 575 confirmed no-show risk',
        description: 'Recover confirmed registrants (2,500 confirmed vs 1,925 who attended = 575 no-shows) and resolve 88 waitlisted + 29 interested + 80 denied/pending gate issues.',
        campaign_id: 'C01',
        campaign_name: 'Campus Ambassadors',
        owner_name: 'Meera Iyer',
        deadline: '2025-04-10',
        status: 'todo',
        priority: 'P0',
        expected_impact: '+210 verified visitors from existing pipeline',
        source: 'strategy',
        created_at: '2025-04-02T09:30:00+05:30',
      },
      {
        id: 'TSK-104',
        title: 'Roll out Squad Referral Streak (unlock VIP stage pass at 3 referrals)',
        description: 'Leverage Student Referrals (C05, ₹69.1 CPA) with one-click shareable referral links immediately post-registration.',
        campaign_id: 'C05',
        campaign_name: 'Student Referrals',
        owner_name: 'Dev Malhotra',
        deadline: '2025-04-08',
        status: 'todo',
        priority: 'P1',
        expected_impact: '+220 verified visitors',
        source: 'strategy',
        created_at: '2025-04-02T11:00:00+05:30',
      },
      {
        id: 'TSK-105',
        title: 'Restructure Creator Partners (C03) to performance-only + Beardo co-funding',
        description: 'Creator Partners CPA is ₹337.1. Stop flat-fee retainers; tie payouts to verified QR check-ins and co-fund via Beardo activation (L001).',
        campaign_id: 'C03',
        campaign_name: 'Creator Partners',
        owner_name: 'Nisha Rao',
        deadline: '2025-04-06',
        status: 'todo',
        priority: 'P1',
        expected_impact: 'Cut CPA from ₹337 to <₹140; protect 175+ visitor volume',
        source: 'strategy',
        created_at: '2025-04-02T14:00:00+05:30',
      },
      {
        id: 'TSK-106',
        title: 'Optimize registration form & FAQ bot for Organic Search (C06)',
        description: '227 external leads submitted event questions and 3,075 started registration vs 2,800 completed. Fix drop-off on schedule/passes FAQ.',
        campaign_id: 'C06',
        campaign_name: 'Organic Search',
        owner_name: 'Arjun Verma',
        deadline: '2025-04-05',
        status: 'done',
        priority: 'P1',
        expected_impact: '+90 registrations & +75 visitors',
        source: 'strategy',
        created_at: '2025-03-28T16:00:00+05:30',
      },
      {
        id: 'TSK-107',
        title: 'Close 4 of 8 negotiating Sponsor deals to hit 28-partner goal',
        description: '24/28 confirmed (₹22.4L). Prioritize the 8 negotiating opportunities (₹7.2L pipeline) and drop cold email/LinkedIn outreach (0 confirmed from 782 touches).',
        campaign_id: 'SC02',
        campaign_name: 'Warm Partner Introductions',
        owner_name: 'Riya Kapoor',
        deadline: '2025-04-09',
        status: 'in_progress',
        priority: 'P0',
        expected_impact: '+₹3.6L confirmed sponsor cash & co-marketing uplift',
        source: 'strategy',
        created_at: '2025-04-01T12:00:00+05:30',
      },
    ],
    auditLog: [
      {
        timestamp: '2025-04-20T23:59:59+05:30',
        actor: 'System Seed',
        action: 'INITIALIZED',
        detail: 'Loaded CampusFest 2025 Attendee (3,685 people, 3,370 deduped check-ins) and Sponsor (180 brands, 58 opps) datasets.',
      },
    ],
  };
}

function getFilePath() {
  return process.env.VERCEL ? TMP_STATE_PATH : LOCAL_STATE_PATH;
}

async function seedSupabaseFromState(state) {
  await supabase.from('growth_config').upsert({
    id: 'default',
    target_override: state.targetOverride,
    sponsor_target_override: state.sponsorTargetOverride,
    updated_at: new Date().toISOString(),
  });

  const campRows = [
    ...Object.entries(state.campaignOverrides).map(([cid, ov]) => ({
      campaign_id: cid,
      status: ov.status || 'active',
      budget_cap_inr: Number(ov.budget_cap_inr || 0),
      added_spend_inr: Number(ov.added_spend_inr || 0),
      added_leads: Number(ov.added_leads || 0),
      added_registrations: Number(ov.added_registrations || 0),
      added_confirmed: Number(ov.added_confirmed || 0),
      added_visitors: Number(ov.added_visitors || 0),
      owner_name: ov.owner_name || null,
      notes: ov.notes || '',
      is_custom: false,
      updated_at: new Date().toISOString(),
    })),
    ...state.customCampaigns.map((c) => ({
      campaign_id: c.campaign_id,
      campaign_name: c.campaign_name,
      channel: c.channel,
      target_audience: c.target_audience,
      objective: c.objective,
      owner_name: c.owner_name,
      planned_start_at: c.planned_start_at,
      planned_end_at: c.planned_end_at,
      status: c.status || 'active',
      budget_cap_inr: Number(c.budget_cap_inr || 0),
      added_spend_inr: Number(c.added_spend_inr || 0),
      added_leads: Number(c.added_leads || 0),
      added_registrations: Number(c.added_registrations || 0),
      added_confirmed: Number(c.added_confirmed || 0),
      added_visitors: Number(c.added_visitors || 0),
      notes: c.notes || '',
      is_custom: true,
      updated_at: new Date().toISOString(),
    })),
  ];
  if (campRows.length) await supabase.from('campaign_overrides').upsert(campRows);
  if (state.tasks.length) await supabase.from('growth_tasks').upsert(state.tasks);

  const oppRows = Object.entries(state.sponsorOppOverrides).map(([oid, ov]) => ({
    opportunity_id: oid,
    stage: ov.stage || 'prospecting',
    confirmed_value_inr: Number(ov.confirmed_value_inr || 0),
    notes: ov.notes || '',
    updated_at: new Date().toISOString(),
  }));
  if (oppRows.length) await supabase.from('sponsor_opp_overrides').upsert(oppRows);

  if (state.auditLog.length) {
    await supabase.from('growth_audit_log').insert(state.auditLog.slice(-1));
  }
}

export async function loadState() {
  if (!supabase) {
    const fpath = getFilePath();
    if (!fs.existsSync(fpath)) {
      const def = createDefaultState();
      await saveState(def);
      return def;
    }
    return JSON.parse(fs.readFileSync(fpath, 'utf-8'));
  }

  try {
    const [cfgRes, campRes, taskRes, oppRes, logRes] = await Promise.all([
      supabase.from('growth_config').select('*').eq('id', 'default').maybeSingle(),
      supabase.from('campaign_overrides').select('*'),
      supabase.from('growth_tasks').select('*').order('created_at', { ascending: false }),
      supabase.from('sponsor_opp_overrides').select('*'),
      supabase.from('growth_audit_log').select('*').order('id', { ascending: false }).limit(20),
    ]);

    if (cfgRes.error || campRes.error || taskRes.error) {
      throw cfgRes.error || campRes.error || taskRes.error;
    }

    if (!cfgRes.data && (!campRes.data || campRes.data.length === 0)) {
      const def = createDefaultState();
      await seedSupabaseFromState(def);
      return def;
    }

    const campaignOverrides = {};
    const customCampaigns = [];
    for (const row of campRes.data || []) {
      if (row.is_custom) {
        customCampaigns.push({ ...row, isCustom: true });
      } else {
        campaignOverrides[row.campaign_id] = {
          status: row.status,
          budget_cap_inr: Number(row.budget_cap_inr || 0),
          added_spend_inr: Number(row.added_spend_inr || 0),
          added_leads: Number(row.added_leads || 0),
          added_registrations: Number(row.added_registrations || 0),
          added_confirmed: Number(row.added_confirmed || 0),
          added_visitors: Number(row.added_visitors || 0),
          ...(row.owner_name ? { owner_name: row.owner_name } : {}),
          notes: row.notes || '',
        };
      }
    }

    const sponsorOppOverrides = {};
    for (const row of oppRes.data || []) {
      sponsorOppOverrides[row.opportunity_id] = {
        stage: row.stage,
        confirmed_value_inr: Number(row.confirmed_value_inr || 0),
        notes: row.notes || '',
      };
    }

    return {
      version: 1,
      lastUpdated: cfgRes.data?.updated_at || new Date().toISOString(),
      targetOverride: cfgRes.data?.target_override || null,
      sponsorTargetOverride: cfgRes.data?.sponsor_target_override || null,
      campaignOverrides,
      customCampaigns,
      sponsorOppOverrides,
      tasks: taskRes.data || [],
      auditLog: (logRes.data || []).reverse(),
    };
  } catch (err) {
    console.warn('Supabase loadState failed, falling back to local/tmp file:', err?.message || err);
    const fpath = getFilePath();
    if (!fs.existsSync(fpath)) {
      const def = createDefaultState();
      fs.writeFileSync(fpath, JSON.stringify(def, null, 2));
      return def;
    }
    return JSON.parse(fs.readFileSync(fpath, 'utf-8'));
  }
}

export async function saveState(state, { deletedTaskId } = {}) {
  state.lastUpdated = new Date().toISOString();
  if (!supabase) {
    const fpath = getFilePath();
    fs.writeFileSync(fpath, JSON.stringify(state, null, 2));
    return state;
  }

  try {
    await seedSupabaseFromState(state);
    if (deletedTaskId) {
      await supabase.from('growth_tasks').delete().eq('id', deletedTaskId);
    }
    return state;
  } catch (err) {
    console.warn('Supabase saveState failed, falling back to local/tmp file:', err?.message || err);
    const fpath = getFilePath();
    fs.writeFileSync(fpath, JSON.stringify(state, null, 2));
    return state;
  }
}

export async function resetState() {
  const def = createDefaultState();
  if (supabase) {
    try {
      await Promise.all([
        supabase.from('growth_config').delete().neq('id', '__none__'),
        supabase.from('campaign_overrides').delete().neq('campaign_id', '__none__'),
        supabase.from('growth_tasks').delete().neq('id', '__none__'),
        supabase.from('sponsor_opp_overrides').delete().neq('opportunity_id', '__none__'),
        supabase.from('growth_audit_log').delete().gt('id', 0),
      ]);
      await seedSupabaseFromState(def);
      return def;
    } catch (err) {
      console.warn('Supabase resetState fallback:', err?.message || err);
    }
  }
  const fpath = getFilePath();
  fs.writeFileSync(fpath, JSON.stringify(def, null, 2));
  return def;
}

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, '../data');
const SEED_ATTENDEE_PATH = path.join(DATA_DIR, 'seed_attendee.json');
const SEED_SPONSOR_PATH = path.join(DATA_DIR, 'seed_sponsor.json');
const STATE_PATH = path.join(DATA_DIR, 'state.json');

const seedAttendee = JSON.parse(fs.readFileSync(SEED_ATTENDEE_PATH, 'utf-8'));
const seedSponsor = JSON.parse(fs.readFileSync(SEED_SPONSOR_PATH, 'utf-8'));

export function getSeedData() {
  return { attendee: seedAttendee, sponsor: seedSponsor };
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

export function loadState() {
  if (!fs.existsSync(STATE_PATH)) {
    const def = createDefaultState();
    saveState(def);
    return def;
  }
  return JSON.parse(fs.readFileSync(STATE_PATH, 'utf-8'));
}

export function saveState(state) {
  state.lastUpdated = new Date().toISOString();
  fs.writeFileSync(STATE_PATH, JSON.stringify(state, null, 2));
  return state;
}

export function resetState() {
  const def = createDefaultState();
  return saveState(def);
}

function endOfDayIST(dateStr) {
  return `${dateStr}T23:59:59+05:30`;
}

export function evaluateCampaignDecision(metrics) {
  const { cpa, leadToVisitorRate, optOutRate, confirmedToVisitorRate, visitors, spend } = metrics;
  if (spend === 0 && visitors === 0) {
    return { decision: 'MONITOR', reason: 'No spend or attributed visitors recorded yet.' };
  }
  if (cpa > 220 || (optOutRate > 0.1 && leadToVisitorRate < 0.4)) {
    return {
      decision: 'STOP',
      reason: `CPA ₹${cpa.toFixed(0)} (>₹220 threshold) and ${(optOutRate * 100).toFixed(1)}% opt-out rate with ${(leadToVisitorRate * 100).toFixed(1)}% lead-to-visitor yield.`,
    };
  }
  if (cpa > 110 || optOutRate > 0.05 || (confirmedToVisitorRate > 0 && confirmedToVisitorRate < 0.75)) {
    return {
      decision: 'CHANGE',
      reason: `Needs optimization: CPA ₹${cpa.toFixed(0)}, show rate ${(confirmedToVisitorRate * 100).toFixed(1)}%, opt-out ${(optOutRate * 100).toFixed(1)}%.`,
    };
  }
  return {
    decision: 'SCALE',
    reason: `Strong unit economics: CPA ₹${cpa.toFixed(0)} (≤₹110), ${(leadToVisitorRate * 100).toFixed(1)}% lead→visitor, ${(optOutRate * 100).toFixed(1)}% opt-out.`,
  };
}

export function computeAttendeeAnalytics({ asOfDate = '2025-04-20', attribution = 'first_touch' } = {}) {
  const state = loadState();
  const cutoff = endOfDayIST(asOfDate);

  // 1. Effective targets as of date
  const eligibleTargets = seedAttendee.targets
    .filter((t) => t.effective_at <= cutoff)
    .sort((a, b) => a.effective_at.localeCompare(b.effective_at));
  const baseTarget = eligibleTargets[eligibleTargets.length - 1] || seedAttendee.targets[0];
  const activeTarget = state.targetOverride
    ? { ...baseTarget, ...state.targetOverride, target_version: state.targetOverride.target_version || 'Custom Live Target' }
    : baseTarget;

  // 2. People (external only for core funnel, keep non-external counts for transparency)
  const peopleInWindow = seedAttendee.people.filter((p) => p.first_seen_at <= cutoff);
  const externalPeople = peopleInWindow.filter((p) => p.person_type === 'external');
  const externalIds = new Set(externalPeople.map((p) => p.person_id));
  const personById = new Map(peopleInWindow.map((p) => [p.person_id, p]));
  const excludedCounts = {
    internal: peopleInWindow.filter((p) => p.person_type === 'internal').length,
    staff: peopleInWindow.filter((p) => p.person_type === 'staff').length,
    test: peopleInWindow.filter((p) => p.person_type === 'test').length,
  };

  // 3. Daily Marketing
  const dailyRows = seedAttendee.daily_marketing.filter((d) => d.activity_date <= asOfDate);

  // 4. Interactions
  const interactions = seedAttendee.interactions.filter(
    (i) => i.occurred_at <= cutoff && externalIds.has(i.person_id)
  );

  // 5. Registrations & Latest Status History as of cutoff
  const registrations = seedAttendee.registrations.filter(
    (r) => r.registered_at <= cutoff && externalIds.has(r.person_id)
  );
  const latestRegStatus = new Map();
  for (const rh of seedAttendee.registration_history) {
    if (rh.effective_at <= cutoff && externalIds.has(rh.person_id)) {
      const prev = latestRegStatus.get(rh.registration_id);
      if (!prev || rh.effective_at > prev.effective_at) {
        latestRegStatus.set(rh.registration_id, rh);
      }
    }
  }

  // 6. Check-ins as of cutoff
  const eligibleCheckins = seedAttendee.checkins.filter((c) => c.occurred_at <= cutoff);
  const verifiedExternalCheckins = eligibleCheckins.filter(
    (c) => externalIds.has(c.person_id) && c.result === 'admitted' && c.verification === 'verified'
  );
  const verifiedVisitorIds = new Set(verifiedExternalCheckins.map((c) => c.person_id));
  const deniedExternalCheckins = eligibleCheckins.filter(
    (c) => externalIds.has(c.person_id) && c.result === 'denied'
  ).length;
  const pendingUnverifiedCheckins = eligibleCheckins.filter(
    (c) => externalIds.has(c.person_id) && (c.result === 'pending' || c.verification === 'unverified')
  ).length;

  const day1Visitors = new Set(
    verifiedExternalCheckins
      .filter((c) => c.occurred_at.startsWith('2025-04-12'))
      .map((c) => c.person_id)
  );
  const day2Visitors = new Set(
    verifiedExternalCheckins
      .filter((c) => c.occurred_at.startsWith('2025-04-13'))
      .map((c) => c.person_id)
  );
  let repeatVisitors = 0;
  for (const pid of day1Visitors) {
    if (day2Visitors.has(pid)) repeatVisitors++;
  }

  const scannerVisitors = new Set(
    verifiedExternalCheckins.filter((c) => c.source === 'scanner').map((c) => c.person_id)
  ).size;
  const manualVisitors = new Set(
    verifiedExternalCheckins.filter((c) => c.source === 'manual').map((c) => c.person_id)
  ).size;

  // Registration status breakdown (external)
  const statusCounts = { confirmed: 0, cancelled: 0, waitlisted: 0, interested: 0 };
  const regPersonIds = new Set(registrations.map((r) => r.person_id));
  const confirmedPersonIds = new Set();
  for (const rh of latestRegStatus.values()) {
    statusCounts[rh.status] = (statusCounts[rh.status] || 0) + 1;
    if (rh.status === 'confirmed') confirmedPersonIds.add(rh.person_id);
  }

  let registeredVisitors = 0;
  let walkInVisitors = 0;
  for (const pid of verifiedVisitorIds) {
    if (regPersonIds.has(pid)) registeredVisitors++;
    else walkInVisitors++;
  }

  // 7. Campaign-level breakdown
  const allCampaigns = [
    ...seedAttendee.campaigns,
    ...state.customCampaigns,
    {
      campaign_id: 'UNATTRIBUTED',
      campaign_name: 'Walk-ins / Unattributed',
      channel: 'walk_in',
      target_audience: 'On-spot external gate visitors without prior campaign attribution',
      objective: 'On-site event access',
      owner_name: 'Gate Ops',
      planned_start_at: '2025-04-12T10:00:00+05:30',
      planned_end_at: '2025-04-13T20:00:00+05:30',
      isVirtual: true,
    },
  ];

  // Map Sponsor activations to attendee campaigns
  const activationsByCampaign = new Map();
  for (const act of seedSponsor.sponsor_activations) {
    if (!activationsByCampaign.has(act.attendee_campaign_id)) {
      activationsByCampaign.set(act.attendee_campaign_id, []);
    }
    activationsByCampaign.get(act.attendee_campaign_id).push(act.brand_name);
  }

  const campaignMetrics = allCampaigns.map((camp) => {
    const cid = camp.campaign_id;
    const isUnattr = cid === 'UNATTRIBUTED';
    const matchCid = (val) => (isUnattr ? !val || val === '' : val === cid);

    const ov = state.campaignOverrides[cid] || {};
    const cDaily = dailyRows.filter((d) => matchCid(d.campaign_id));
    const baseSpend = cDaily.reduce((s, d) => s + Number(d.marketing_spend_inr || 0), 0);
    const baseImpressions = cDaily.reduce((s, d) => s + Number(d.impressions || 0), 0);
    const baseClicks = cDaily.reduce((s, d) => s + Number(d.clicks || 0), 0);
    const baseSessions = cDaily.reduce((s, d) => s + Number(d.landing_page_sessions || 0), 0);
    const baseRegStarts = cDaily.reduce((s, d) => s + Number(d.registration_starts || 0), 0);

    const baseLeads = externalPeople.filter((p) => matchCid(p.first_campaign_id)).length;
    const cRegs = registrations.filter((r) => matchCid(r.campaign_id));
    const baseRegs = new Set(cRegs.map((r) => r.person_id)).size;

    const cLatestHist = [...latestRegStatus.values()].filter((rh) => matchCid(rh.campaign_id));
    const baseConfirmed = new Set(
      cLatestHist.filter((rh) => rh.status === 'confirmed').map((rh) => rh.person_id)
    ).size;
    const cancelled = new Set(
      cLatestHist.filter((rh) => rh.status === 'cancelled').map((rh) => rh.person_id)
    ).size;
    const waitlisted = new Set(
      cLatestHist.filter((rh) => rh.status === 'waitlisted').map((rh) => rh.person_id)
    ).size;

    let baseVisitors = 0;
    if (attribution === 'checkin_touch') {
      baseVisitors = new Set(
        verifiedExternalCheckins.filter((c) => matchCid(c.campaign_id)).map((c) => c.person_id)
      ).size;
    } else {
      baseVisitors = [...verifiedVisitorIds].filter((pid) => {
        const p = personById.get(pid);
        return p && matchCid(p.first_campaign_id);
      }).length;
    }

    const optOuts = new Set(
      interactions
        .filter((i) => matchCid(i.campaign_id) && i.event_type === 'opted_out')
        .map((i) => i.person_id)
    ).size;
    const emailSent = new Set(
      interactions
        .filter((i) => matchCid(i.campaign_id) && i.event_type === 'nurture_email_sent')
        .map((i) => i.person_id)
    ).size;
    const emailOpened = new Set(
      interactions
        .filter((i) => matchCid(i.campaign_id) && i.event_type === 'nurture_email_opened')
        .map((i) => i.person_id)
    ).size;

    // Apply live persisted edits / overrides
    const spend = baseSpend + Number(ov.added_spend_inr ?? camp.added_spend_inr ?? 0);
    const leads = baseLeads + Number(ov.added_leads ?? camp.added_leads ?? 0);
    const regs = baseRegs + Number(ov.added_registrations ?? camp.added_registrations ?? 0);
    const confirmed = baseConfirmed + Number(ov.added_confirmed ?? camp.added_confirmed ?? 0);
    const visitors = baseVisitors + Number(ov.added_visitors ?? camp.added_visitors ?? 0);

    const cpa = visitors > 0 ? spend / visitors : 0;
    const cpr = regs > 0 ? spend / regs : 0;
    const ctr = baseImpressions > 0 ? baseClicks / baseImpressions : 0;
    const leadToRegRate = leads > 0 ? regs / leads : 0;
    const leadToVisitorRate = leads > 0 ? visitors / leads : 0;
    const confirmedToVisitorRate = confirmed > 0 ? visitors / confirmed : 0;
    const optOutRate = leads > 0 ? optOuts / leads : 0;

    const evalObj = isUnattr
      ? { decision: 'CAPTURE', reason: 'Unattributed walk-ins with ₹0 tracked campaign spend; capture pre-event via QR passes.' }
      : evaluateCampaignDecision({
          cpa,
          leadToVisitorRate,
          optOutRate,
          confirmedToVisitorRate,
          visitors,
          spend,
        });

    return {
      campaign_id: cid,
      campaign_name: camp.campaign_name,
      channel: camp.channel,
      target_audience: camp.target_audience,
      objective: camp.objective,
      owner_name: ov.owner_name || camp.owner_name,
      status: ov.status || camp.status || 'active',
      budget_cap_inr: ov.budget_cap_inr ?? camp.budget_cap_inr ?? spend,
      added_spend_inr: Number(ov.added_spend_inr ?? camp.added_spend_inr ?? 0),
      added_leads: Number(ov.added_leads ?? camp.added_leads ?? 0),
      added_registrations: Number(ov.added_registrations ?? camp.added_registrations ?? 0),
      added_confirmed: Number(ov.added_confirmed ?? camp.added_confirmed ?? 0),
      added_visitors: Number(ov.added_visitors ?? camp.added_visitors ?? 0),
      notes: ov.notes ?? camp.notes ?? '',
      isVirtual: Boolean(camp.isVirtual),
      isCustom: Boolean(camp.isCustom),
      sponsor_activations: activationsByCampaign.get(cid) || [],
      impressions: baseImpressions,
      clicks: baseClicks,
      sessions: baseSessions,
      reg_starts: baseRegStarts,
      spend_inr: spend,
      leads,
      registrations: regs,
      confirmed,
      cancelled,
      waitlisted,
      visitors,
      opt_outs: optOuts,
      email_sent: emailSent,
      email_opened: emailOpened,
      cpa,
      cpr,
      ctr,
      leadToRegRate,
      leadToVisitorRate,
      confirmedToVisitorRate,
      optOutRate,
      recommendation: evalObj.decision,
      recommendation_reason: evalObj.reason,
    };
  });

  // Aggregate totals including any custom campaigns / overrides
  const totalSpend = campaignMetrics.reduce((s, c) => s + c.spend_inr, 0);
  const totalImpressions = campaignMetrics.reduce((s, c) => s + c.impressions, 0);
  const totalClicks = campaignMetrics.reduce((s, c) => s + c.clicks, 0);
  const totalSessions = campaignMetrics.reduce((s, c) => s + c.sessions, 0);
  const totalRegStarts = campaignMetrics.reduce((s, c) => s + c.reg_starts, 0);
  const totalLeads = campaignMetrics.reduce((s, c) => s + c.leads, 0);
  const totalRegistrations = campaignMetrics.reduce((s, c) => s + c.registrations, 0);
  const totalConfirmed = campaignMetrics.reduce((s, c) => s + c.confirmed, 0);
  const totalVisitors = campaignMetrics.reduce((s, c) => s + c.visitors, 0);
  const totalOptOuts = campaignMetrics.reduce((s, c) => s + c.opt_outs, 0);

  // Daily trend series
  const dailyMap = new Map();
  for (const d of dailyRows) {
    const dt = d.activity_date;
    if (!dailyMap.has(dt)) {
      dailyMap.set(dt, { date: dt, spend: 0, impressions: 0, clicks: 0, reg_starts: 0, leads: 0, registrations: 0 });
    }
    const entry = dailyMap.get(dt);
    entry.spend += Number(d.marketing_spend_inr || 0);
    entry.impressions += Number(d.impressions || 0);
    entry.clicks += Number(d.clicks || 0);
    entry.reg_starts += Number(d.registration_starts || 0);
  }
  for (const p of externalPeople) {
    const dt = p.first_seen_at.slice(0, 10);
    if (!dailyMap.has(dt)) dailyMap.set(dt, { date: dt, spend: 0, impressions: 0, clicks: 0, reg_starts: 0, leads: 0, registrations: 0 });
    dailyMap.get(dt).leads += 1;
  }
  for (const r of registrations) {
    const dt = r.registered_at.slice(0, 10);
    if (!dailyMap.has(dt)) dailyMap.set(dt, { date: dt, spend: 0, impressions: 0, clicks: 0, reg_starts: 0, leads: 0, registrations: 0 });
    dailyMap.get(dt).registrations += 1;
  }
  const dailySeries = [...dailyMap.values()].sort((a, b) => a.date.localeCompare(b.date));

  // Interaction funnel counts
  const interactionSummary = {};
  for (const i of interactions) {
    if (!interactionSummary[i.event_type]) interactionSummary[i.event_type] = new Set();
    interactionSummary[i.event_type].add(i.person_id);
  }
  const uniqueInteractionPeople = Object.fromEntries(
    Object.entries(interactionSummary).map(([k, v]) => [k, v.size])
  );

  const blendedCPA = totalVisitors > 0 ? totalSpend / totalVisitors : 0;
  const budgetRemaining = activeTarget.marketing_budget_inr - totalSpend;
  const visitorGap = activeTarget.unique_external_visitors_goal - totalVisitors;
  const registrationGap = activeTarget.registration_goal - totalRegistrations;

  return {
    event: seedAttendee.event,
    asOfDate,
    attribution,
    dedup_stats: seedAttendee.dedup_stats,
    excluded_non_external: excludedCounts,
    target: activeTarget,
    all_target_versions: seedAttendee.targets,
    summary: {
      impressions: totalImpressions,
      clicks: totalClicks,
      sessions: totalSessions,
      reg_starts: totalRegStarts,
      identified_external_people: totalLeads,
      registrations: totalRegistrations,
      confirmed: totalConfirmed,
      cancelled: statusCounts.cancelled,
      waitlisted: statusCounts.waitlisted,
      interested: statusCounts.interested,
      verified_external_visitors: totalVisitors,
      registered_visitors: registeredVisitors,
      walk_in_visitors: walkInVisitors,
      day1_visitors: day1Visitors.size,
      day2_visitors: day2Visitors.size,
      repeat_both_days: repeatVisitors,
      scanner_visitors: scannerVisitors,
      manual_visitors: manualVisitors,
      denied_external_checkins: deniedExternalCheckins,
      pending_unverified_checkins: pendingUnverifiedCheckins,
      opt_outs: totalOptOuts,
      total_spend_inr: totalSpend,
      budget_remaining_inr: budgetRemaining,
      blended_cpa_inr: blendedCPA,
      lead_to_reg_rate: totalLeads > 0 ? totalRegistrations / totalLeads : 0,
      reg_to_visitor_rate: totalRegistrations > 0 ? totalVisitors / totalRegistrations : 0,
      confirmed_show_rate: totalConfirmed > 0 ? registeredVisitors / totalConfirmed : 0,
      visitor_gap: visitorGap,
      registration_gap: registrationGap,
    },
    interaction_people: uniqueInteractionPeople,
    campaigns: campaignMetrics,
    daily_series: dailySeries,
    tasks: state.tasks,
    audit_log: state.auditLog.slice(-15).reverse(),
  };
}

export function computeSponsorAnalytics({ asOfDate = '2025-04-20' } = {}) {
  const state = loadState();
  const cutoff = endOfDayIST(asOfDate);

  const eligibleTargets = seedSponsor.targets
    .filter((t) => t.effective_at <= cutoff)
    .sort((a, b) => a.effective_at.localeCompare(b.effective_at));
  const baseTarget = eligibleTargets[eligibleTargets.length - 1] || seedSponsor.targets[0];
  const activeTarget = state.sponsorTargetOverride
    ? { ...baseTarget, ...state.sponsorTargetOverride }
    : baseTarget;

  const brands = seedSponsor.brands.filter((b) => b.created_at <= cutoff);
  const interactions = seedSponsor.sponsor_interactions.filter((i) => i.occurred_at <= cutoff);

  const latestQual = new Map();
  for (const bq of seedSponsor.brand_qualification) {
    if (bq.effective_at <= cutoff) {
      const prev = latestQual.get(bq.brand_id);
      if (!prev || bq.effective_at > prev.effective_at) {
        latestQual.set(bq.brand_id, bq);
      }
    }
  }

  const qualBreakdown = { qualified: 0, engaged: 0, dormant: 0, unqualified: 0, unreviewed: 0 };
  for (const q of latestQual.values()) {
    qualBreakdown[q.qualification_status] = (qualBreakdown[q.qualification_status] || 0) + 1;
  }

  const opps = seedSponsor.partner_opportunities.filter((o) => o.created_at <= cutoff);
  const latestOpp = new Map();
  for (const oh of seedSponsor.opportunity_history) {
    if (oh.effective_at <= cutoff) {
      const prev = latestOpp.get(oh.opportunity_id);
      if (!prev || oh.effective_at > prev.effective_at) {
        latestOpp.set(oh.opportunity_id, oh);
      }
    }
  }

  const opportunities = opps.map((o) => {
    const baseHist = latestOpp.get(o.opportunity_id) || {};
    const ov = state.sponsorOppOverrides[o.opportunity_id] || {};
    return {
      ...o,
      stage: ov.stage || baseHist.stage || 'prospecting',
      proposed_value_inr: Number(baseHist.proposed_value_inr || 0),
      confirmed_value_inr: Number(ov.confirmed_value_inr ?? baseHist.confirmed_value_inr ?? 0),
      owner_name: baseHist.owner_name || 'Unassigned',
      notes: ov.notes || '',
    };
  });

  const stageCounts = {};
  let totalProposed = 0;
  let totalConfirmed = 0;
  for (const opp of opportunities) {
    stageCounts[opp.stage] = (stageCounts[opp.stage] || 0) + 1;
    totalProposed += opp.proposed_value_inr;
    totalConfirmed += opp.confirmed_value_inr;
  }

  const campaignMetrics = seedSponsor.sponsor_campaigns.map((sc) => {
    const scid = sc.sponsor_campaign_id;
    const scTouches = interactions.filter((i) => i.sponsor_campaign_id === scid);
    const brandsTouched = new Set(scTouches.map((i) => i.brand_id)).size;
    const qualifiedBrands = [...latestQual.values()].filter(
      (q) => q.sponsor_campaign_id === scid && q.qualification_status === 'qualified'
    ).length;
    const scOpps = opportunities.filter((o) => o.sponsor_campaign_id === scid);
    const confirmedDeals = scOpps.filter((o) => o.stage === 'partner_confirmed');
    const confirmedInr = confirmedDeals.reduce((s, o) => s + o.confirmed_value_inr, 0);
    const proposedInr = scOpps.reduce((s, o) => s + o.proposed_value_inr, 0);

    return {
      ...sc,
      touches: scTouches.length,
      brands_touched: brandsTouched,
      qualified_brands: qualifiedBrands,
      opportunities: scOpps.length,
      confirmed_deals: confirmedDeals.length,
      proposed_value_inr: proposedInr,
      confirmed_value_inr: confirmedInr,
      conversion_note: confirmedDeals.length === 0 && scTouches.length > 50 ? 'Zero confirmed deals despite high outreach volume' : 'Active conversion channel',
    };
  });

  const activations = seedSponsor.sponsor_activations.filter((a) => a.linked_at <= cutoff);

  return {
    asOfDate,
    target: activeTarget,
    dedup_stats: seedSponsor.dedup_stats,
    summary: {
      total_brands: brands.length,
      total_interactions: interactions.length,
      qualified_brands: qualBreakdown.qualified,
      qual_breakdown: qualBreakdown,
      total_opportunities: opportunities.length,
      confirmed_partnerships: stageCounts.partner_confirmed || 0,
      stage_breakdown: stageCounts,
      proposed_value_inr: totalProposed,
      confirmed_value_inr: totalConfirmed,
      deals_gap: activeTarget.confirmed_partnerships_goal - (stageCounts.partner_confirmed || 0),
    },
    campaigns: campaignMetrics,
    opportunities,
    activations,
  };
}

export function simulateBudgetReallocation({ fromId = 'C02', toId = 'C04', amountInr = 40000 }) {
  const analytics = computeAttendeeAnalytics();
  const fromCamp = analytics.campaigns.find((c) => c.campaign_id === fromId);
  const toCamp = analytics.campaigns.find((c) => c.campaign_id === toId);
  if (!fromCamp || !toCamp || fromCamp.cpa <= 0 || toCamp.cpa <= 0) {
    return { error: 'Both campaigns must have valid positive CPA for reallocation simulation.' };
  }
  const shift = Math.max(0, Math.min(Number(amountInr), fromCamp.spend_inr));
  // Conservative diminishing returns factor (0.85) on incremental scale-up
  const visitorsLost = Math.round(shift / fromCamp.cpa);
  const visitorsGained = Math.round((shift / toCamp.cpa) * 0.85);
  const netVisitorDelta = visitorsGained - visitorsLost;
  const projectedTotalVisitors = analytics.summary.verified_external_visitors + netVisitorDelta;

  return {
    fromCampaign: fromCamp.campaign_name,
    toCampaign: toCamp.campaign_name,
    shifted_inr: shift,
    from_cpa: Math.round(fromCamp.cpa),
    to_cpa: Math.round(toCamp.cpa),
    diminishing_returns_factor: 0.85,
    visitors_lost_estimate: visitorsLost,
    visitors_gained_estimate: visitorsGained,
    net_visitor_delta: netVisitorDelta,
    current_total_visitors: analytics.summary.verified_external_visitors,
    projected_total_visitors: projectedTotalVisitors,
    goal: analytics.target.unique_external_visitors_goal,
    closes_gap: projectedTotalVisitors >= analytics.target.unique_external_visitors_goal,
    assumption_note: 'Assumes linear marginal CPA on source channel and 15% diminishing-returns discount on scaled destination channel.',
  };
}

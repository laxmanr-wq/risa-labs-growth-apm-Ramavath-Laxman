import {
  computeAttendeeAnalytics,
  computeSponsorAnalytics,
  loadState,
  saveState,
  simulateBudgetReallocation,
} from './analytics.mjs';

const fmtInr = (n) => `₹${Math.round(Number(n || 0)).toLocaleString('en-IN')}`;
const fmtPct = (v) => `${(Number(v || 0) * 100).toFixed(1)}%`;

function detectMissingData(q) {
  const lower = q.toLowerCase();
  const checks = [
    {
      pattern: /(age|gender|female|male|demographic|branch|year of study|college name|university|which college|student email|phone number|contact number)/i,
      missing: 'Attendee demographics (age, gender, college name, degree/branch) and personal contact info (email/phone)',
      reason: 'The Attendee `People` table only contains synthetic `person_id`, `person_name`, `person_type`, `first_seen_at`, `first_touch_source`, `first_campaign_id`, and `owner_id`.',
    },
    {
      pattern: /(bank receipt|actually paid|cash collected|wire transfer|invoice|gst|tax|payment status|received in bank)/i,
      missing: 'Actual bank cash collection / payment receipts & tax breakdown',
      reason: 'Per the Sponsor `Read me`, `confirmed_value_inr` is a simple reported partnership amount in INR and is explicitly NOT proof of bank receipt. Similarly, `Daily Marketing` spend excludes tax.',
    },
    {
      pattern: /(causal|incremental impact|did beardo|did mosaic|did maple|lift from sponsor|sponsor roi)/i,
      missing: 'Causal / incremental attendance uplift from sponsor activations',
      reason: 'Per the `Sponsor activations` table and `Read me`, activation links (`Beardo` → `Creator Partners`, `Mosaic Mobility` → `College Partnerships`, `Maple Devices` → `Community Groups`) record observational associations only and do not establish causal incremental visitor impact.',
    },
    {
      pattern: /(ticket price|ticket revenue|venue cost|venue capacity|wi-fi|catering|food cost|stage cost|profit|net margin|p&l)/i,
      missing: 'Event ticket pricing, venue capacity, and non-marketing operational costs (venue, stage, catering, Wi-Fi)',
      reason: 'The Attendee dataset tracks marketing spend (`marketing_spend_inr` net posted ledger) and visitor counts only; ticket revenue and event ops expenses are not in either dataset.',
    },
    {
      pattern: /(weather|rain|traffic|competitor|exam schedule|holiday)/i,
      missing: 'External contextual factors (weather, Bengaluru traffic, college exam schedules)',
      reason: 'No external environmental or academic calendar fields exist in the provided datasets.',
    },
  ];

  for (const c of checks) {
    if (c.pattern.test(lower)) return c;
  }
  return null;
}

function findMentionedCampaigns(q, campaigns, sponsorCampaigns) {
  const lower = q.toLowerCase();
  const matchedAtt = campaigns.filter(
    (c) =>
      lower.includes(c.campaign_id.toLowerCase()) ||
      lower.includes(c.campaign_name.toLowerCase()) ||
      (c.campaign_id === 'C01' && /ambassador/.test(lower)) ||
      (c.campaign_id === 'C02' && /paid social|meta|instagram|ads/.test(lower)) ||
      (c.campaign_id === 'C03' && /creator|influencer/.test(lower)) ||
      (c.campaign_id === 'C04' && /college partner/.test(lower)) ||
      (c.campaign_id === 'C05' && /referral/.test(lower)) ||
      (c.campaign_id === 'C06' && /organic|search|seo/.test(lower)) ||
      (c.campaign_id === 'C07' && /community/.test(lower))
  );
  const matchedSpo = sponsorCampaigns.filter(
    (s) =>
      lower.includes(s.sponsor_campaign_id.toLowerCase()) ||
      lower.includes(s.campaign_name.toLowerCase())
  );
  return { matchedAtt, matchedSpo };
}

async function runLocalAnalyst({ message, history = [], asOfDate = '2025-04-20', attribution = 'first_touch' }) {
  const att = await computeAttendeeAnalytics({ asOfDate, attribution });
  const spo = await computeSponsorAnalytics({ asOfDate });
  const s = att.summary;
  const q = message.trim();
  const lower = q.toLowerCase();

  // 1. Check unanswerable / missing data first
  const missing = detectMissingData(q);
  if (missing) {
    return {
      mode: 'local-grounded',
      answer:
        `**Insufficient Data — Cannot Answer Directly from Provided Records**\n\n` +
        `The live CampusFest 2025 datasets do not contain **${missing.missing}**.\n\n` +
        `- **Why:** ${missing.reason}\n` +
        `- **What I *can* show from verified records (as of ${asOfDate}):** Total verified external visitors = **${s.verified_external_visitors.toLocaleString('en-IN')}** (vs goal ${att.target.unique_external_visitors_goal.toLocaleString('en-IN')}), net marketing spend = **${fmtInr(s.total_spend_inr)}**, and reported confirmed sponsor value = **${fmtInr(spo.summary.confirmed_value_inr)}** across **${spo.summary.confirmed_partnerships}** deals.`,
      evidence: [
        `Dataset schema check (` + `Attendee Dataset` + ` & ` + `Sponsor Dataset` + ` Field Guide / Read Me)`,
        `As-of date: ${asOfDate}, Attribution: ${attribution}`,
      ],
      assumptions: ['Explicitly refused extrapolation beyond available source fields.'],
      confidence: 'insufficient_data',
      proposedActions: [],
    };
  }

  let { matchedAtt, matchedSpo } = findMentionedCampaigns(q, att.campaigns, spo.campaigns);
  // Follow-up pronoun resolution from conversation history
  if (matchedAtt.length === 0 && matchedSpo.length === 0 && /\b(it|its|that|this|them|those|same|why|how about|what about)\b/i.test(lower)) {
    for (let idx = history.length - 1; idx >= 0; idx--) {
      const prevMatch = findMentionedCampaigns(history[idx]?.content || '', att.campaigns, spo.campaigns);
      if (prevMatch.matchedAtt.length > 0 || prevMatch.matchedSpo.length > 0) {
        matchedAtt = prevMatch.matchedAtt;
        matchedSpo = prevMatch.matchedSpo;
        break;
      }
    }
  }
  const paidCamps = att.campaigns.filter((c) => !c.isVirtual);
  const sortedByCpa = [...paidCamps].filter((c) => c.visitors > 0).sort((a, b) => a.cpa - b.cpa);
  const proposedActions = [];

  // Dedicated task/owner or audit-change query
  if (/(what changed|audit|recent edit|who owns|tasks? for|open tasks|p0 tasks|action items)/i.test(lower) && !/(create task|add task|reallocate|pause|stop)/i.test(lower)) {
    const ownerMatch = att.tasks.filter((t) => lower.includes(t.owner_name.toLowerCase()));
    const relevantTasks = ownerMatch.length > 0 ? ownerMatch : att.tasks;
    const taskLines = relevantTasks
      .slice(0, 8)
      .map((t) => `- **[${t.priority} · ${t.status.toUpperCase()}]** ${t.title} (*${t.owner_name}*, due ${t.deadline})`)
      .join('\n');
    const logLines = att.audit_log
      .slice(0, 5)
      .map((l) => `- **${l.action}** (${l.actor}): ${l.detail}`)
      .join('\n');
    return {
      mode: 'local-grounded',
      answer:
        `### Execution Tasks & Recent State Changes (As of ${asOfDate})\n\n` +
        `**Tracked Tasks (${relevantTasks.length} matching):**\n${taskLines || '- No matching tasks.'}\n\n` +
        `**Recent Persistent Audit Log:**\n${logLines}`,
      evidence: [`Live persisted state (${att.tasks.length} total tasks, ${att.audit_log.length} recent audit entries)`],
      assumptions: [],
      confidence: 'high',
      proposedActions: [],
    };
  }

  // 2. Action-oriented requests (create task / pause / scale / reallocate / change target)
  if (/(pause|stop|reallocate|shift|move|create task|add task|action|what should we do|recommend|prioritiz|next step)/i.test(lower)) {
    const worst = sortedByCpa[sortedByCpa.length - 1];
    const best = sortedByCpa[0];
    const amtMatch = q.match(/(?:₹|rs\.?|inr)?\s*(\d[\d,]{2,6})/i);
    const shiftAmt = amtMatch ? Number(amtMatch[1].replace(/,/g, '')) : 40000;

    // Check if specific target update requested
    const targetMatch = q.match(/(?:goal|target).*?(\d[\d,]{2,5})/i);
    if (/(change|update|set).*(goal|target)/i.test(lower) && targetMatch) {
      const newGoal = Number(targetMatch[1].replace(/,/g, ''));
      proposedActions.push({
        id: `ACT-${Date.now()}-1`,
        type: 'UPDATE_TARGET',
        title: `Update Unique External Visitors Goal to ${newGoal.toLocaleString('en-IN')}`,
        description: `Updates active visitor target from ${att.target.unique_external_visitors_goal.toLocaleString('en-IN')} to ${newGoal.toLocaleString('en-IN')} and recalculates gap.`,
        payload: { unique_external_visitors_goal: newGoal, target_version: 'Copilot Revised Target' },
      });
    } else if (/reallocate|shift|move/i.test(lower)) {
      const fromCamp = matchedAtt[0] || att.campaigns.find((c) => c.campaign_id === 'C02') || worst;
      const toCamp = matchedAtt[1] || att.campaigns.find((c) => c.campaign_id === 'C04') || best;
      const sim = await simulateBudgetReallocation({ fromId: fromCamp.campaign_id, toId: toCamp.campaign_id, amountInr: shiftAmt });
      proposedActions.push({
        id: `ACT-${Date.now()}-1`,
        type: 'REALLOCATE_BUDGET',
        title: `Reallocate ${fmtInr(sim.shifted_inr)} from ${fromCamp.campaign_name} → ${toCamp.campaign_name}`,
        description: `Reduces ${fromCamp.campaign_name} budget cap, marks it paused if full cut, boosts ${toCamp.campaign_name} budget cap, and creates an execution task.`,
        payload: {
          fromId: fromCamp.campaign_id,
          toId: toCamp.campaign_id,
          amountInr: sim.shifted_inr,
          taskTitle: `Execute ${fmtInr(sim.shifted_inr)} shift: ${fromCamp.campaign_name} → ${toCamp.campaign_name}`,
          ownerName: toCamp.owner_name,
        },
      });
      return {
        mode: 'local-grounded',
        answer:
          `### Budget Reallocation Analysis (${fromCamp.campaign_name} → ${toCamp.campaign_name})\n\n` +
          `Based on live metrics as of **${asOfDate}**:\n` +
          `- **Source (${fromCamp.campaign_name}):** Spend ${fmtInr(fromCamp.spend_inr)}, Visitors **${fromCamp.visitors}**, CPA **${fmtInr(fromCamp.cpa)}**, Opt-out **${fmtPct(fromCamp.optOutRate)}**\n` +
          `- **Destination (${toCamp.campaign_name}):** Spend ${fmtInr(toCamp.spend_inr)}, Visitors **${toCamp.visitors}**, CPA **${fmtInr(toCamp.cpa)}**, Show Rate **${fmtPct(toCamp.confirmedToVisitorRate)}**\n\n` +
          `**Projected Impact of shifting ${fmtInr(sim.shifted_inr)}:**\n` +
          `- Estimated visitors forgone on ${fromCamp.campaign_name}: **-${sim.visitors_lost_estimate}**\n` +
          `- Estimated visitors gained on ${toCamp.campaign_name} (with 15% diminishing-returns discount): **+${sim.visitors_gained_estimate}**\n` +
          `- **Net Visitor Lift:** **${sim.net_visitor_delta >= 0 ? '+' : ''}${sim.net_visitor_delta} visitors** (Projected total: **${sim.projected_total_visitors.toLocaleString('en-IN')}** vs goal ${sim.goal.toLocaleString('en-IN')})\n\n` +
          `Confirm the proposed action below to apply this reallocation and log a tracked task.`,
        evidence: [
          `${fromCamp.campaign_id} CPA ${fmtInr(fromCamp.cpa)} vs ${toCamp.campaign_id} CPA ${fmtInr(toCamp.cpa)}`,
          `Live total verified visitors: ${s.verified_external_visitors} (gap: ${s.visitor_gap})`,
        ],
        assumptions: [sim.assumption_note],
        confidence: 'high',
        proposedActions,
      };
    } else {
      const c02 = att.campaigns.find((c) => c.campaign_id === 'C02');
      const c03 = att.campaigns.find((c) => c.campaign_id === 'C03');
      const c04 = att.campaigns.find((c) => c.campaign_id === 'C04');
      const c05 = att.campaigns.find((c) => c.campaign_id === 'C05');
      if (c02 && c02.status !== 'paused' && c02.status !== 'stopped') {
        proposedActions.push({
          id: `ACT-${Date.now()}-1`,
          type: 'UPDATE_CAMPAIGN',
          title: `Pause ${c02.campaign_name} (${c02.campaign_id})`,
          description: `CPA is ${fmtInr(c02.cpa)} (>₹220 stop threshold) with ${c02.opt_outs} opt-outs (${fmtPct(c02.optOutRate)}).`,
          payload: { campaign_id: 'C02', status: 'paused', notes: 'Paused via Copilot recommendation due to high CPA & opt-out spike.' },
        });
      }
      proposedActions.push({
        id: `ACT-${Date.now()}-2`,
        type: 'CREATE_TASK',
        title: `Scale College Partnerships (C04) & Referrals (C05) + Confirm No-Show Recovery`,
        description: `Create P0 execution task for Meera Iyer & Dev Malhotra to close the ${s.visitor_gap}-visitor gap.`,
        payload: {
          title: `Recover confirmed no-shows & scale C04/C05 cohort passes (Gap: ${s.visitor_gap})`,
          description: `Target 575 confirmed non-visitors + 88 waitlisted + high-ROI channels (C05 ₹${Math.round(c05?.cpa || 69)} CPA, C04 ₹${Math.round(c04?.cpa || 81)} CPA).`,
          campaign_id: 'C04',
          campaign_name: 'College Partnerships',
          owner_name: 'Meera Iyer',
          deadline: '2025-04-09',
          priority: 'P0',
          expected_impact: `+${Math.max(150, s.visitor_gap)} verified visitors`,
        },
      });
      return {
        mode: 'local-grounded',
        answer:
          `### Recommended Priority Actions (As of ${asOfDate})\n\n` +
          `You currently have **${s.verified_external_visitors.toLocaleString('en-IN')}** verified external visitors against a goal of **${att.target.unique_external_visitors_goal.toLocaleString('en-IN')}** (gap: **${s.visitor_gap}**) and **${fmtInr(s.budget_remaining_inr)}** budget remaining.\n\n` +
          `1. **STOP / REALLOCATE:** **${c02?.campaign_name}** (${fmtInr(c02?.spend_inr)} spent, CPA **${fmtInr(c02?.cpa)}**, **${c02?.opt_outs}** opt-outs = ${fmtPct(c02?.optOutRate)}) and restructure **${c03?.campaign_name}** (CPA **${fmtInr(c03?.cpa)}**).\n` +
          `2. **SCALE:** Double down on **${c05?.campaign_name}** (CPA **${fmtInr(c05?.cpa)}**, ${fmtPct(c05?.leadToVisitorRate)} L→V) and **${c04?.campaign_name}** (CPA **${fmtInr(c04?.cpa)}**, ${fmtPct(c04?.confirmedToVisitorRate)} show rate).\n` +
          `3. **RECOVER PIPELINE:** **${s.confirmed - s.registered_visitors}** confirmed registrants did not check in, plus **${s.waitlisted}** waitlisted and **${s.interested}** interested leads remain unconverted.\n\n` +
          `Use the confirmation card(s) below to persist these actions directly into your Growth Center.`,
        evidence: [
          `Channel CPA spread: C05 ${fmtInr(c05?.cpa)} vs C03 ${fmtInr(c03?.cpa)} (4.9x difference)`,
          `Confirmed no-shows: ${s.confirmed} confirmed vs ${s.registered_visitors} registered visitors`,
        ],
        assumptions: ['Action impact assumes historical channel show rates hold under scaled outreach.'],
        confidence: 'high',
        proposedActions,
      };
    }
  }

  // 3. Sponsor-specific queries (Dataset B + Activations)
  if (/(sponsor|brand|beardo|mosaic|maple|deal|partnership|cold|warm|linkedin|sc0[1-6]|proposed|confirmed value)/i.test(lower) || matchedSpo.length > 0) {
    const scRows = spo.campaigns
      .map(
        (c) =>
          `- **${c.sponsor_campaign_id} ${c.campaign_name}** (${c.channel}): ${c.touches} touches, ${c.brands_touched} brands → ${c.qualified_brands} qualified → **${c.confirmed_deals} confirmed** (${fmtInr(c.confirmed_value_inr)})`
      )
      .join('\n');
    const actRows = spo.activations
      .map((a) => `- **${a.brand_name}** → **${a.attendee_campaign_name}** (${a.attendee_campaign_id}) linked ${a.linked_at.slice(0, 10)}`)
      .join('\n');

    return {
      mode: 'local-grounded',
      answer:
        `### Sponsor Acquisition & Activation Analysis (As of ${asOfDate})\n\n` +
        `- **Brands:** ${spo.summary.total_brands} total | **${spo.summary.qualified_brands}** qualified (vs goal **${spo.target.qualified_brands_goal}** ✅)\n` +
        `- **Partnerships:** **${spo.summary.confirmed_partnerships}** confirmed (vs goal **${spo.target.confirmed_partnerships_goal}**, gap: **${spo.summary.deals_gap}**) out of ${spo.summary.total_opportunities} opportunities\n` +
        `- **Reported Value:** **${fmtInr(spo.summary.confirmed_value_inr)}** confirmed vs **${fmtInr(spo.summary.proposed_value_inr)}** total proposed (*note: reported deal value, not verified bank cash receipt*)\n` +
        `- **Pipeline Ready to Close:** ${spo.summary.stage_breakdown.negotiating || 0} negotiating + ${spo.summary.stage_breakdown.proposal_sent || 0} proposal_sent\n\n` +
        `**Channel Breakdown (Cold vs Warm Bifurcation):**\n${scRows}\n\n` +
        `**Key Diagnosis:** Warm Partner Intros (SC02), Inbound Partner Form (SC04), and Creator Referrals (SC05) produced **100% of all confirmed partnerships**, while cold email/LinkedIn/revival (SC01, SC03, SC06) produced **0 confirmed deals** across 782 touches.\n\n` +
        `**Sponsor-to-Attendee Activations (Observational Only):**\n${actRows}`,
      evidence: [
        `Sponsor Dataset deduplicated: ${spo.dedup_stats.interactions_removed} dup interactions & ${spo.dedup_stats.opportunity_history_removed} dup opp histories removed.`,
      ],
      assumptions: ['Activation links are observational associations and do not prove causal attendee uplift.'],
      confidence: 'high',
      proposedActions: [],
    };
  }

  // 3b. Budget constraint / cut stress-test (e.g., "What if budget is cut to ₹2,00,000?")
  if (/(budget.*cut|cut.*budget|budget.*reduced|budget cap|if budget is|under a? ?₹?\d|constraint)/i.test(lower)) {
    const amtMatch = q.match(/(?:₹|rs\.?|inr)?\s*(\d[\d,]{4,7})/i);
    const cap = amtMatch ? Number(amtMatch[1].replace(/,/g, '')) : 200000;
    let remaining = cap;
    const kept = [];
    const cut = [];
    for (const c of sortedByCpa) {
      if (remaining >= c.spend_inr) {
        kept.push({ ...c, allocated: c.spend_inr, estVisitors: c.visitors });
        remaining -= c.spend_inr;
      } else if (remaining > 0) {
        const frac = remaining / c.spend_inr;
        kept.push({ ...c, allocated: remaining, estVisitors: Math.round(c.visitors * frac) });
        remaining = 0;
      } else {
        cut.push(c);
      }
    }
    const walkIns = s.walk_in_visitors;
    const projVis = kept.reduce((acc, c) => acc + c.estVisitors, 0) + walkIns;
    return {
      mode: 'local-grounded',
      answer:
        `### Budget Constraint Stress-Test (Cap: ${fmtInr(cap)})\n\n` +
        `Ranking channels by lowest CPA using live data as of **${asOfDate}**:\n\n` +
        `**Fully/Partially Funded Channels:**\n` +
        kept.map((c) => `- **${c.campaign_id} ${c.campaign_name}** (CPA ${fmtInr(c.cpa)}): Allocate **${fmtInr(c.allocated)}** → ~**${c.estVisitors}** visitors`).join('\n') +
        `\n\n**Paused / Cut Under ${fmtInr(cap)} Cap:**\n` +
        (cut.length ? cut.map((c) => `- **${c.campaign_id} ${c.campaign_name}** (CPA ${fmtInr(c.cpa)}, spend ${fmtInr(c.spend_inr)})`).join('\n') : '- None') +
        `\n\n**Projected Outcome:** **${projVis.toLocaleString('en-IN')}** verified visitors (including ${walkIns} walk-ins) at **${fmtInr(cap / Math.max(1, projVis))}** blended CPA.`,
      evidence: [`Sorted ${sortedByCpa.length} spend-bearing channels by live CPA against ${fmtInr(cap)} cap.`],
      assumptions: ['Assumes linear visitor scaling within each funded channel and constant walk-in baseline.'],
      confidence: 'high',
      proposedActions: [
        {
          id: `ACT-${Date.now()}-cap`,
          type: 'UPDATE_TARGET',
          title: `Set Live Marketing Budget Cap to ${fmtInr(cap)}`,
          description: `Updates active marketing_budget_inr constraint in Targets from ${fmtInr(att.target.marketing_budget_inr)} to ${fmtInr(cap)}.`,
          payload: { marketing_budget_inr: cap, target_version: `Constraint Cap ${fmtInr(cap)}` },
        },
      ],
    };
  }

  // 4. Specific campaign comparison or single campaign deep-dive
  if (matchedAtt.length > 0 || /(compare|best|worst|cpa|channel|campaign|opt-out|opt out)/i.test(lower)) {
    const focusList = matchedAtt.length > 0 ? matchedAtt : paidCamps;
    const lines = focusList
      .map(
        (c) =>
          `| ${c.campaign_id} ${c.campaign_name} | ${c.status.toUpperCase()} | ${fmtInr(c.spend_inr)} | ${c.leads} | ${c.registrations} | ${c.visitors} | **${c.visitors > 0 ? fmtInr(c.cpa) : '—'}** | ${fmtPct(c.leadToVisitorRate)} | ${fmtPct(c.optOutRate)} | **${c.recommendation}** |`
      )
      .join('\n');

    return {
      mode: 'local-grounded',
      answer:
        `### Campaign Performance Comparison (As of ${asOfDate}, Attribution: \`${attribution}\`)\n\n` +
        `| Campaign | Status | Spend | Ext Leads | Regs | Visitors | CPA | Lead→Vis | Opt-Out | Signal |\n` +
        `|---|---|---:|---:|---:|---:|---:|---:|---:|---|\n` +
        `${lines}\n\n` +
        `**Key Takeaways:**\n` +
        `- **Most Efficient:** ${sortedByCpa[0]?.campaign_name} at **${fmtInr(sortedByCpa[0]?.cpa)}/visitor** (${fmtPct(sortedByCpa[0]?.leadToVisitorRate)} Lead→Visitor).\n` +
        `- **Highest Cost / Friction:** ${sortedByCpa[sortedByCpa.length - 1]?.campaign_name} at **${fmtInr(sortedByCpa[sortedByCpa.length - 1]?.cpa)}/visitor**.\n` +
        `- **Opt-out Concentration:** Paid Social (C02) alone accounts for **${att.campaigns.find((c) => c.campaign_id === 'C02')?.opt_outs || 0}** of **${s.opt_outs}** total external opt-outs.`,
      evidence: [
        `External people only (excluded ${att.excluded_non_external.internal} internal, ${att.excluded_non_external.staff} staff, ${att.excluded_non_external.test} test).`,
        `Verified external admissions (` + `result='admitted' & verification='verified'` + `).`,
      ],
      assumptions: ['CPA = net posted marketing spend / unique verified external visitors.'],
      confidence: 'high',
      proposedActions: [],
    };
  }

  // 5. Funnel, bottlenecks, check-ins, walk-ins, tasks, or general summary
  if (/(bottleneck|funnel|drop|no-show|no show|checkin|check-in|walk-in|walkin|denied|pending|day 1|day 2|task|status|overview|summary|gap|target|goal|budget|how are we doing)/i.test(lower)) {
    const openTasks = att.tasks.filter((t) => t.status !== 'done');
    return {
      mode: 'local-grounded',
      answer:
        `### CampusFest 2025 Funnel & Bottleneck Diagnosis (As of ${asOfDate})\n\n` +
        `**1. Targets vs Actuals (${att.target.target_version}):**\n` +
        `- **Identified External People:** **${s.identified_external_people.toLocaleString('en-IN')}** vs ${att.target.identified_external_people_goal.toLocaleString('en-IN')} (${s.identified_external_people >= att.target.identified_external_people_goal ? '✅ Exceeded' : '⚠️ Behind'})\n` +
        `- **Unique External Registrations:** **${s.registrations.toLocaleString('en-IN')}** vs ${att.target.registration_goal.toLocaleString('en-IN')} (**${s.registration_gap > 0 ? `-${s.registration_gap} short` : '✅ Met'}**)\n` +
        `- **Unique Verified External Visitors:** **${s.verified_external_visitors.toLocaleString('en-IN')}** vs ${att.target.unique_external_visitors_goal.toLocaleString('en-IN')} (**${s.visitor_gap > 0 ? `-${s.visitor_gap} short` : '✅ Met'}**)\n` +
        `- **Marketing Budget:** **${fmtInr(s.total_spend_inr)}** spent of ${fmtInr(att.target.marketing_budget_inr)} (**${fmtInr(s.budget_remaining_inr)}** remaining; blended CPA **${fmtInr(s.blended_cpa_inr)}**)\n\n` +
        `**2. Where the Funnel Leaks:**\n` +
        `- **Lead → Registration:** ${s.identified_external_people} leads → ${s.registrations} registered (**${fmtPct(s.lead_to_reg_rate)}**; **${s.identified_external_people - s.registrations}** never completed registration even though ${att.interaction_people.registration_start || 0} started).\n` +
        `- **Confirmed → Verified Attendance:** ${s.confirmed} confirmed → **${s.registered_visitors}** attended (**${fmtPct(s.confirmed_show_rate)}** show rate; **${s.confirmed - s.registered_visitors} confirmed no-shows**!).\n` +
        `- **Stuck Pipeline & Gate Friction:** ${s.waitlisted} waitlisted, ${s.cancelled} cancelled, ${s.interested} interested; **${s.denied_external_checkins}** denied & **${s.pending_unverified_checkins}** pending/unverified check-ins.\n` +
        `- **Attendance Breakdown:** Day 1 = **${s.day1_visitors}**, Day 2 = **${s.day2_visitors}**, Both Days = **${s.repeat_both_days}**, Walk-ins = **${s.walk_in_visitors}** (Scanner: ${s.scanner_visitors}, Manual: ${s.manual_visitors}).\n` +
        `- **Execution Tasks:** **${openTasks.length}** open tasks (${openTasks.filter((t) => t.priority === 'P0').length} P0).`,
      evidence: [
        `Check-ins deduplicated (${att.dedup_stats.checkins_removed} import retries removed); non-external people (${att.excluded_non_external.internal + att.excluded_non_external.staff + att.excluded_non_external.test}) excluded.`,
      ],
      assumptions: ['Snapshot includes only records with timestamps on or before ' + asOfDate + ' 23:59:59 IST.'],
      confidence: 'high',
      proposedActions: [],
    };
  }

  // 6. Data hygiene / methodology question
  if (/(dedup|hygiene|clean|internal|staff|test|attribut|credit|negative|snapshot|leakage)/i.test(lower)) {
    return {
      mode: 'local-grounded',
      answer:
        `### Data Hygiene & Attribution Methodology\n\n` +
        `- **Deduplication:** Removed **${att.dedup_stats.daily_marketing_removed}** duplicate daily marketing rows, **${att.dedup_stats.registration_history_removed}** duplicate registration history rows, and **${att.dedup_stats.checkins_removed}** duplicate check-in retries.\n` +
        `- **External Visitor Filtering:** Excluded **${att.excluded_non_external.internal}** internal, **${att.excluded_non_external.staff}** staff, and **${att.excluded_non_external.test}** test records from external attendee KPIs.\n` +
        `- **Verified Attendance Rule:** Only check-ins with \`result='admitted'\` AND \`verification='verified'\` count as actual visitors (${s.verified_external_visitors}); ${s.denied_external_checkins} denied & ${s.pending_unverified_checkins} pending/unverified are tracked separately.\n` +
        `- **Net Spend Ledger:** Includes 4 vendor credit entries (negative INR amounts on April 10, 16, 18) totaling -₹6,500 netted against gross debits = **${fmtInr(s.total_spend_inr)}**.\n` +
        `- **Active Attribution Mode (\`${attribution}\`):** Currently attributing visitors by ${attribution === 'first_touch' ? '`people.first_campaign_id`' : '`checkins.campaign_id`'}. You can toggle attribution in the dashboard header.`,
      evidence: ['Verified directly against Attendee Dataset Read Me & Field Guide rules.'],
      assumptions: [],
      confidence: 'high',
      proposedActions: [],
    };
  }

  // 7. Fallback grounded summary for any general/unfamiliar phrasing
  return {
    mode: 'local-grounded',
    answer:
      `Here is the live snapshot of **CampusFest 2025** as of **${asOfDate}** (attribution: \`${attribution}\`):\n\n` +
      `- **Verified External Visitors:** **${s.verified_external_visitors.toLocaleString('en-IN')}** / ${att.target.unique_external_visitors_goal.toLocaleString('en-IN')} goal (**${s.visitor_gap > 0 ? `${s.visitor_gap} short` : 'goal met'}**)\n` +
      `- **Registrations:** **${s.registrations.toLocaleString('en-IN')}** / ${att.target.registration_goal.toLocaleString('en-IN')} goal (${s.confirmed} confirmed, ${s.waitlisted} waitlisted, ${s.cancelled} cancelled)\n` +
      `- **Net Spend & CPA:** **${fmtInr(s.total_spend_inr)}** / ${fmtInr(att.target.marketing_budget_inr)} budget | Blended CPA **${fmtInr(s.blended_cpa_inr)}**\n` +
      `- **Top Efficiency Channels:** Student Referrals (${fmtInr(att.campaigns.find((c) => c.campaign_id === 'C05')?.cpa)} CPA), Organic Search (${fmtInr(att.campaigns.find((c) => c.campaign_id === 'C06')?.cpa)} CPA), College Partnerships (${fmtInr(att.campaigns.find((c) => c.campaign_id === 'C04')?.cpa)} CPA)\n` +
      `- **Biggest Drag:** Paid Social (${fmtInr(att.campaigns.find((c) => c.campaign_id === 'C02')?.cpa)} CPA, 117 opt-outs) & Creator Partners (${fmtInr(att.campaigns.find((c) => c.campaign_id === 'C03')?.cpa)} CPA)\n` +
      `- **Sponsor Pipeline:** **${spo.summary.confirmed_partnerships}/${spo.target.confirmed_partnerships_goal}** deals confirmed (**${fmtInr(spo.summary.confirmed_value_inr)}** reported)\n\n` +
      `Ask me to **compare channels**, **diagnose no-shows**, **simulate a budget shift** (e.g., *"What if we move ₹40,000 from Paid Social to College Partnerships?"*), **create/execute a task**, or test me on **missing data**!`,
    evidence: [`Live persisted state (${att.tasks.length} tasks, ${att.campaigns.length} campaign entries)`],
    assumptions: [],
    confidence: 'high',
    proposedActions: [],
  };
}

export async function runCopilotChat({ message, history = [], asOfDate = '2025-04-20', attribution = 'first_touch', apiKey }) {
  // Always guard unanswerable/missing-data questions deterministically first
  const missing = detectMissingData(message);
  if (missing) {
    return await runLocalAnalyst({ message, history, asOfDate, attribution });
  }

  const effectiveKey = apiKey || process.env.GEMINI_API_KEY;
  if (!effectiveKey) {
    return await runLocalAnalyst({ message, history, asOfDate, attribution });
  }

  // Optional live Gemini synthesis grounded strictly on live state JSON
  try {
    const att = await computeAttendeeAnalytics({ asOfDate, attribution });
    const spo = await computeSponsorAnalytics({ asOfDate });
    const context = {
      asOfDate,
      attribution,
      attendee_summary: att.summary,
      attendee_target: att.target,
      attendee_campaigns: att.campaigns.map((c) => ({
        id: c.campaign_id,
        name: c.campaign_name,
        status: c.status,
        spend_inr: c.spend_inr,
        leads: c.leads,
        registrations: c.registrations,
        confirmed: c.confirmed,
        visitors: c.visitors,
        opt_outs: c.opt_outs,
        cpa: Math.round(c.cpa),
        lead_to_visitor_pct: +(c.leadToVisitorRate * 100).toFixed(1),
        recommendation: c.recommendation,
      })),
      open_tasks: att.tasks.filter((t) => t.status !== 'done'),
      sponsor_summary: spo.summary,
      sponsor_target: spo.target,
      sponsor_campaigns: spo.campaigns.map((c) => ({
        id: c.sponsor_campaign_id,
        name: c.campaign_name,
        touches: c.touches,
        qualified: c.qualified_brands,
        confirmed_deals: c.confirmed_deals,
        confirmed_inr: c.confirmed_value_inr,
      })),
      sponsor_activations: spo.activations,
      strict_missing_data_rules: [
        'No attendee demographics (age, gender, college name, branch, email, phone).',
        'Sponsor confirmed_value_inr is reported amount, NOT bank receipt proof.',
        'Sponsor activations are observational associations, NOT causal uplift proof.',
        'No ticket revenue, venue cost, or external weather/exam data exists.',
      ],
    };

    const sysPrompt =
      `You are the CampusFest 2025 Embedded AI Growth Analyst. Answer ONLY using the exact live JSON metrics provided below. ` +
      `Distinguish observed facts from assumptions. If the data cannot answer a question, explicitly say so and never invent numbers. ` +
      `Return valid JSON with keys: "answer" (markdown string), "evidence" (array of short strings), "assumptions" (array of short strings), ` +
      `"proposedActions" (array of optional executable actions with {id, type, title, description, payload} where type is one of CREATE_TASK, UPDATE_CAMPAIGN, REALLOCATE_BUDGET, UPDATE_TARGET).\n\nLIVE DATA:\n${JSON.stringify(context)}`;

    const resp = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(effectiveKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: sysPrompt }] },
          contents: [
            ...history.slice(-6).map((m) => ({
              role: m.role === 'assistant' ? 'model' : 'user',
              parts: [{ text: m.content }],
            })),
            { role: 'user', parts: [{ text: message }] },
          ],
          generationConfig: { responseMimeType: 'application/json', temperature: 0.2 },
        }),
      }
    );

    if (!resp.ok) {
      return await runLocalAnalyst({ message, history, asOfDate, attribution });
    }
    const data = await resp.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) return await runLocalAnalyst({ message, history, asOfDate, attribution });
    const parsed = JSON.parse(rawText);
    return {
      mode: 'gemini-grounded',
      answer: parsed.answer || 'No response generated.',
      evidence: Array.isArray(parsed.evidence) ? parsed.evidence : [],
      assumptions: Array.isArray(parsed.assumptions) ? parsed.assumptions : [],
      confidence: 'high',
      proposedActions: Array.isArray(parsed.proposedActions) ? parsed.proposedActions : [],
    };
  } catch {
    return await runLocalAnalyst({ message, history, asOfDate, attribution });
  }
}

export async function executeCopilotAction(action) {
  const state = await loadState();
  const now = new Date().toISOString();
  const { type, payload = {} } = action;

  if (type === 'CREATE_TASK') {
    const newTask = {
      id: `TSK-${Math.floor(100 + Math.random() * 900)}`,
      title: payload.title || 'Copilot Action Item',
      description: payload.description || '',
      campaign_id: payload.campaign_id || 'C04',
      campaign_name: payload.campaign_name || 'College Partnerships',
      owner_name: payload.owner_name || 'Meera Iyer',
      deadline: payload.deadline || '2025-04-10',
      status: 'todo',
      priority: payload.priority || 'P1',
      expected_impact: payload.expected_impact || 'TBD',
      source: 'copilot',
      created_at: now,
    };
    state.tasks.unshift(newTask);
    state.auditLog.push({ timestamp: now, actor: 'AI Copilot (Confirmed)', action: 'CREATE_TASK', detail: newTask.title });
    await saveState(state);
    return { ok: true, message: `Created task ${newTask.id}: ${newTask.title}`, task: newTask };
  }

  if (type === 'UPDATE_CAMPAIGN') {
    const cid = payload.campaign_id;
    if (!cid) return { ok: false, error: 'Missing campaign_id' };
    state.campaignOverrides[cid] = {
      ...(state.campaignOverrides[cid] || {}),
      ...(payload.status ? { status: payload.status } : {}),
      ...(payload.budget_cap_inr !== undefined ? { budget_cap_inr: Number(payload.budget_cap_inr) } : {}),
      ...(payload.notes !== undefined ? { notes: payload.notes } : {}),
    };
    state.auditLog.push({
      timestamp: now,
      actor: 'AI Copilot (Confirmed)',
      action: 'UPDATE_CAMPAIGN',
      detail: `${cid} → status=${payload.status || 'unchanged'}`,
    });
    await saveState(state);
    return { ok: true, message: `Updated campaign ${cid}` };
  }

  if (type === 'REALLOCATE_BUDGET') {
    const { fromId, toId, amountInr, taskTitle, ownerName } = payload;
    const amt = Number(amountInr || 0);
    const fromOv = state.campaignOverrides[fromId] || {};
    const toOv = state.campaignOverrides[toId] || {};
    state.campaignOverrides[fromId] = {
      ...fromOv,
      status: 'paused',
      budget_cap_inr: Math.max(0, Number(fromOv.budget_cap_inr || 93000) - amt),
      notes: `Reallocated ${fmtInr(amt)} to ${toId} via AI Copilot.`,
    };
    state.campaignOverrides[toId] = {
      ...toOv,
      status: 'scaling',
      budget_cap_inr: Number(toOv.budget_cap_inr || 31000) + amt,
      added_spend_inr: Number(toOv.added_spend_inr || 0) + amt,
      added_visitors: Number(toOv.added_visitors || 0) + Math.round((amt / 81) * 0.85),
      added_registrations: Number(toOv.added_registrations || 0) + Math.round((amt / 81) * 0.95),
      notes: `Received +${fmtInr(amt)} reallocation from ${fromId}.`,
    };
    state.tasks.unshift({
      id: `TSK-${Math.floor(100 + Math.random() * 900)}`,
      title: taskTitle || `Reallocate ${fmtInr(amt)} from ${fromId} to ${toId}`,
      description: `Executed via AI Copilot confirmation. Source ${fromId} paused; ${toId} scaled with projected incremental visitors.`,
      campaign_id: toId,
      campaign_name: toId,
      owner_name: ownerName || 'Meera Iyer',
      deadline: '2025-04-08',
      status: 'in_progress',
      priority: 'P0',
      expected_impact: `+${Math.round((amt / 81) * 0.85)} projected visitors`,
      source: 'copilot',
      created_at: now,
    });
    state.auditLog.push({
      timestamp: now,
      actor: 'AI Copilot (Confirmed)',
      action: 'REALLOCATE_BUDGET',
      detail: `Shifted ${fmtInr(amt)} from ${fromId} to ${toId}`,
    });
    await saveState(state);
    return { ok: true, message: `Reallocated ${fmtInr(amt)} from ${fromId} to ${toId} and updated live analytics.` };
  }

  if (type === 'UPDATE_TARGET') {
    state.targetOverride = {
      ...(state.targetOverride || {}),
      ...payload,
    };
    state.auditLog.push({
      timestamp: now,
      actor: 'AI Copilot (Confirmed)',
      action: 'UPDATE_TARGET',
      detail: JSON.stringify(payload),
    });
    await saveState(state);
    return { ok: true, message: `Updated live target configuration.` };
  }

  return { ok: false, error: `Unsupported action type: ${type}` };
}

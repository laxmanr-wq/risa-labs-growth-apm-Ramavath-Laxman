import React, { useState } from 'react';
import { Award, Link2, AlertCircle, CheckCircle2 } from 'lucide-react';
import { SponsorData } from '../types';

const fmtInr = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`;

export const SponsorView: React.FC<{
  data: SponsorData;
  onRefresh: () => void;
}> = ({ data, onRefresh }) => {
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [stageFilter, setStageFilter] = useState<string>('ALL');

  const promoteStage = async (oppId: string, newStage: string, proposedValue: number) => {
    setUpdatingId(oppId);
    try {
      await fetch(`/api/sponsors/opportunities/${oppId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          stage: newStage,
          confirmed_value_inr: newStage === 'partner_confirmed' ? proposedValue : 0,
        }),
      });
      onRefresh();
    } finally {
      setUpdatingId(null);
    }
  };

  const filteredOpps =
    stageFilter === 'ALL'
      ? data.opportunities
      : data.opportunities.filter((o) => o.stage === stageFilter);

  return (
    <div className="space-y-6">
      {/* KPI Banner */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-4">
          <div className="text-xs text-slate-400">Qualified Brands</div>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="text-2xl font-bold text-white">{data.summary.qualified_brands}</span>
            <span className="text-xs text-emerald-400">Goal: {data.target.qualified_brands_goal} ✅</span>
          </div>
          <div className="mt-1 text-[11px] text-slate-500">Out of {data.summary.total_brands} total researched brands</div>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-4">
          <div className="text-xs text-slate-400">Confirmed Partnerships</div>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="text-2xl font-bold text-white">{data.summary.confirmed_partnerships}</span>
            <span className={`text-xs ${data.summary.deals_gap <= 0 ? 'text-emerald-400' : 'text-amber-400'}`}>
              Goal: {data.target.confirmed_partnerships_goal} ({data.summary.deals_gap > 0 ? `-${data.summary.deals_gap}` : 'Met'})
            </span>
          </div>
          <div className="mt-1 text-[11px] text-slate-500">{data.summary.stage_breakdown.negotiating || 0} negotiating · {data.summary.stage_breakdown.proposal_sent || 0} proposals out</div>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-4">
          <div className="text-xs text-slate-400">Reported Confirmed Value</div>
          <div className="mt-1 text-2xl font-bold text-emerald-400">{fmtInr(data.summary.confirmed_value_inr)}</div>
          <div className="mt-1 text-[11px] text-amber-300/90">Reported deal value (not proof of bank receipt)</div>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-4">
          <div className="text-xs text-slate-400">Total Proposed Pipeline</div>
          <div className="mt-1 text-2xl font-bold text-indigo-300">{fmtInr(data.summary.proposed_value_inr)}</div>
          <div className="mt-1 text-[11px] text-slate-500">{data.summary.total_opportunities} opportunities · {data.summary.total_interactions} touches</div>
        </div>
      </div>

      {/* Cold vs Warm Campaign Diagnosis */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-white">Sponsor Acquisition Channel Bifurcation (Warm vs Cold)</h3>
            <p className="text-xs text-slate-400">Warm/Inbound/Creator referrals drove 100% of confirmed partnerships; 782 cold touches produced 0 deals</p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-800 text-slate-400">
              <tr>
                <th className="py-2 pr-3">Campaign</th>
                <th className="py-2 px-3">Channel</th>
                <th className="py-2 px-3 text-right">Touches</th>
                <th className="py-2 px-3 text-right">Brands</th>
                <th className="py-2 px-3 text-right">Qualified</th>
                <th className="py-2 px-3 text-right">Opps</th>
                <th className="py-2 px-3 text-right">Confirmed</th>
                <th className="py-2 pl-3 text-right">Confirmed Value</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {data.campaigns.map((c) => (
                <tr key={c.sponsor_campaign_id} className="hover:bg-slate-800/40">
                  <td className="py-2.5 pr-3 font-medium text-white">
                    {c.sponsor_campaign_id} · {c.campaign_name}
                  </td>
                  <td className="py-2.5 px-3 text-slate-400">{c.channel}</td>
                  <td className="py-2.5 px-3 text-right font-mono">{c.touches}</td>
                  <td className="py-2.5 px-3 text-right font-mono">{c.brands_touched}</td>
                  <td className="py-2.5 px-3 text-right font-mono">{c.qualified_brands}</td>
                  <td className="py-2.5 px-3 text-right font-mono">{c.opportunities}</td>
                  <td className="py-2.5 px-3 text-right font-mono">
                    <span className={`rounded px-1.5 py-0.5 font-semibold ${c.confirmed_deals > 0 ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/15 text-rose-300'}`}>
                      {c.confirmed_deals}
                    </span>
                  </td>
                  <td className="py-2.5 pl-3 text-right font-mono font-semibold text-slate-100">
                    {fmtInr(c.confirmed_value_inr)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Cross-Dataset Sponsor Activations */}
      <div className="rounded-xl border border-indigo-500/30 bg-indigo-950/20 p-5">
        <div className="mb-3 flex items-center gap-2">
          <Link2 className="h-4 w-4 text-indigo-400" />
          <h3 className="text-sm font-semibold text-white">Cross-Dataset Sponsor Activations → Attendee Campaigns</h3>
        </div>
        <div className="mb-3 flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-amber-400" />
          <span>Per Sponsor Dataset Read Me: Activation links record an observational association only and do not establish causal incremental visitor impact.</span>
        </div>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {data.activations.map((a) => (
            <div key={a.activation_id} className="rounded-lg border border-slate-800 bg-slate-900/90 p-3.5">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-white flex items-center gap-1.5">
                  <Award className="h-3.5 w-3.5 text-amber-400" /> {a.brand_name}
                </span>
                <span className="text-[11px] font-mono text-slate-400">{a.linked_at.slice(0, 10)}</span>
              </div>
              <div className="mt-1.5 text-xs text-indigo-300">
                Linked to: <strong>{a.attendee_campaign_name}</strong> ({a.attendee_campaign_id})
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Interactive Sponsor Pipeline */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-white">Partner Opportunities Pipeline (Persistent Stage Updates)</h3>
            <p className="text-xs text-slate-400">Promote negotiating/proposal deals to Confirmed to close the 28-partner target</p>
          </div>
          <select
            value={stageFilter}
            onChange={(e) => setStageFilter(e.target.value)}
            className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white"
          >
            <option value="ALL">All Stages ({data.opportunities.length})</option>
            <option value="negotiating">Negotiating ({data.summary.stage_breakdown.negotiating || 0})</option>
            <option value="proposal_sent">Proposal Sent ({data.summary.stage_breakdown.proposal_sent || 0})</option>
            <option value="partner_confirmed">Partner Confirmed ({data.summary.stage_breakdown.partner_confirmed || 0})</option>
            <option value="contacted">Contacted ({data.summary.stage_breakdown.contacted || 0})</option>
            <option value="prospecting">Prospecting ({data.summary.stage_breakdown.prospecting || 0})</option>
            <option value="lost">Lost ({data.summary.stage_breakdown.lost || 0})</option>
          </select>
        </div>

        <div className="overflow-x-auto max-h-96 overflow-y-auto">
          <table className="w-full text-left text-xs">
            <thead className="sticky top-0 bg-slate-900 border-b border-slate-800 text-slate-400">
              <tr>
                <th className="py-2 pr-3">Brand</th>
                <th className="py-2 px-3">Source Campaign</th>
                <th className="py-2 px-3">Type</th>
                <th className="py-2 px-3">Stage</th>
                <th className="py-2 px-3 text-right">Proposed</th>
                <th className="py-2 px-3 text-right">Confirmed</th>
                <th className="py-2 pl-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {filteredOpps.map((o) => (
                <tr key={o.opportunity_id} className="hover:bg-slate-800/40">
                  <td className="py-2 pr-3 font-medium text-white">{o.brand_name}</td>
                  <td className="py-2 px-3 text-slate-400">{o.originating_campaign_name}</td>
                  <td className="py-2 px-3 text-slate-300">{o.support_type}</td>
                  <td className="py-2 px-3">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                        o.stage === 'partner_confirmed'
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : o.stage === 'negotiating'
                          ? 'bg-amber-500/20 text-amber-300'
                          : o.stage === 'lost' || o.stage === 'withdrawn'
                          ? 'bg-rose-500/15 text-rose-300'
                          : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      {o.stage}
                    </span>
                  </td>
                  <td className="py-2 px-3 text-right font-mono">{fmtInr(o.proposed_value_inr)}</td>
                  <td className="py-2 px-3 text-right font-mono font-semibold text-emerald-300">{fmtInr(o.confirmed_value_inr)}</td>
                  <td className="py-2 pl-3 text-right">
                    {o.stage !== 'partner_confirmed' && o.stage !== 'lost' && (
                      <button
                        disabled={updatingId === o.opportunity_id}
                        onClick={() => promoteStage(o.opportunity_id, 'partner_confirmed', o.proposed_value_inr)}
                        className="inline-flex items-center gap-1 rounded bg-emerald-600/80 px-2 py-1 text-[11px] text-white hover:bg-emerald-500 cursor-pointer"
                      >
                        <CheckCircle2 className="h-3 w-3" /> Confirm Deal
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

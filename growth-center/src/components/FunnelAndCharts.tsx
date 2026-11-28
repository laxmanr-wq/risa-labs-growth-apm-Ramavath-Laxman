import React, { useState } from 'react';
import { CampaignMetric, DashboardData } from '../types';

const fmt = (n: number) => Math.round(n).toLocaleString('en-IN');

export const GrowthFunnel: React.FC<{ data: DashboardData }> = ({ data }) => {
  const s = data.summary;
  const stages = [
    { label: 'Impressions', value: s.impressions, sub: 'Anonymous ad/link views', color: 'from-slate-600 to-slate-500' },
    { label: 'Clicks', value: s.clicks, sub: 'Platform clicks', color: 'from-sky-700 to-sky-600' },
    { label: 'Reg Starts', value: s.reg_starts, sub: 'Form starts (anonymous)', color: 'from-cyan-700 to-cyan-600' },
    { label: 'Identified Leads', value: s.identified_external_people, sub: `Goal: ${fmt(data.target.identified_external_people_goal)}`, color: 'from-indigo-600 to-indigo-500' },
    { label: 'Registrations', value: s.registrations, sub: `Goal: ${fmt(data.target.registration_goal)}`, color: 'from-violet-600 to-violet-500' },
    { label: 'Confirmed', value: s.confirmed, sub: `${s.waitlisted} waitlisted · ${s.cancelled} cancelled`, color: 'from-purple-600 to-purple-500' },
    { label: 'Verified Visitors', value: s.verified_external_visitors, sub: `Goal: ${fmt(data.target.unique_external_visitors_goal)} (${s.walk_in_visitors} walk-ins)`, color: 'from-emerald-600 to-emerald-500' },
  ];

  // Log-scaled width for readable funnel proportions alongside true step rates
  const maxLog = Math.log10(Math.max(10, stages[0].value));

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-5">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-white">End-to-End Attendee Growth Funnel</h3>
          <p className="text-xs text-slate-400">
            External visitors only · Excluded {data.excluded_non_external.internal} internal, {data.excluded_non_external.staff} staff, {data.excluded_non_external.test} test
          </p>
        </div>
        <span className="rounded-full bg-slate-800 px-2.5 py-1 text-[11px] font-medium text-slate-300">
          As of {data.asOfDate}
        </span>
      </div>
      <div className="space-y-2.5">
        {stages.map((st, idx) => {
          const prev = idx > 0 ? stages[idx - 1].value : null;
          const conv = prev && prev > 0 ? ((st.value / prev) * 100).toFixed(1) : null;
          const pctWidth = st.value > 0 ? Math.max(14, (Math.log10(st.value + 1) / maxLog) * 100) : 4;
          return (
            <div key={st.label} className="grid grid-cols-12 items-center gap-3">
              <div className="col-span-4 sm:col-span-3">
                <div className="text-xs font-medium text-slate-200">{st.label}</div>
                <div className="text-[11px] text-slate-400 truncate">{st.sub}</div>
              </div>
              <div className="col-span-6 sm:col-span-7">
                <div className="h-7 w-full rounded-md bg-slate-950/80 p-0.5 border border-slate-800/80 flex items-center">
                  <div
                    className={`h-full rounded bg-gradient-to-r ${st.color} transition-all duration-300 flex items-center px-2.5`}
                    style={{ width: `${pctWidth}%` }}
                  >
                    <span className="text-xs font-bold text-white drop-shadow">{fmt(st.value)}</span>
                  </div>
                </div>
              </div>
              <div className="col-span-2 text-right">
                {conv ? (
                  <span className="inline-block rounded bg-slate-800 px-1.5 py-0.5 text-[11px] font-mono text-slate-300">
                    {conv}%
                  </span>
                ) : (
                  <span className="text-[11px] text-slate-500">Top</span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const DailyTrendChart: React.FC<{ series: DashboardData['daily_series'] }> = ({ series }) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  if (!series.length) {
    return (
      <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-5 text-xs text-slate-400">
        No daily data available for selected date range.
      </div>
    );
  }

  const maxLeads = Math.max(10, ...series.map((d) => Math.max(d.leads, d.registrations)));
  const maxSpend = Math.max(100, ...series.map((d) => d.spend));
  const w = 640;
  const h = 190;
  const padL = 34;
  const padR = 14;
  const padT = 14;
  const padB = 26;
  const innerW = w - padL - padR;
  const innerH = h - padT - padB;

  const toX = (i: number) => padL + (i / Math.max(1, series.length - 1)) * innerW;
  const toY = (val: number) => padT + innerH - (val / maxLeads) * innerH;

  const leadsPath = series.map((d, i) => `${i === 0 ? 'M' : 'L'} ${toX(i).toFixed(1)} ${toY(d.leads).toFixed(1)}`).join(' ');
  const regsPath = series.map((d, i) => `${i === 0 ? 'M' : 'L'} ${toX(i).toFixed(1)} ${toY(d.registrations).toFixed(1)}`).join(' ');
  const hovered = hoverIdx !== null ? series[hoverIdx] : null;

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-white">Daily Acquisition Pulse (Leads, Registrations & Spend)</h3>
          <p className="text-xs text-slate-400">
            {hovered
              ? `${hovered.date}: ${hovered.leads} leads · ${hovered.registrations} regs · ₹${fmt(hovered.spend)} spend`
              : `${series[0].date} → ${series[series.length - 1].date} (${series.length} days)`}
          </p>
        </div>
        <div className="flex items-center gap-3 text-[11px] text-slate-300">
          <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-indigo-400" /> Leads</span>
          <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-emerald-400" /> Regs</span>
          <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-amber-500/50" /> Spend</span>
        </div>
      </div>

      <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-48 overflow-visible">
        {[0, 0.5, 1].map((t) => {
          const y = padT + innerH * (1 - t);
          return (
            <g key={t}>
              <line x1={padL} y1={y} x2={w - padR} y2={y} stroke="#1e293b" strokeDasharray="3 3" />
              <text x={padL - 6} y={y + 3} textAnchor="end" className="fill-slate-500 text-[9px]">
                {Math.round(maxLeads * t)}
              </text>
            </g>
          );
        })}

        {series.map((d, i) => {
          const barH = Math.max(0, (d.spend / maxSpend) * (innerH * 0.65));
          const x = toX(i);
          const barW = Math.max(2, innerW / series.length - 1.5);
          return (
            <rect
              key={d.date}
              x={x - barW / 2}
              y={padT + innerH - barH}
              width={barW}
              height={barH}
              rx={1}
              className="fill-amber-500/25 hover:fill-amber-400/50 transition-colors cursor-pointer"
              onMouseEnter={() => setHoverIdx(i)}
              onMouseLeave={() => setHoverIdx(null)}
            />
          );
        })}

        <path d={leadsPath} fill="none" stroke="#818cf8" strokeWidth="1.8" />
        <path d={regsPath} fill="none" stroke="#34d399" strokeWidth="1.8" />

        {hoverIdx !== null && (
          <line
            x1={toX(hoverIdx)}
            y1={padT}
            x2={toX(hoverIdx)}
            y2={padT + innerH}
            stroke="#94a3b8"
            strokeDasharray="2 2"
          />
        )}

        {[0, Math.floor(series.length / 2), series.length - 1].map((idx) => (
          <text
            key={idx}
            x={toX(idx)}
            y={h - 6}
            textAnchor="middle"
            className="fill-slate-400 text-[9px]"
          >
            {series[idx]?.date.slice(5)}
          </text>
        ))}
      </svg>
    </div>
  );
};

export const ChannelEfficiencyChart: React.FC<{ campaigns: CampaignMetric[] }> = ({ campaigns }) => {
  const paid = campaigns.filter((c) => !c.isVirtual && c.spend_inr > 0);
  const maxCpa = Math.max(350, ...paid.map((c) => c.cpa));

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-5">
      <div className="mb-3 flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-white">Channel CPA vs Stop/Scale Thresholds</h3>
          <p className="text-xs text-slate-400">Scale ≤ ₹110 · Change ₹111–₹220 · Stop &gt; ₹220</p>
        </div>
      </div>
      <div className="space-y-3">
        {[...paid].sort((a, b) => a.cpa - b.cpa).map((c) => {
          const pct = Math.min(100, (c.cpa / maxCpa) * 100);
          const barColor =
            c.recommendation === 'SCALE'
              ? 'bg-emerald-500'
              : c.recommendation === 'STOP'
              ? 'bg-rose-500'
              : 'bg-amber-500';
          return (
            <div key={c.campaign_id} className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-200">
                  {c.campaign_name} <span className="text-slate-500">({c.visitors} vis)</span>
                </span>
                <span className="font-mono font-semibold text-slate-100">₹{Math.round(c.cpa)}</span>
              </div>
              <div className="relative h-3 w-full rounded-full bg-slate-950 border border-slate-800">
                <div className={`h-full rounded-full ${barColor} transition-all`} style={{ width: `${pct}%` }} />
                <div
                  title="Scale threshold ₹110"
                  className="absolute top-0 bottom-0 w-0.5 bg-emerald-300/70"
                  style={{ left: `${(110 / maxCpa) * 100}%` }}
                />
                <div
                  title="Stop threshold ₹220"
                  className="absolute top-0 bottom-0 w-0.5 bg-rose-300/70"
                  style={{ left: `${(220 / maxCpa) * 100}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

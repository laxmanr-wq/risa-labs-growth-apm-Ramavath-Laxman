#!/usr/bin/env python3
"""
Extracts Attendee Dataset.xlsx and Sponsor Dataset.xlsx into clean, deduplicated,
ISO8601 (+05:30) JSON seed files for the CampusFest 2025 Growth Center.
"""
import datetime
import json
import os
import re
import xml.etree.ElementTree as ET
import zipfile

ROOT_DIR = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "data")
os.makedirs(OUT_DIR, exist_ok=True)


def excel_serial_to_iso(val, date_only=False):
    if val is None:
        return None
    s = str(val).strip()
    if s == "":
        return None
    try:
        f = float(s)
        if 40000 < f < 55000:
            dt = datetime.datetime(1899, 12, 30) + datetime.timedelta(days=f)
            # Round nearest second to eliminate floating point drift (e.g. .999999)
            sec = int(round(dt.microsecond / 1_000_000))
            dt = dt.replace(microsecond=0) + datetime.timedelta(seconds=sec)
            if date_only:
                return dt.strftime("%Y-%m-%d")
            return dt.strftime("%Y-%m-%dT%H:%M:%S+05:30")
    except ValueError:
        pass
    return s


def parse_xlsx(path):
    with zipfile.ZipFile(path) as z:
        shared = []
        if "xl/sharedStrings.xml" in z.namelist():
            root = ET.fromstring(z.read("xl/sharedStrings.xml"))
            for si in root:
                shared.append(
                    "".join(
                        t.text or ""
                        for t in si.iter()
                        if t.tag.endswith("}t") or t.tag == "t"
                    )
                )
        wb = ET.fromstring(z.read("xl/workbook.xml"))
        rels = ET.fromstring(z.read("xl/_rels/workbook.xml.rels"))
        rel_map = {r.attrib["Id"]: r.attrib["Target"] for r in rels}
        out = {}
        for s in wb.iter():
            if s.tag.endswith("}sheet") or s.tag == "sheet":
                rid = [
                    v
                    for k, v in s.attrib.items()
                    if k.endswith("}id") or k == "r:id"
                ][0]
                target = rel_map[rid]
                if not target.startswith("xl/"):
                    target = "xl/" + target
                root = ET.fromstring(z.read(target))
                rows = []
                for row in root.iter():
                    if row.tag.endswith("}row") or row.tag == "row":
                        rvals = []
                        for c in row:
                            t = c.attrib.get("t")
                            ref = c.attrib.get("r", "")
                            col_str = re.match(r"([A-Z]+)", ref).group(1) if ref else ""
                            col_idx = sum(
                                (ord(ch) - 64) * (26**i)
                                for i, ch in enumerate(reversed(col_str))
                            )
                            while len(rvals) < col_idx - 1:
                                rvals.append(None)
                            val = None
                            for child in c:
                                if child.tag.endswith("}v") or child.tag == "v":
                                    val = child.text
                                elif child.tag.endswith("}is") or child.tag == "is":
                                    val = "".join(
                                        x.text or ""
                                        for x in child.iter()
                                        if x.tag.endswith("}t") or x.tag == "t"
                                    )
                            if t == "s" and val is not None:
                                val = shared[int(val)]
                            rvals.append(val)
                        if any(x is not None and str(x).strip() != "" for x in rvals):
                            rows.append(rvals)
                out[s.attrib["name"]] = rows
        return out


def to_dicts(rows, date_cols=None, dt_cols=None, num_cols=None, bool_cols=None):
    date_cols = set(date_cols or [])
    dt_cols = set(dt_cols or [])
    num_cols = set(num_cols or [])
    bool_cols = set(bool_cols or [])
    hdr = rows[0]
    res = []
    for r in rows[1:]:
        d = {}
        for i, k in enumerate(hdr):
            v = r[i] if i < len(r) else None
            if k in date_cols:
                v = excel_serial_to_iso(v, date_only=True)
            elif k in dt_cols:
                v = excel_serial_to_iso(v, date_only=False)
            elif k in num_cols:
                v = float(v) if v is not None and str(v).strip() != "" else 0.0
                if v.is_integer():
                    v = int(v)
            elif k in bool_cols:
                v = str(v) in ("1", "true", "True")
            else:
                v = str(v).strip() if v is not None else ""
            d[k] = v
        res.append(d)
    return res


def dedup_by(records, key):
    seen = {}
    dups = 0
    for r in records:
        k = r[key]
        if k in seen:
            dups += 1
        else:
            seen[k] = r
    return list(seen.values()), dups


def extract_attendee():
    raw = parse_xlsx(os.path.join(ROOT_DIR, "Attendee Dataset.xlsx"))
    event = to_dicts(
        raw["Event"],
        date_cols=["history_start", "history_end"],
        dt_cols=["event_starts_at", "event_ends_at"],
        bool_cols=["fictional"],
    )[0]
    targets = to_dicts(
        raw["Targets"],
        dt_cols=["effective_at"],
        num_cols=[
            "identified_external_people_goal",
            "registration_goal",
            "unique_external_visitors_goal",
            "marketing_budget_inr",
        ],
    )
    campaigns = to_dicts(
        raw["Campaigns"],
        dt_cols=["created_at", "planned_start_at", "planned_end_at"],
    )
    daily_raw = to_dicts(
        raw["Daily Marketing"],
        date_cols=["activity_date"],
        num_cols=[
            "impressions",
            "clicks",
            "reported_reach",
            "landing_page_sessions",
            "registration_starts",
            "marketing_spend_inr",
        ],
    )
    daily, daily_dups = dedup_by(daily_raw, "activity_id")

    people_raw = to_dicts(raw["People"], dt_cols=["first_seen_at"])
    people, people_dups = dedup_by(people_raw, "person_id")

    interactions_raw = to_dicts(
        raw["Interest and Engagement"], dt_cols=["occurred_at"]
    )
    interactions, int_dups = dedup_by(interactions_raw, "interaction_id")

    regs_raw = to_dicts(raw["Registrations"], dt_cols=["registered_at"])
    regs, reg_dups = dedup_by(regs_raw, "registration_id")

    reg_hist_raw = to_dicts(raw["Registration History"], dt_cols=["effective_at"])
    reg_hist, rh_dups = dedup_by(reg_hist_raw, "history_id")

    checkins_raw = to_dicts(raw["Check-ins"], dt_cols=["occurred_at"])
    checkins, chk_dups = dedup_by(checkins_raw, "event_id")

    out = {
        "event": event,
        "targets": targets,
        "campaigns": campaigns,
        "daily_marketing": daily,
        "people": people,
        "interactions": interactions,
        "registrations": regs,
        "registration_history": reg_hist,
        "checkins": checkins,
        "dedup_stats": {
            "daily_marketing_removed": daily_dups,
            "people_removed": people_dups,
            "interactions_removed": int_dups,
            "registrations_removed": reg_dups,
            "registration_history_removed": rh_dups,
            "checkins_removed": chk_dups,
        },
    }
    path = os.path.join(OUT_DIR, "seed_attendee.json")
    with open(path, "w") as f:
        json.dump(out, f, indent=2)
    print(f"Wrote {path} ({os.path.getsize(path)/1024:.1f} KB)")
    print("Attendee dedup removed:", out["dedup_stats"])


def extract_sponsor():
    raw = parse_xlsx(os.path.join(ROOT_DIR, "Sponsor Dataset.xlsx"))
    event = to_dicts(
        raw["Event"],
        date_cols=["history_start", "history_end"],
        dt_cols=["event_starts_at", "event_ends_at"],
        bool_cols=["fictional"],
    )[0]
    targets = to_dicts(
        raw["Targets"],
        dt_cols=["effective_at"],
        num_cols=["qualified_brands_goal", "confirmed_partnerships_goal"],
    )
    brands_raw = to_dicts(raw["Brands"], dt_cols=["created_at"])
    brands, b_dups = dedup_by(brands_raw, "brand_id")

    contacts_raw = to_dicts(raw["Sponsor contacts"], dt_cols=["created_at"])
    contacts, c_dups = dedup_by(contacts_raw, "contact_id")

    scamps = to_dicts(
        raw["Sponsor campaigns"],
        dt_cols=["planned_start_at", "planned_end_at", "created_at"],
    )
    interactions_raw = to_dicts(raw["Sponsor interactions"], dt_cols=["occurred_at"])
    interactions, si_dups = dedup_by(interactions_raw, "interaction_id")

    qual_raw = to_dicts(raw["Brand qualification"], dt_cols=["effective_at"])
    qual, q_dups = dedup_by(qual_raw, "history_id")

    opps_raw = to_dicts(raw["Partner opportunities"], dt_cols=["created_at"])
    opps, o_dups = dedup_by(opps_raw, "opportunity_id")

    opp_hist_raw = to_dicts(
        raw["Opportunity history"],
        dt_cols=["effective_at"],
        num_cols=["proposed_value_inr", "confirmed_value_inr"],
    )
    opp_hist, oh_dups = dedup_by(opp_hist_raw, "history_id")

    acts_raw = to_dicts(raw["Sponsor activations"], dt_cols=["linked_at"])
    acts, a_dups = dedup_by(acts_raw, "activation_id")

    out = {
        "event": event,
        "targets": targets,
        "brands": brands,
        "contacts": contacts,
        "sponsor_campaigns": scamps,
        "sponsor_interactions": interactions,
        "brand_qualification": qual,
        "partner_opportunities": opps,
        "opportunity_history": opp_hist,
        "sponsor_activations": acts,
        "dedup_stats": {
            "brands_removed": b_dups,
            "contacts_removed": c_dups,
            "interactions_removed": si_dups,
            "qualification_removed": q_dups,
            "opportunities_removed": o_dups,
            "opportunity_history_removed": oh_dups,
            "activations_removed": a_dups,
        },
    }
    path = os.path.join(OUT_DIR, "seed_sponsor.json")
    with open(path, "w") as f:
        json.dump(out, f, indent=2)
    print(f"Wrote {path} ({os.path.getsize(path)/1024:.1f} KB)")
    print("Sponsor dedup removed:", out["dedup_stats"])


if __name__ == "__main__":
    extract_attendee()
    extract_sponsor()

#!/usr/bin/env python3
"""
Generate a migration SQL from a legacy Supabase cluster dump (gzip'd SQL) into
the current app schema (companies/locations/feedback/device_pairings/etc.).

Input dump (legacy tables in public):
  - organizations(id, name, slug, settings, created_at)
  - locations(id, organization_id, name, code, address, created_at)
  - surveys(...)
  - responses(score, comment, meta, created_at, ...)
  - profiles(id=user_uuid, organization_id, role, ...)

Output (new schema expected to exist already):
  - companies (requires owner_id that exists in auth.users)
  - locations (company_id instead of organization_id)
  - feedback (location_id + rating_score/label + created_at; followup_option_id null)

Notes:
  - Supabase Auth users are NOT recreated here. You must provide a valid owner_id
    (UUID of a user that exists in the NEW Supabase project).
  - This script is intentionally conservative: it does not try to migrate
    followup_options or device_pairings because the legacy dump doesn't have
    equivalents.
"""

from __future__ import annotations

import argparse
import gzip
import re
import sys
from dataclasses import dataclass
from datetime import datetime
from typing import Dict, Iterable, List, Optional, Tuple


COPY_RE = re.compile(r"^COPY public\.([a-z_]+)\s+\((.*)\) FROM stdin;\s*$")


@dataclass(frozen=True)
class CopyBlock:
    table: str
    columns: List[str]
    rows: List[List[Optional[str]]]


def _parse_copy_blocks(path_gz: str, wanted_tables: set[str]) -> Dict[str, CopyBlock]:
    blocks: Dict[str, CopyBlock] = {}
    with gzip.open(path_gz, "rt", encoding="utf-8", errors="replace") as f:
        it = iter(f)
        for line in it:
            m = COPY_RE.match(line)
            if not m:
                continue
            table = m.group(1)
            cols = [c.strip() for c in m.group(2).split(",")]
            rows: List[List[Optional[str]]] = []
            for row_line in it:
                row_line = row_line.rstrip("\n")
                if row_line == r"\.":
                    break
                fields = row_line.split("\t")
                # pg COPY uses \N for NULL
                norm: List[Optional[str]] = [None if v == r"\N" else v for v in fields]
                rows.append(norm)
            if table in wanted_tables:
                blocks[table] = CopyBlock(table=table, columns=cols, rows=rows)
    missing = wanted_tables - set(blocks.keys())
    if missing:
        raise SystemExit(f"Missing COPY blocks for tables: {', '.join(sorted(missing))}")
    return blocks


def _idx(cols: List[str], col: str) -> int:
    try:
        return cols.index(col)
    except ValueError:
        raise SystemExit(f"Expected column '{col}' not found. Columns present: {cols}")


def _sql_str(v: Optional[str]) -> str:
    if v is None:
        return "NULL"
    return "'" + v.replace("'", "''") + "'"


def _sql_uuid(v: Optional[str]) -> str:
    if v is None:
        return "NULL"
    return _sql_str(v)


def _parse_timestamp(v: Optional[str]) -> Optional[str]:
    if v is None:
        return None
    # Keep as-is; it's already a timestamptz literal in the dump format.
    return v


def _rating_label_from_score(score: Optional[str]) -> str:
    # Legacy responses.score is integer and could represent CSAT/NPS depending on survey.
    # We keep it generic and stable for analytics.
    if score is None:
        return "unknown"
    return f"score_{score}"


def _choose_owner_id_for_org(
    org_id: str, profiles: CopyBlock, preferred_roles: Tuple[str, ...]
) -> Optional[str]:
    i_org = _idx(profiles.columns, "organization_id")
    i_user = _idx(profiles.columns, "id")
    i_role = _idx(profiles.columns, "role")

    candidates: List[Tuple[int, str]] = []
    role_rank = {r: n for n, r in enumerate(preferred_roles)}

    for r in profiles.rows:
        if r[i_org] != org_id:
            continue
        user_id = r[i_user]
        role = r[i_role] or ""
        if user_id is None:
            continue
        rank = role_rank.get(role, 999)
        candidates.append((rank, user_id))

    if not candidates:
        return None
    candidates.sort(key=lambda x: x[0])
    return candidates[0][1]


def generate_sql(
    dump_gz: str,
    owner_id: Optional[str],
    fallback_owner_from_profiles: bool,
) -> str:
    blocks = _parse_copy_blocks(
        dump_gz, wanted_tables={"organizations", "locations", "responses", "profiles"}
    )
    orgs = blocks["organizations"]
    locs = blocks["locations"]
    resp = blocks["responses"]
    prof = blocks["profiles"]

    org_col = {c: _idx(orgs.columns, c) for c in ["id", "name", "created_at"]}
    loc_col = {
        c: _idx(locs.columns, c)
        for c in ["id", "organization_id", "name", "address", "created_at"]
        if c in locs.columns
    }
    # address can be missing in some dumps; handle it gracefully
    has_loc_address = "address" in loc_col

    resp_col = {
        c: _idx(resp.columns, c)
        for c in ["location_id", "score", "created_at"]
        if c in resp.columns
    }

    out: List[str] = []
    out.append("-- Generated by scripts/migrate_legacy_dump_to_new_schema.py")
    out.append("-- Assumes you already ran supabase_schema.sql on the target database.")
    out.append("BEGIN;")
    out.append("")

    out.append("-- 1) Companies (tenants)")
    for r in orgs.rows:
        org_id = r[org_col["id"]]
        name = r[org_col["name"]]
        created_at = _parse_timestamp(r[org_col["created_at"]])
        if org_id is None or name is None:
            continue

        chosen_owner = owner_id
        if chosen_owner is None and fallback_owner_from_profiles:
            chosen_owner = _choose_owner_id_for_org(
                org_id, prof, preferred_roles=("owner", "admin", "staff", "viewer")
            )

        if chosen_owner is None:
            # Leave a placeholder that forces the user to set a valid UUID.
            chosen_owner = "__SET_OWNER_ID__"

        out.append(
            "INSERT INTO companies (id, owner_id, name, gamification_enabled, created_at) VALUES ("
            + ", ".join(
                [
                    _sql_uuid(org_id),
                    _sql_uuid(chosen_owner),
                    _sql_str(name),
                    "false",
                    _sql_str(created_at) if created_at else "timezone('utc'::text, now())",
                ]
            )
            + ") ON CONFLICT (id) DO NOTHING;"
        )
    out.append("")

    out.append("-- 2) Locations")
    for r in locs.rows:
        loc_id = r[loc_col["id"]]
        org_id = r[loc_col["organization_id"]]
        name = r[loc_col["name"]]
        address = r[loc_col["address"]] if has_loc_address else None
        created_at = _parse_timestamp(r[loc_col["created_at"]]) if "created_at" in loc_col else None
        if loc_id is None or org_id is None or name is None:
            continue
        out.append(
            "INSERT INTO locations (id, company_id, name, address, created_at) VALUES ("
            + ", ".join(
                [
                    _sql_uuid(loc_id),
                    _sql_uuid(org_id),
                    _sql_str(name),
                    _sql_str(address),
                    _sql_str(created_at) if created_at else "timezone('utc'::text, now())",
                ]
            )
            + ") ON CONFLICT (id) DO NOTHING;"
        )
    out.append("")

    out.append("-- 3) Feedback (legacy responses)")
    for r in resp.rows:
        location_id = r[resp_col["location_id"]]
        score = r[resp_col["score"]]
        created_at = _parse_timestamp(r[resp_col["created_at"]]) if "created_at" in resp_col else None
        if location_id is None or score is None:
            continue
        out.append(
            "INSERT INTO feedback (location_id, rating_score, rating_label, followup_option_id, won_prize, created_at) VALUES ("
            + ", ".join(
                [
                    _sql_uuid(location_id),
                    score,  # integer/numeric literal
                    _sql_str(_rating_label_from_score(score)),
                    "NULL",
                    "NULL",
                    _sql_str(created_at) if created_at else "timezone('utc'::text, now())",
                ]
            )
            + ");"
        )
    out.append("")

    out.append("COMMIT;")
    out.append("")
    out.append("-- IMPORTANT:")
    out.append("-- - If you see __SET_OWNER_ID__ above, replace it with a real UUID from auth.users in the NEW project.")
    out.append("-- - This does not migrate surveys/followup_options or device_pairings.")

    return "\n".join(out)


def main(argv: List[str]) -> int:
    p = argparse.ArgumentParser()
    p.add_argument(
        "--dump",
        required=True,
        help="Path to legacy cluster dump .gz (e.g. db_cluster-...backup.gz)",
    )
    p.add_argument(
        "--out",
        default="migrate_to_new_schema.sql",
        help="Output SQL file path (default: migrate_to_new_schema.sql)",
    )
    p.add_argument(
        "--owner-id",
        default=None,
        help="UUID of an existing auth user in the NEW Supabase project (recommended).",
    )
    p.add_argument(
        "--fallback-owner-from-profiles",
        action="store_true",
        help="If --owner-id not provided, try to reuse legacy profile user UUIDs (only works if you also restore Auth users with same UUIDs).",
    )
    args = p.parse_args(argv)

    sql = generate_sql(
        dump_gz=args.dump,
        owner_id=args.owner_id,
        fallback_owner_from_profiles=args.fallback_owner_from_profiles,
    )

    with open(args.out, "w", encoding="utf-8") as f:
        f.write(sql)
    print(f"Wrote {args.out}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))


# Subtask 08 Blocker: Virtual Occurrence Payment Materialization

Status: follow-up required before safe implementation.

## Decision

Do not implement virtual occurrence payment/materialization in this pass.

## Reason

Current persisted `obligations` schema has no stable fields for recurring-series occurrence identity:

- no `source_obligation_id`
- no `series_id`
- no `occurrence_date`
- no `projection_key`
- no exception table for canceled/edited occurrences

Current dedupe can hide virtual duplicates by title/type/amount/date/category, but that is not strong enough for write-path semantics. Payment must be auditable and ownership-safe, with deterministic link between virtual occurrence and source series.

## Required follow-up

Add migration and data-access support for materialized recurring occurrences:

```txt
obligations.source_obligation_id nullable FK -> obligations.id
obligations.occurrence_date nullable date/text
obligations.projection_key nullable unique per user/source/date
```

Optional future table:

```txt
obligation_series_exceptions
```

## Acceptance for follow-up

- Paying virtual occurrence creates real obligation + real transaction atomically.
- Real occurrence stores `source_obligation_id` and `occurrence_date`.
- Budget month omits virtual projection when materialized occurrence exists.
- Future months remain virtual.
- Ownership checks validate source obligation, account, category, and transaction links.

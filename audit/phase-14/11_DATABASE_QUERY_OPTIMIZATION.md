# 11 — Database Query Optimization (`EXPLAIN QUERY PLAN`)

**Phase:** 14 of 16  
**Raw Proof:** [after-and-crossbrowser.json](file:///Users/sumitthakur/Documents/TravelWebsite/audit/phase-14/results/after-and-crossbrowser.json)  
**Indexes Active:** `34` across Phase 09 (`12`), Phase 11 (`13`), and Phase 12 (`9`).

| Query | Real SQLite `EXPLAIN QUERY PLAN` Output | Full Scan? |
| --- | --- | :---: |
| Published destinations | `SEARCH destinations USING INDEX idx_destinations_status_region (status=?)` | No |
| Packages by destination | `SEARCH travel_packages USING INDEX idx_packages_status_dest (status=? AND destination_id=?)` | No |
| Enquiries by assignee/status | `SEARCH enquiries USING INDEX idx_enquiries_assigned (assigned_to_user_id=? AND status=?)` | No |
| Tasks by assignee/due | **`SEARCH crm_tasks USING COVERING INDEX idx_tasks_assignee_status_due`** | No |
| Unread notifications | **`SEARCH notifications USING COVERING INDEX idx_notifications_user_read`** | No |
| Portal token lookup | **`SEARCH quotations USING COVERING INDEX sqlite_autoindex_quotations_2`** | No |
| Payment order lookup | **`SEARCH payments USING COVERING INDEX sqlite_autoindex_payments_2`** | No |

**`7 / 7` critical queries use B-tree indexes or covering indexes with zero full-table scans.** Note: `publishedDestinations` shows a tiny `USE TEMP B-TREE FOR ORDER BY` for `18` rows (`<0.1ms`); a composite `(status, sort_order, name)` index is optional if catalog exceeds thousands of rows.

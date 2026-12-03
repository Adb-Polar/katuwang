# DFD Level 0 to Level 3 for every module

## Context
The capstone needs data flow diagrams from the context level down to Level 3 for each module, matching the running code and the ERD in `docs/reference/erd/`.

## Branch
`claude/kind-faraday-0cw302` (from `feat/device-rate-limiting`), same as the ERD work.

## Steps
1. Scan every `src/app/api/**/route.ts` (and `src/lib` helpers up to 3 imports deep) for HTTP methods and the Prisma tables each route reads and writes. Map every route to one of seven modules: the six thesis modules plus the shared Curriculum Catalog. `dev` and `health` are left out.
2. `docs/reference/dfd/README.md`: Gane & Sarson notation in Mermaid, 7 external entities (E1–E7), 24 data stores (D1–D24). D1–D23 cover all 38 tables; D24 is the in-memory rate-limit counters.
3. Level 0 context diagram and Level 1 (processes 1.0–7.0), drawn from the scan.
4. One file per module with the Level 2 diagram and a Level 3 diagram for every Level 2 process, each written by reading that module's routes. Where a module's code contradicted Level 1, fix Level 1.
5. Verify with a script: Gane & Sarson rules (every flow touches a process, labelled flows, no miracles or black holes), IDs and names match the README, balancing L0↔L1↔L2↔L3 by external/store and direction, every data store read and written, every route named in its module file, every node parsed. Plant errors to confirm the script catches them.
6. Link from `docs/README.md`; log in `Changes.md`. Docs only, so no TOTEST entry.

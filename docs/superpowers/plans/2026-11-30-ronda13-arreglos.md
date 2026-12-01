# Ronda 13 — arreglos de las revisiones de 11 y 12 (plan)

> `work/ronda13.sh`. Haiku implementa, opus revisa, ≤ 20 min por fase, en paralelo. Nunca push, deploy ni nube.
**Diseño:** `docs/superpowers/specs/2026-11-30-ingredientes-y-avance-del-dia-design.md`, sección 6 (manda). Hallazgos de origen: `work/out/RQ2/report.md` (non-blocking 1) y `work/out/RG1/report.md` / `RG2` (parpadeo).

| Fase | Agentes | Qué |
|---|---|---|
| R1 | **XF1** ‖ **XF2** (haiku) | XF1 `[hoy]`: recuadro de día completado con datos reales + montaje de GuiaSemanal en Hoy + Vitest + e2e. XF2 `[agenda]`: montaje de GuiaSemanal en Agenda + Vitest. |
| R2 | — | gates + e2e completa |
| R3 | **RF1** ‖ **RF2** (opus) | RF1 código y e2e; RF2 pantallas reales 360/1280 |
| R4 | **XF3** → e2e → **RF3** | si DO NOT SHIP (hasta 2 vueltas) |

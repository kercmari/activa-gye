#!/usr/bin/env bash
# VITGO — Ronda 18 (01/12/2026): Profesionales, panel de Aprobaciones y Fases solo para la dueña.
# Plan: docs/superpowers/plans/2026-12-01-ronda18-profesionales-aprobaciones-fases.md. Implementa haiku, revisa opus. 20 min por fase. Nunca push, deploy ni nube.
#   R1: XK1 SQL ‖ XK2 datos TS → R2: XK3 paciente ‖ XK4 admin → R3: XK5 e2e ‖ XK6 docs (cada una: unión + gates + db reset)
#   R4: e2e completa sobre main
#   R5: RK1 base/seguridad ‖ RK2 pantallas (opus) → si alguna DO NOT SHIP: XK7 → e2e → RK3 (hasta 2 vueltas)
# Reanudable: vuelve a lanzarlo y salta las tareas que ya tienen informe.
main() {
  set -uo pipefail
  MAIN=/home/kerly/Desktop/proyects/activa-gye
  WT=/home/kerly/Desktop/proyects/activa-gye-wt
  LOG="$MAIN/work/out/ronda18.log"
  mkdir -p "$MAIN/work/out" "$MAIN/work/blocks" "$WT"
  cd "$MAIN" || exit 2
  exec 9>"$MAIN/work/out/.ronda18.lock"; flock -n 9 || { echo "ya está corriendo"; exit 4; }
  say 'espero a que termine ronda17.sh'
  exec 8>"$MAIN/work/out/.ronda17.lock"; flock 8
  INICIO=$(git -C "$MAIN" rev-parse HEAD)
  say 'INICIO ronda 18 (Profesionales, Aprobaciones, Fases solo dueña)'
  plan_en_main || exit 3
  base_main
  ronda "R1: XK1 (SQL) ‖ XK2 (datos TS)" XK1:haiku:4 XK2:haiku:4
  base_main
  ronda "R2: XK3 (Profesionales) ‖ XK4 (Aprobaciones y Fases)" XK3:haiku:4 XK4:haiku:4
  base_main
  ronda "R3: XK5 (e2e) ‖ XK6 (docs)" XK5:haiku:4 XK6:haiku:4
  base_main
  e2e_main E2E-RK
  ronda "R5: RK1 (base y seguridad) ‖ RK2 (pantallas) — opus" RK1:opus:5 RK2:opus:5
  if ship RK1 && ship RK2; then
    say 'LISTO: RK1 y RK2 SHIP. No se publica solo.'
  else
    local vuelta
    for vuelta in 1 2; do
      say "DO NOT SHIP → arreglo XK7 y re-revisión RK3 (vuelta $vuelta)"
      if [ "$vuelta" = 2 ]; then
        mv "$MAIN/work/out/XK7" "$MAIN/work/out/XK7-v1" 2>/dev/null; mv "$MAIN/work/out/RK3" "$MAIN/work/out/RK3-v1" 2>/dev/null
        local w; for w in XK7 RK3; do git -C "$MAIN" worktree remove --force "$WT/$w" >> "$LOG" 2>&1; git -C "$MAIN" branch -D "t/$w" >> "$LOG" 2>&1; done
      fi
      ronda "ARREGLO: XK7" XK7:haiku:4
      base_main
      e2e_main E2E-RK2
      ronda "RE-REVISIÓN: RK3 (opus)" RK3:opus:5
      if ship RK3; then say 'LISTO: RK3 SHIP. No se publica solo.'; break; fi
    done
    ship RK3 || say 'NO SHIP tras 2 vueltas: ver work/out/RK3/report.md (queda para la dueña)'
  fi
  resumen
  say 'FIN ronda 18'
}

say() { printf '%s %s\n' "$(date '+%F %T')" "$1" | tee -a "$LOG"; }

# El diseño, el generador y los briefs entran en main para que cada worktree los tenga.
plan_en_main() {
  local files="docs/superpowers/specs/2026-12-01-profesionales-aprobaciones-fases-design.md docs/superpowers/plans/2026-12-01-ronda18-profesionales-aprobaciones-fases.md work/gen/briefs_ronda18.py work/ronda18.sh $(for i in XK1 XK2 XK3 XK4 XK5 XK6 XK7 RK1 RK2 RK3; do printf "work/briefs/%s.md " $i; done)"
  git -C "$MAIN" add $files >> "$LOG" 2>&1 || { say 'no pude preparar el plan en main'; return 1; }
  git -C "$MAIN" diff --cached --quiet || git -C "$MAIN" commit -qm "Plan ronda 18: Profesionales, Aprobaciones y Fases solo dueña" >> "$LOG" 2>&1
  return 0
}

preparar() {
  local id=$1 dir="$WT/$1"
  if [ ! -d "$dir" ]; then
    git -C "$MAIN" worktree add -q -b "t/$id" "$dir" main >> "$LOG" 2>&1 || git -C "$MAIN" worktree add -q "$dir" "t/$id" >> "$LOG" 2>&1 || { say "no pude crear el worktree de $id"; return 1; }
  fi
  [ -e "$dir/node_modules" ] || ln -s "$MAIN/node_modules" "$dir/node_modules"
  mkdir -p "$dir/work/out" "$dir/work/blocks"
  # e2e y revisiones usan la Supabase local (claves locales de demostración).
  cp -f "$MAIN/.env.local" "$dir/.env.local" 2>/dev/null
  cp -f "$MAIN"/work/out/E2E-*.txt "$MAIN"/work/out/gate-*.txt "$dir/work/out/" 2>/dev/null
  local d; for d in "$MAIN"/work/out/*/; do [ -f "$d/report.md" ] && mkdir -p "$dir/work/out/$(basename "$d")" && cp -f "$d/report.md" "$dir/work/out/$(basename "$d")/" 2>/dev/null; done
  return 0
}

puerto() { case $1 in XK1) echo 4471;; XK2) echo 4472;; XK3) echo 4473;; XK4) echo 4474;; XK5) echo 4475;; XK6) echo 4476;; XK7) echo 4477;; RK1) echo 4478;; RK2) echo 4479;; RK3) echo 4480;; *) echo 4379;; esac; }

correr() {
  local id=$1 model=$2 budget=$3 dir="$WT/$1" cap=1200
  case $id in RK*) cap=900;; esac
  if [ -f "$MAIN/work/out/$id/report.md" ]; then say "$id ya tiene informe: lo salto"; return 0; fi
  preparar "$id" || return 1
  echo "$id $model work/briefs/$id.md $budget" > "$dir/work/blocks/$id.txt"
  ( cd "$dir" && E2E_PORT=$(puerto "$id") RUN_CAP_SECONDS=$cap CHAIN_OUTER_CAP_SECONDS=$((cap + 300)) work/chain.sh "work/blocks/$id.txt" ) >> "$MAIN/work/out/$id.console" 2>&1
  local st=$?
  if [ -f "$dir/work/out/$id/report.md" ]; then mkdir -p "$MAIN/work/out/$id" && cp "$dir/work/out/$id/report.md" "$MAIN/work/out/$id/report.md"; fi
  say "$id terminó (status $st)$(veredicto "$id")"
}

veredicto() {
  local f="$MAIN/work/out/$1/report.md" v
  case $1 in RK*) ;; *) return 0;; esac
  [ -f "$f" ] || { echo " sin informe"; return 0; }
  v="$(grep -oiE 'verdict[^A-Za-z]*\**[^A-Za-z]*(DO NOT SHIP|SHIP)' "$f" | head -1 | grep -oiE 'DO NOT SHIP|SHIP')"
  echo " veredicto=${v:-ninguno}"
}
ship() { [ "$(veredicto "$1")" = " veredicto=SHIP" ]; }

# Sin "-X ours": un conflicto para la cadena y queda para la dueña (no se pierde trabajo en silencio).
unir() {
  local id=$1 br="t/$1"
  git -C "$MAIN" rev-parse -q --verify "$br" >/dev/null || return 0
  [ -z "$(git -C "$MAIN" log --oneline "main..$br" 2>/dev/null)" ] && return 0
  if git -C "$MAIN" merge -q --no-edit "$br" >> "$LOG" 2>&1; then say "unida $br"; return 0; fi
  local un; un=$(git -C "$MAIN" diff --name-only --diff-filter=U | tr '\n' ' ')
  git -C "$MAIN" merge --abort >> "$LOG" 2>&1
  say "CONFLICTO al unir $br en [$un]: PARO (queda para la dueña)"; exit 5
}

ronda() {
  local titulo=$1; shift
  say "$titulo"
  local t id model budget pids=()
  for t in "$@"; do
    IFS=: read -r id model budget <<< "$t"
    correr "$id" "$model" "$budget" &
    pids+=($!)
    sleep 5
  done
  wait "${pids[@]}"
  for t in "$@"; do IFS=: read -r id _ _ <<< "$t"; case $id in RK*) ;; *) unir "$id";; esac; done
  gates_main
}

base_main() {
  local r
  if ( cd "$MAIN" && npx supabase db reset > work/out/gate-db-reset.txt 2>&1 ); then r="reset=ok"; else r="reset=FALLÓ (ver work/out/gate-db-reset.txt)"; fi
  if ( cd "$MAIN" && npx supabase test db > work/out/gate-db-test.txt 2>&1 ); then r="$r test-db=ok"; else r="$r test-db=FALLÓ (ver work/out/gate-db-test.txt)"; fi
  say "BASE main: $r"
}

gates_main() {
  local l b t
  ( cd "$MAIN" && npm run -s lint > work/out/gate-lint.txt 2>&1 ); l=$?
  ( cd "$MAIN" && npm run -s build > work/out/gate-build.txt 2>&1 ); b=$?
  ( cd "$MAIN" && npx vitest run > work/out/gate-test.txt 2>&1 ); t=$?
  say "GATES main: lint=$l build=$b test=$t | $(grep -E 'Tests ' "$MAIN/work/out/gate-test.txt" | tail -1 | tr -s ' ')"
}

# Suite e2e completa UNA vez sobre main con la base recién limpia (los revisores leen el resultado).
e2e_main() {
  local out=$1
  if ! pgrep -f 'playwright test' > /dev/null; then rmdir /tmp/activagye-e2e-fases.lock 2>/dev/null && say 'candado de fases huérfano borrado'; fi
  ( cd "$MAIN" && npx supabase db reset > work/out/gate-db-reset.txt 2>&1 )
  ( cd "$MAIN" && E2E_PORT=4349 timeout 1150 npx playwright test --reporter=line > "work/out/$out.txt" 2>&1 )
  local p; p=$(pgrep -f 'vite preview --port 4349' || true); [ -n "$p" ] && kill $p 2>/dev/null
  ( cd "$MAIN" && npx supabase db reset > work/out/gate-db-reset.txt 2>&1 )
  say "E2E main ($out): $(grep -E '^\s+[0-9]+ (passed|failed|flaky|skipped)' "$MAIN/work/out/$out.txt" | tr -s ' ' | tr '\n' ' ')"
}

resumen() {
  {
    echo "# Resumen ronda 18: Profesionales, Aprobaciones y Fases ($(date '+%F %T'))"
    echo; echo '## Commits en main'; git -C "$MAIN" log --oneline "$INICIO..main"
    echo; echo '## Veredictos'
    local r; for r in RK1 RK2 RK3; do [ -f "$MAIN/work/out/$r/report.md" ] && echo "- $r:$(veredicto $r)"; done
    echo; echo '## Gates main'; tail -5 "$MAIN/work/out/gate-test.txt" 2>/dev/null
    echo; echo '## Pendiente para publicar (solo con OK de la dueña)'
    echo '- Migración 28 (y 29 si hubo arreglos) en la nube; manages_phases=true solo para la dueña (correo en la consulta, no en el repo).'
    echo '- Build con .env.nube → .env.production.local (y devolverlo), wrangler deploy en la cuenta agentpulqora.'
    echo; echo '## Registro'; cat "$LOG"
  } > "$MAIN/work/out/RESUMEN-RONDA18.md"
}

main "$@"

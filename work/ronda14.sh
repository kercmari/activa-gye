#!/usr/bin/env bash
# VITGO — Ronda 14 (01/12/2026): Pagos con planes Gratis/Básico/Avanzado, nutricionista elegido y comprobante (foto/PDF).
# Plan: docs/superpowers/plans/2026-12-01-ronda14-pagos.md. Implementa haiku, revisa opus. 20 min por fase. Nunca push, deploy ni nube.
#   R1: XB1 SQL ‖ XB2 datos TS → R2: XB3 paciente ‖ XB4 admin → R3: XB5 e2e ‖ XB6 docs (cada una: unión + gates + db reset)
#   R4: e2e completa sobre main
#   R5: RB1 base/seguridad ‖ RB2 pantallas (opus) → si alguna DO NOT SHIP: XB7 → e2e → RB3 (hasta 2 vueltas)
# Reanudable: vuelve a lanzarlo y salta las tareas que ya tienen informe.
main() {
  set -uo pipefail
  MAIN=/home/kerly/Desktop/proyects/activa-gye
  WT=/home/kerly/Desktop/proyects/activa-gye-wt
  LOG="$MAIN/work/out/ronda14.log"
  mkdir -p "$MAIN/work/out" "$MAIN/work/blocks" "$WT"
  cd "$MAIN" || exit 2
  exec 9>"$MAIN/work/out/.ronda14.lock"; flock -n 9 || { echo "ya está corriendo"; exit 4; }
  INICIO=$(git -C "$MAIN" rev-parse HEAD)

  say 'INICIO ronda 14 (Pagos: planes, nutricionista elegido, comprobante)'
  plan_en_main || exit 3
  base_main
  ronda "R1: XB1 (SQL) ‖ XB2 (datos TS)" XB1:haiku:4 XB2:haiku:4
  base_main
  ronda "R2: XB3 (paciente) ‖ XB4 (admin)" XB3:haiku:4 XB4:haiku:4
  base_main
  ronda "R3: XB5 (e2e) ‖ XB6 (textos y docs)" XB5:haiku:4 XB6:haiku:4
  base_main
  e2e_main E2E-RB
  ronda "R5: RB1 (base y seguridad) ‖ RB2 (pantallas) — opus" RB1:opus:5 RB2:opus:5
  if ship RB1 && ship RB2; then
    say 'LISTO: RB1 y RB2 SHIP. No se publica solo.'
  else
    local vuelta
    for vuelta in 1 2; do
      say "DO NOT SHIP → arreglo XB7 y re-revisión RB3 (vuelta $vuelta)"
      if [ "$vuelta" = 2 ]; then
        mv "$MAIN/work/out/XB7" "$MAIN/work/out/XB7-v1" 2>/dev/null; mv "$MAIN/work/out/RB3" "$MAIN/work/out/RB3-v1" 2>/dev/null
        local w; for w in XB7 RB3; do git -C "$MAIN" worktree remove --force "$WT/$w" >> "$LOG" 2>&1; git -C "$MAIN" branch -D "t/$w" >> "$LOG" 2>&1; done
      fi
      ronda "ARREGLO: XB7" XB7:haiku:4
      base_main
      e2e_main E2E-RB2
      ronda "RE-REVISIÓN: RB3 (opus)" RB3:opus:5
      if ship RB3; then say 'LISTO: RB3 SHIP. No se publica solo.'; break; fi
    done
    ship RB3 || say 'NO SHIP tras 2 vueltas: ver work/out/RB3/report.md (queda para la dueña)'
  fi
  resumen
  say 'FIN ronda 14'
}

say() { printf '%s %s\n' "$(date '+%F %T')" "$1" | tee -a "$LOG"; }

# El diseño, el generador y los briefs entran en main para que cada worktree los tenga.
plan_en_main() {
  local files="docs/superpowers/specs/2026-12-01-pagos-planes-nutricionista-design.md docs/superpowers/plans/2026-12-01-ronda14-pagos.md work/gen/briefs_ronda14.py work/ronda14.sh $(for i in XB1 XB2 XB3 XB4 XB5 XB6 XB7 RB1 RB2 RB3; do printf "work/briefs/%s.md " $i; done)"
  git -C "$MAIN" add $files >> "$LOG" 2>&1 || { say 'no pude preparar el plan en main'; return 1; }
  git -C "$MAIN" diff --cached --quiet || git -C "$MAIN" commit -qm "Plan ronda 14: Pagos con planes, nutricionista elegido y comprobante" >> "$LOG" 2>&1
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

puerto() { case $1 in XB1) echo 4431;; XB2) echo 4432;; XB3) echo 4433;; XB4) echo 4434;; XB5) echo 4435;; XB6) echo 4436;; XB7) echo 4437;; RB1) echo 4438;; RB2) echo 4439;; RB3) echo 4440;; *) echo 4379;; esac; }

correr() {
  local id=$1 model=$2 budget=$3 dir="$WT/$1" cap=1200
  case $id in RB*) cap=900;; esac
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
  case $1 in RB*) ;; *) return 0;; esac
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
  for t in "$@"; do IFS=: read -r id _ _ <<< "$t"; case $id in RB*) ;; *) unir "$id";; esac; done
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
    echo "# Resumen ronda 14: Pagos ($(date '+%F %T'))"
    echo; echo '## Commits en main'; git -C "$MAIN" log --oneline "$INICIO..main"
    echo; echo '## Veredictos'
    local r; for r in RB1 RB2 RB3; do [ -f "$MAIN/work/out/$r/report.md" ] && echo "- $r:$(veredicto $r)"; done
    echo; echo '## Gates main'; tail -5 "$MAIN/work/out/gate-test.txt" 2>/dev/null
    echo; echo '## Pendiente para publicar (solo con OK de la dueña)'
    echo '- Migración 25 (y 26 si hubo arreglos) en la nube; comprobar planes Básico/Avanzado y bucket comprobantes con --read-only.'
    echo '- Build con .env.nube → .env.production.local (y devolverlo), wrangler deploy en la cuenta agentpulqora.'
    echo; echo '## Registro'; cat "$LOG"
  } > "$MAIN/work/out/RESUMEN-RONDA14.md"
}

main "$@"

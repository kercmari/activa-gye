#!/usr/bin/env bash
# VITGO — Ronda 10 (29/11/2026): Fase 3 = Psicología (wa.me) + 300 lugares con datos referenciales + check en Admin → Fases.
# Plan: docs/superpowers/plans/2026-11-29-ronda10-fase3.md. Espera a que termine work/ronda9.sh. Implementa haiku, revisa opus. 20 min por fase. Nunca push, deploy ni nube.
#   R1: XP1 datos+check ‖ XP2 psicología+wa.me ‖ XP3 nota referencial → unión + gates + db reset
#   R2: e2e completa sobre main
#   R3: RP1 base/datos ‖ RP2 pantallas (opus) → si alguna DO NOT SHIP: XP4 → e2e → RP3 (hasta 2 vueltas)
# Reanudable: vuelve a lanzarlo y salta las tareas que ya tienen informe.
main() {
  set -uo pipefail
  MAIN=/home/kerly/Desktop/proyects/activa-gye
  WT=/home/kerly/Desktop/proyects/activa-gye-wt
  LOG="$MAIN/work/out/ronda10.log"
  mkdir -p "$MAIN/work/out" "$MAIN/work/blocks" "$WT"
  cd "$MAIN" || exit 2
  exec 9>"$MAIN/work/out/.ronda10.lock"; flock -n 9 || { echo "ya está corriendo"; exit 4; }
  say 'espero a que termine ronda9.sh'
  exec 8>"$MAIN/work/out/.ronda9.lock"; flock 8
  INICIO=$(git -C "$MAIN" rev-parse HEAD)

  say 'INICIO ronda 10 (fase 3: psicología + 300 lugares)'
  plan_en_main || exit 3
  base_main
  ronda "R1: XP1 (datos + check) ‖ XP2 (psicología + wa.me) ‖ XP3 (nota referencial)" XP1:haiku:4 XP2:haiku:4 XP3:haiku:4
  base_main
  e2e_main E2E-RP
  ronda "R3: RP1 (base y datos) ‖ RP2 (pantallas) — opus" RP1:opus:5 RP2:opus:5
  if ship RP1 && ship RP2; then
    say 'LISTO: RP1 y RP2 SHIP. No se publica solo.'
  else
    local vuelta
    for vuelta in 1 2; do
      say "DO NOT SHIP → arreglo XP4 y re-revisión RP3 (vuelta $vuelta)"
      if [ "$vuelta" = 2 ]; then
        mv "$MAIN/work/out/XP4" "$MAIN/work/out/XP4-v1" 2>/dev/null; mv "$MAIN/work/out/RP3" "$MAIN/work/out/RP3-v1" 2>/dev/null
        local w; for w in XP4 RP3; do git -C "$MAIN" worktree remove --force "$WT/$w" >> "$LOG" 2>&1; git -C "$MAIN" branch -D "t/$w" >> "$LOG" 2>&1; done
      fi
      ronda "ARREGLO: XP4" XP4:haiku:4
      base_main
      e2e_main E2E-RP2
      ronda "RE-REVISIÓN: RP3 (opus)" RP3:opus:5
      if ship RP3; then say 'LISTO: RP3 SHIP. No se publica solo.'; break; fi
    done
    ship RP3 || say 'NO SHIP tras 2 vueltas: ver work/out/RP3/report.md (queda para la dueña)'
  fi
  resumen
  say 'FIN ronda 10'
}

say() { printf '%s %s\n' "$(date '+%F %T')" "$1" | tee -a "$LOG"; }

# El diseño, el generador y los briefs entran en main para que cada worktree los tenga.
plan_en_main() {
  local files="docs/superpowers/specs/2026-11-29-fase3-psicologia-lugares-design.md docs/superpowers/plans/2026-11-29-ronda10-fase3.md work/gen/briefs_ronda10.py work/ronda10.sh $(for i in XP1 XP2 XP3 XP4 RP1 RP2 RP3; do printf "work/briefs/%s.md " $i; done)"
  git -C "$MAIN" add $files >> "$LOG" 2>&1 || { say 'no pude preparar el plan en main'; return 1; }
  git -C "$MAIN" diff --cached --quiet || git -C "$MAIN" commit -qm "Plan ronda 10: fase 3 con psicología (wa.me) y los 300 lugares con datos referenciales" >> "$LOG" 2>&1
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

puerto() { case $1 in XP1) echo 4391;; XP2) echo 4392;; XP3) echo 4393;; XP4) echo 4394;; RP1) echo 4395;; RP2) echo 4396;; RP3) echo 4397;; *) echo 4379;; esac; }

correr() {
  local id=$1 model=$2 budget=$3 dir="$WT/$1" cap=1200
  case $id in RP*) cap=900;; esac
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
  case $1 in RP*) ;; *) return 0;; esac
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
  for t in "$@"; do IFS=: read -r id _ _ <<< "$t"; case $id in RP*) ;; *) unir "$id";; esac; done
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
    echo "# Resumen ronda 10: fase 3 (psicología + 300 lugares) ($(date '+%F %T'))"
    echo; echo '## Commits en main'; git -C "$MAIN" log --oneline "$INICIO..main"
    echo; echo '## Veredictos'
    local r; for r in RP1 RP2 RP3; do [ -f "$MAIN/work/out/$r/report.md" ] && echo "- $r:$(veredicto $r)"; done
    echo; echo '## Gates main'; tail -5 "$MAIN/work/out/gate-test.txt" 2>/dev/null
    echo; echo '## Pendiente para publicar (solo con OK de la dueña)'
    echo '- Aplicar las migraciones 20, 21, 22 y 23 que existan en la nube con db query --remote --yes -f y comprobar 300/300 con --read-only.'
    echo '- Build con .env.nube → .env.production.local (y devolverlo), wrangler deploy en la cuenta agentpulqora.'
    echo; echo '## Registro'; cat "$LOG"
  } > "$MAIN/work/out/RESUMEN-RONDA10.md"
}

main "$@"

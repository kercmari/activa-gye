#!/usr/bin/env bash
# VITGO — Ronda 21b (04/12/2026, más agentes en paralelo; continúa la R1 de ronda21.sh): psicólogos con cuenta, citas que aprueba el profesional, chat por cita y aprobación automática.
# Plan: docs/superpowers/plans/2026-12-04-ronda21-psicologos-citas.md. Implementa haiku, revisa opus. 20 min por fase. Nunca push, deploy ni nube.
#   R1: XA1 SQL ‖ XA2 datos TS → R2: XA3 paciente ‖ XA4 chat/paneles ‖ XA5 registro/aprobaciones → R3: XA6 e2e ‖ XA7 docs (cada una: unión + gates + db reset)
#   R4: e2e completa sobre main
#   R5: RA1 base/seguridad ‖ RA2 pantallas (opus) → si alguna DO NOT SHIP: XA8 → e2e → RA3 (hasta 2 vueltas)
main() {
  set -uo pipefail
  MAIN=/home/kerly/Desktop/proyects/activa-gye
  WT=/home/kerly/Desktop/proyects/activa-gye-wt
  LOG="$MAIN/work/out/ronda21.log"
  mkdir -p "$MAIN/work/out" "$MAIN/work/blocks" "$WT"
  cd "$MAIN" || exit 2
  exec 9>"$MAIN/work/out/.ronda21b.lock"; flock -n 9 || { echo "ya está corriendo"; exit 4; }
  INICIO=cd98c91
  say 'RONDA 21b: más agentes en paralelo (pedido de la dueña). R1 sigue; luego R2 con 5 agentes.'
  plan_en_main || exit 3
  # R1 (XA1 ‖ XA2) la lanzó ronda21.sh: espero a que sus dos agentes terminen y copien su informe.
  local n=0
  while { kill -0 845875 2>/dev/null || kill -0 847363 2>/dev/null; } && [ $n -lt 1800 ]; do sleep 5; n=$((n + 5)); done
  ronda "R1 (ya corrida): unir XA1 ‖ XA2" XA1:haiku:4 XA2:haiku:4
  base_main
  ronda "R2: XA3 (paciente) ‖ XA4 (chat) ‖ XA9 (paneles y aprobación automática) ‖ XA5 (registro y aprobaciones) ‖ XA7 (docs)" XA3:haiku:4 XA4:haiku:4 XA9:haiku:4 XA5:haiku:4 XA7:haiku:4
  base_main
  ronda "R3: XA6 (e2e cita y chat) ‖ XA10 (e2e nutri, acceso, registro, fase)" XA6:haiku:4 XA10:haiku:4
  base_main
  e2e_main E2E-RA
  ronda "R5: RA1 (base y seguridad) ‖ RA2 (pantallas paciente) ‖ RA4 (pantallas chat y profesional) — opus" RA1:opus:5 RA2:opus:5 RA4:opus:5
  if ship RA1 && ship RA2 && ship RA4; then
    say 'LISTO: RA1, RA2 y RA4 SHIP. No se publica solo.'
  else
    local vuelta
    for vuelta in 1 2; do
      say "DO NOT SHIP → arreglos XA8 ‖ XA11 y re-revisión RA3 ‖ RA5 (vuelta $vuelta)"
      if [ "$vuelta" = 2 ]; then
        local w; for w in XA8 XA11 RA3 RA5; do
          mv "$MAIN/work/out/$w" "$MAIN/work/out/$w-v1" 2>/dev/null
          git -C "$MAIN" worktree remove --force "$WT/$w" >> "$LOG" 2>&1; git -C "$MAIN" branch -D "t/$w" >> "$LOG" 2>&1
        done
      fi
      ronda "ARREGLO: XA8 (sql, datos, e2e) ‖ XA11 (pantallas, docs)" XA8:haiku:4 XA11:haiku:4
      base_main
      e2e_main E2E-RA2
      ronda "RE-REVISIÓN: RA3 (base) ‖ RA5 (pantallas) — opus" RA3:opus:5 RA5:opus:5
      if ship RA3 && ship RA5; then say 'LISTO: RA3 y RA5 SHIP. No se publica solo.'; break; fi
    done
    { ship RA3 && ship RA5; } || say 'NO SHIP tras 2 vueltas: ver work/out/RA3 y RA5 (queda para la dueña)'
  fi
  resumen
  say 'FIN ronda 21'
}

say() { printf '%s %s\n' "$(date '+%F %T')" "$1" | tee -a "$LOG"; }

# El diseño, el generador y los briefs entran en main para que cada worktree los tenga.
plan_en_main() {
  local files="docs/superpowers/plans/2026-12-04-ronda21-psicologos-citas.md work/gen/briefs_ronda21.py work/ronda21.sh work/ronda21b.sh $(for i in XA1 XA2 XA3 XA4 XA5 XA6 XA7 XA8 XA9 XA10 XA11 RA1 RA2 RA3 RA4 RA5; do printf "work/briefs/%s.md " $i; done)"
  git -C "$MAIN" add $files >> "$LOG" 2>&1 || { say 'no pude preparar el plan en main'; return 1; }
  git -C "$MAIN" diff --cached --quiet || git -C "$MAIN" commit -qm "Plan ronda 21b: más agentes en paralelo (XA9, XA10, XA11, RA4, RA5)" >> "$LOG" 2>&1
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

puerto() { case $1 in XA1) echo 4471;; XA2) echo 4472;; XA3) echo 4473;; XA4) echo 4474;; XA5) echo 4475;; XA6) echo 4476;; XA7) echo 4477;; XA8) echo 4481;; XA9) echo 4482;; XA10) echo 4483;; XA11) echo 4484;; RA4) echo 4485;; RA5) echo 4486;; RA1) echo 4478;; RA2) echo 4479;; RA3) echo 4480;; *) echo 4379;; esac; }

correr() {
  local id=$1 model=$2 budget=$3 dir="$WT/$1" cap=1200
  case $id in RA*) cap=900;; esac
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
  case $1 in RA*) ;; *) return 0;; esac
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
  for t in "$@"; do IFS=: read -r id _ _ <<< "$t"; case $id in RA*) ;; *) unir "$id";; esac; done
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
    echo "# Resumen ronda 21: psicólogos y citas ($(date '+%F %T'))"
    echo; echo '## Commits en main'; git -C "$MAIN" log --oneline "$INICIO..main"
    echo; echo '## Veredictos'
    local r; for r in RA1 RA2 RA4 RA3 RA5; do [ -f "$MAIN/work/out/$r/report.md" ] && echo "- $r:$(veredicto $r)"; done
    echo; echo '## Gates main'; tail -5 "$MAIN/work/out/gate-test.txt" 2>/dev/null
    echo; echo '## Pendiente para publicar (solo con OK de la dueña)'
    echo '- Migración 29 (y 30 si hubo arreglos) en la nube; comprobar con --read-only.'
    echo '- Build con .env.nube → .env.production.local (y devolverlo), wrangler deploy en la cuenta agentpulqora.'
    echo; echo '## Registro'; cat "$LOG"
  } > "$MAIN/work/out/RESUMEN-RONDA21.md"
}

main "$@"

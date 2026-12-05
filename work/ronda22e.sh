#!/usr/bin/env bash
# VITGO — Ronda 22 (05/12/2026): planes por consultas y solicitud de nutricionista con chat: psicólogos con cuenta, citas que aprueba el profesional, chat por cita y aprobación automática.
# Plan: docs/superpowers/plans/2026-12-05-ronda22-consultas-solicitudes.md. Implementa haiku, revisa opus. 20 min por fase. Nunca push, deploy ni nube.
#   R1: XM1 SQL ‖ XM2 datos → R2: XM3 planes ‖ XM4 paciente ‖ XM5 bandeja/chat ‖ XM6 nutri/admin → R3: XM7 e2e ‖ XM8 e2e ‖ XM9 docs
#   R4: e2e completa sobre main
#   R5: RM1 ‖ RM2 ‖ RM4 (opus) → si alguna DO NOT SHIP: XM10 ‖ XM11 → e2e → RM3 ‖ RM5 (hasta 2 vueltas)
main() {
  set -uo pipefail
  MAIN=/home/kerly/Desktop/proyects/activa-gye
  WT=/home/kerly/Desktop/proyects/activa-gye-wt
  LOG="$MAIN/work/out/ronda22.log"
  mkdir -p "$MAIN/work/out" "$MAIN/work/blocks" "$WT"
  cd "$MAIN" || exit 2
  exec 8>"$MAIN/work/out/.ronda22e.lock"; flock -n 8 || { echo "ya está corriendo"; exit 4; }
  say 'RONDA 22e: aprobación automática también para solicitudes de nutricionista (apagada por defecto)'
  plan_en_main || exit 3
  say 'R1e: XL5 (SQL) ‖ XL6 (datos y pantallas) — haiku, 15 min'
  correr XL5 haiku 5 & local p1=$!; sleep 5; correr XL6 haiku 5 & local p2=$!
  wait $p1 $p2
  say 'R1e terminó; espero a que la ronda 22d termine para unir'
  flock 9 true 9>"$MAIN/work/out/.ronda22d.lock"
  unir XL5; unir XL6
  gates_main
  base_main
  e2e_main E2E-RL2
  ronda "R3e: RM12 (base y datos) ‖ RM13 (pantallas) — opus" RM12:opus:5 RM13:opus:5
  if ship RM12 && ship RM13; then say 'LISTO 22e: RM12 y RM13 SHIP. No se publica solo.'; say 'FIN ronda 22e'; return 0; fi
  say 'DO NOT SHIP 22e → arreglos XL7 ([sql]) ‖ XL8 ([front]) y re-revisión'
  ronda "ARREGLO 22e: XL7 ‖ XL8 — haiku" XL7:haiku:5 XL8:haiku:5
  base_main
  e2e_main E2E-RL2
  mv "$MAIN/work/out/RM12" "$MAIN/work/out/RM12.prev"; mv "$MAIN/work/out/RM13" "$MAIN/work/out/RM13.prev"
  local x; for x in RM12 RM13; do git -C "$MAIN" worktree remove --force "$WT/$x" >/dev/null 2>&1; git -C "$MAIN" branch -D "t/$x" >> "$LOG" 2>&1; done
  ronda "RE-REVISIÓN 22e: RM12 ‖ RM13 — opus" RM12:opus:5 RM13:opus:5
  if ship RM12 && ship RM13; then say 'LISTO 22e: RM12 y RM13 SHIP. No se publica solo.'; else say 'NO SHIP 22e: ver work/out/RM12 y RM13'; fi
  say 'FIN ronda 22e'
}

say() { printf '%s %s\n' "$(date '+%F %T')" "$1" | tee -a "$LOG"; }

# El diseño, el generador y los briefs entran en main para que cada worktree los tenga.
plan_en_main() {
  local files="docs/superpowers/plans/2026-12-05-ronda22-consultas-solicitudes.md work/gen/briefs_ronda22.py work/ronda22.sh work/ronda22c.sh work/ronda22d.sh work/gen/briefs_ronda22d.py docs/superpowers/plans/2026-12-05-ronda22e-aprobacion-automatica-solicitudes.md work/ronda22e.sh $(for i in XL5 XL6 XL7 XL8 RM12 RM13; do printf "work/briefs/%s.md " $i; done)"
  git -C "$MAIN" add $files >> "$LOG" 2>&1 || { say 'no pude preparar el plan en main'; return 1; }
  git -C "$MAIN" diff --cached --quiet || git -C "$MAIN" commit -qm "Ronda 22e: plan y briefs (aprobación automática en solicitudes de nutricionista)" >> "$LOG" 2>&1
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

puerto() { case $1 in XM1) echo 4501;; XM2) echo 4502;; XM3) echo 4503;; XM4) echo 4504;; XM5) echo 4505;; XM6) echo 4506;; XM7) echo 4507;; XM8) echo 4508;; XM9) echo 4509;; XM10) echo 4510;; XM11) echo 4511;; RM1) echo 4512;; RM2) echo 4513;; RM3) echo 4514;; RM4) echo 4515;; RM5) echo 4516;; RM6) echo 4517;; RM7) echo 4518;; XL1) echo 4520;; XL2) echo 4521;; XL3) echo 4522;; XL4) echo 4523;; RM8) echo 4524;; RM9) echo 4525;; RM10) echo 4526;; RM11) echo 4527;; XL5) echo 4528;; XL6) echo 4529;; XL7) echo 4530;; XL8) echo 4531;; RM12) echo 4532;; RM13) echo 4533;; *) echo 4519;; esac; }

correr() {
  local id=$1 model=$2 budget=$3 dir="$WT/$1" cap=900
  case $id in RM*) cap=900;; esac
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
  case $1 in RM*) ;; *) return 0;; esac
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
  for t in "$@"; do IFS=: read -r id _ _ <<< "$t"; case $id in RM*) ;; *) unir "$id";; esac; done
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
    echo "# Resumen ronda 22: consultas y solicitudes ($(date '+%F %T'))"
    echo; echo '## Commits en main'; git -C "$MAIN" log --oneline "$INICIO..main"
    echo; echo '## Veredictos'
    local r; for r in RM12 RM13; do [ -f "$MAIN/work/out/$r/report.md" ] && echo "- $r:$(veredicto $r)"; done
    echo; echo '## Gates main'; tail -5 "$MAIN/work/out/gate-test.txt" 2>/dev/null
    echo; echo '## Pendiente para publicar (solo con OK de la dueña)'
    echo '- Migración 31 (y 32 si hubo arreglos) en la nube; comprobar con --read-only.'
    echo '- Build con .env.nube → .env.production.local (y devolverlo), wrangler deploy en la cuenta agentpulqora.'
    echo; echo '## Registro'; cat "$LOG"
  } > "$MAIN/work/out/RESUMEN-RONDA22.md"
}

main "$@"

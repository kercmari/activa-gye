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
  exec 9>"$MAIN/work/out/.ronda22.lock"; flock -n 9 || { echo "ya está corriendo"; exit 4; }
  INICIO=$(git -C "$MAIN" rev-parse HEAD)
  say 'INICIO ronda 22 (planes por consultas y solicitud de nutricionista con chat)'
  plan_en_main || exit 3
  base_main
  ronda "R1: XM1 (SQL) ‖ XM2 (datos TS)" XM1:haiku:4 XM2:haiku:4
  base_main
  ronda "R2: XM3 (planes) ‖ XM4 (paciente) ‖ XM5 (bandeja y chat) ‖ XM6 (nutri y admin)" XM3:haiku:4 XM4:haiku:4 XM5:haiku:4 XM6:haiku:4
  base_main
  ronda "R3: XM7 (e2e consultas) ‖ XM8 (e2e solicitudes) ‖ XM9 (docs)" XM7:haiku:4 XM8:haiku:4 XM9:haiku:4
  base_main
  e2e_main E2E-RM
  ronda "R5: RM1 (base y seguridad) ‖ RM2 (pantallas paciente) ‖ RM4 (pantallas nutri y admin) — opus" RM1:opus:5 RM2:opus:5 RM4:opus:5
  if ship RM1 && ship RM2 && ship RM4; then
    say 'LISTO: RM1, RM2 y RM4 SHIP. No se publica solo.'
  else
    local vuelta
    for vuelta in 1 2; do
      say "DO NOT SHIP → arreglos XM10 ‖ XM11 y re-revisión RM3 ‖ RM5 (vuelta $vuelta)"
      if [ "$vuelta" = 2 ]; then
        local w; for w in XM10 XM11 RM3 RM5; do
          mv "$MAIN/work/out/$w" "$MAIN/work/out/$w-v1" 2>/dev/null
          git -C "$MAIN" worktree remove --force "$WT/$w" >> "$LOG" 2>&1; git -C "$MAIN" branch -D "t/$w" >> "$LOG" 2>&1
        done
      fi
      ronda "ARREGLO: XM10 (sql, datos, e2e) ‖ XM11 (pantallas, docs)" XM10:haiku:4 XM11:haiku:4
      base_main
      e2e_main E2E-RM2
      ronda "RE-REVISIÓN: RM3 (base) ‖ RM5 (pantallas) — opus" RM3:opus:5 RM5:opus:5
      if ship RM3 && ship RM5; then say 'LISTO: RM3 y RM5 SHIP. No se publica solo.'; break; fi
    done
    { ship RM3 && ship RM5; } || say 'NO SHIP tras 2 vueltas: ver work/out/RM3 y RM5 (queda para la dueña)'
  fi
  resumen
  say 'FIN ronda 22'
}

say() { printf '%s %s\n' "$(date '+%F %T')" "$1" | tee -a "$LOG"; }

# El diseño, el generador y los briefs entran en main para que cada worktree los tenga.
plan_en_main() {
  local files="docs/superpowers/plans/2026-12-05-ronda22-consultas-solicitudes.md work/gen/briefs_ronda22.py work/ronda22.sh src/App.tsx src/pages/solicitudes src/pages/admin/AdminSolicitudesPage.tsx $(for i in XM1 XM2 XM3 XM4 XM5 XM6 XM7 XM8 XM9 XM10 XM11 RM1 RM2 RM3 RM4 RM5; do printf "work/briefs/%s.md " $i; done)"
  git -C "$MAIN" add $files >> "$LOG" 2>&1 || { say 'no pude preparar el plan en main'; return 1; }
  git -C "$MAIN" diff --cached --quiet || git -C "$MAIN" commit -qm "Plan ronda 22: planes por consultas y solicitud de nutricionista con chat (rutas con esqueletos)" >> "$LOG" 2>&1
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

puerto() { case $1 in XM1) echo 4501;; XM2) echo 4502;; XM3) echo 4503;; XM4) echo 4504;; XM5) echo 4505;; XM6) echo 4506;; XM7) echo 4507;; XM8) echo 4508;; XM9) echo 4509;; XM10) echo 4510;; XM11) echo 4511;; RM1) echo 4512;; RM2) echo 4513;; RM3) echo 4514;; RM4) echo 4515;; RM5) echo 4516;; *) echo 4519;; esac; }

correr() {
  local id=$1 model=$2 budget=$3 dir="$WT/$1" cap=1200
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
    local r; for r in RM1 RM2 RM4 RM3 RM5; do [ -f "$MAIN/work/out/$r/report.md" ] && echo "- $r:$(veredicto $r)"; done
    echo; echo '## Gates main'; tail -5 "$MAIN/work/out/gate-test.txt" 2>/dev/null
    echo; echo '## Pendiente para publicar (solo con OK de la dueña)'
    echo '- Migración 31 (y 32 si hubo arreglos) en la nube; comprobar con --read-only.'
    echo '- Build con .env.nube → .env.production.local (y devolverlo), wrangler deploy en la cuenta agentpulqora.'
    echo; echo '## Registro'; cat "$LOG"
  } > "$MAIN/work/out/RESUMEN-RONDA22.md"
}

main "$@"

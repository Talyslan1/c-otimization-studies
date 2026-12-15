import type { APIRoute } from 'astro';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdtemp, writeFile, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

const execFileAsync = promisify(execFile);

export const prerender = false;

const benchC = String.raw`#define _POSIX_C_SOURCE 200809L
#include <stdio.h>
#include <stdint.h>
#include <stdlib.h>
#include <time.h>

#define N 1000000
#define REP 11

static float x[N];
static float y[N];

void saxpy(float *restrict y, const float *restrict x, float a, int n) {
    for (int i = 0; i < n; i++) y[i] = a * x[i] + y[i];
}

static double agora_ms(void) {
    struct timespec ts;
    clock_gettime(CLOCK_MONOTONIC, &ts);
    return ts.tv_sec * 1000.0 + ts.tv_nsec / 1.0e6;
}

static int cmp_double(const void *p, const void *q) {
    double a = *(const double *)p, b = *(const double *)q;
    return (a > b) - (a < b);
}

int main(void) {
    for (int i = 0; i < N; i++) {
        x[i] = (float)(i % 97) * 0.01f;
        y[i] = (float)(i % 31) * 0.02f;
    }
    saxpy(y, x, 1.0001f, N);
    double tempos[REP];
    for (int r = 0; r < REP; r++) {
        double t0 = agora_ms();
        saxpy(y, x, 1.0001f, N);
        double t1 = agora_ms();
        tempos[r] = t1 - t0;
    }
    double soma = 0.0;
    for (int i = 0; i < N; i++) soma += (double)y[i];
    qsort(tempos, REP, sizeof(double), cmp_double);
    printf("checksum=%.6f median_ms=%.3f min_ms=%.3f max_ms=%.3f\n",
           soma, tempos[REP / 2], tempos[0], tempos[REP - 1]);
    return 0;
}
`;

const dceC = String.raw`#include <stdio.h>

int computa(int x) {
    int a = 3 * 4;
    int b = a + 8;
    int c = b * 2;
    int d = b + 100;
    return x + c;
}

int main(void) {
    printf("%d\n", computa(2));
    return 0;
}
`;

function parseTextBytes(out: string): number {
  const lines = out.trim().split('\n');
  if (lines.length < 2) return 0;
  const cols = lines[1].trim().split(/\s+/);
  return Number(cols[0]) || 0;
}

function extractComputaAsm(asm: string): string {
  const lines = asm.split('\n');
  const out: string[] = [];
  let inside = false;
  for (const raw of lines) {
    const line = raw.trimEnd();
    if (/^computa:\s*$/.test(line)) {
      inside = true;
      continue;
    }
    if (!inside) continue;
    if (/^\s*\.size\s+computa/.test(line)) break;
    if (/^\s*\.(cfi|LFB|LFE|loc|file|ident|section|text|globl|type|p2align|align)/.test(line)) continue;
    if (!line.trim()) continue;
    out.push(line);
  }
  return out.join('\n');
}

export const GET: APIRoute = async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'otim-deck-'));
  const headers = { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' };

  try {
    await writeFile(path.join(dir, 'bench.c'), benchC);
    await writeFile(path.join(dir, 'dce.c'), dceC);

    const gccRes = await execFileAsync('gcc', ['--version'], { timeout: 8000 });
    const gccVersion = gccRes.stdout.split('\n')[0].trim();

    let cpu = 'processador local';
    try {
      const cpuinfo = await readFile('/proc/cpuinfo', 'utf8');
      const match = cpuinfo.match(/^model name\s*:\s*(.+)$/m);
      if (match) cpu = match[1].trim();
    } catch {
      /* ignore */
    }

    const levels = [];
    for (const code of ['O0', 'O1', 'O2', 'O3'] as const) {
      const level = `-${code}`;
      const benchBin = path.join(dir, `bench_${code}`);

      await execFileAsync('gcc', [
        '-std=c11', '-Wall', '-Wextra', level,
        path.join(dir, 'bench.c'), '-o', benchBin,
      ], { cwd: dir, timeout: 15000 });

      const sizeRes = await execFileAsync('size', [benchBin], { cwd: dir, timeout: 8000 });
      const textBytes = parseTextBytes(sizeRes.stdout);

      let runOut = '';
      try {
        const pinned = await execFileAsync('taskset', ['-c', '0', benchBin], { cwd: dir, timeout: 12000 });
        runOut = pinned.stdout;
      } catch {
        const plain = await execFileAsync(benchBin, [], { cwd: dir, timeout: 12000 });
        runOut = plain.stdout;
      }

      const checksum = runOut.match(/checksum=([\d.]+)/)?.[1] ?? '';
      const medianMs = Number(runOut.match(/median_ms=([\d.]+)/)?.[1] ?? '0');

      const asmRes = await execFileAsync('gcc', [
        '-std=c11', level, '-S', path.join(dir, 'dce.c'), '-o', '-',
      ], { cwd: dir, timeout: 15000 });
      const asm = extractComputaAsm(asmRes.stdout);

      levels.push({
        level,
        code,
        medianMs: Number(medianMs.toFixed(3)),
        textBytes,
        checksum,
        asm,
      });
    }

    return new Response(JSON.stringify({ ok: true, gcc: gccVersion, cpu, levels }), {
      status: 200,
      headers,
    });
  } catch (err) {
    return new Response(JSON.stringify({
      ok: false,
      error: err instanceof Error ? err.message : String(err),
    }), { status: 500, headers });
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
};

import { evaluateBoard } from './evaluator';
import { chooseBotMove } from './search';
import type {
  AiDrawEvalInput,
  AiMoveChoice,
  AiSearchOptions,
  AiWorkerRequest,
  AiWorkerResponse,
  BotLevel,
  BotProfile,
} from './types';
import type { GameState } from '../rules';

export * from './types';
export { moveToUci } from './wniBook';

export const BOT_PROFILES: Record<BotLevel, BotProfile> = {
  easy: {
    id: 'easy',
    name: 'Mudah',
    nickname: 'Si Bocil',
    emoji: '🤪',
    eloFeel: '~400–600',
    description: 'Sering blunder, suka dorong pion, ~30% langkah acak.',
  },
  medium: {
    id: 'medium',
    name: 'Sedang',
    nickname: 'Si Tetangga',
    emoji: '🙂',
    eloFeel: '~800–1000',
    description: 'Dasar cukup rapi, tapi masih rentan jebakan 2 langkah.',
  },
  hard: {
    id: 'hard',
    name: 'Susah',
    nickname: 'Si Master',
    emoji: '😤',
    eloFeel: '~1300–1500',
    description: 'Opening standar, taktik tajam, menghukum blunder.',
  },
  wni: {
    id: 'wni',
    name: 'WNI',
    nickname: 'Si Paling WNI',
    emoji: '🇮🇩🔥',
    eloFeel: '~1800–2000+',
    description: 'Opening gambit/unorthodox, agresif, psikologis & variatif.',
  },
};

let workerInstance: Worker | null = null;
let nextRequestId = 1;

function getAiWorker(): Worker | null {
  if (typeof window === 'undefined' || typeof Worker === 'undefined') return null;
  if (!workerInstance) {
    try {
      workerInstance = new Worker(new URL('./aiWorker.ts', import.meta.url), {
        type: 'module',
      });
    } catch {
      return null;
    }
  }
  return workerInstance;
}

export function requestAiMove(
  state: GameState,
  options: AiSearchOptions,
  signal?: AbortSignal
): Promise<AiMoveChoice | null> {
  const minDelayMs =
    options.level === 'easy'
      ? 350
      : options.level === 'medium'
      ? 420
      : options.level === 'hard'
      ? 480
      : 520;

  const startedAt = performance.now();
  const worker = getAiWorker();

  const computePromise = new Promise<AiMoveChoice | null>((resolve) => {
    if (signal?.aborted) {
      resolve(null);
      return;
    }

    if (!worker) {
      // Non-worker async fallback
      window.setTimeout(() => {
        if (signal?.aborted) {
          resolve(null);
          return;
        }
        resolve(chooseBotMove(state, options));
      }, 20);
      return;
    }

    const requestId = nextRequestId++;

    const cleanup = () => {
      worker.removeEventListener('message', handleMessage);
      worker.removeEventListener('error', handleError);
      signal?.removeEventListener('abort', handleAbort);
    };

    const handleAbort = () => {
      cleanup();
      resolve(null);
    };

    const handleMessage = (event: MessageEvent<AiWorkerResponse>) => {
      if (event.data.requestId !== requestId) return;
      cleanup();
      resolve(event.data.choice);
    };

    const handleError = () => {
      cleanup();
      if (signal?.aborted) {
        resolve(null);
        return;
      }
      resolve(chooseBotMove(state, options));
    };

    signal?.addEventListener('abort', handleAbort);
    worker.addEventListener('message', handleMessage);
    worker.addEventListener('error', handleError);

    const payload: AiWorkerRequest = { requestId, state, options };
    worker.postMessage(payload);
  });

  return computePromise.then((choice) => {
    if (!choice || signal?.aborted) return null;
    const elapsed = performance.now() - startedAt;
    const remainingMinDelay = Math.max(0, minDelayMs - elapsed);
    if (remainingMinDelay === 0) return choice;

    return new Promise<AiMoveChoice | null>((resolve) => {
      const timer = window.setTimeout(() => {
        resolve(signal?.aborted ? null : choice);
      }, remainingMinDelay);
      signal?.addEventListener(
        'abort',
        () => {
          window.clearTimeout(timer);
          resolve(null);
        },
        { once: true }
      );
    });
  });
}

export function shouldAiAcceptDraw({ state, botColor, level }: AiDrawEvalInput): boolean {
  if (state.fullmoveNumber < 8) return false;
  const score = evaluateBoard(state.board, botColor, level);
  // Bot accepts if clearly losing or dead even late in the game
  if (score <= -250) return true;
  if (state.fullmoveNumber >= 25 && Math.abs(score) <= 45) return true;
  return false;
}

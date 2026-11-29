import { chooseBotMove } from './search';
import type { AiWorkerRequest, AiWorkerResponse } from './types';

self.onmessage = (event: MessageEvent<AiWorkerRequest>) => {
  const { requestId, state, options } = event.data;
  try {
    const choice = chooseBotMove(state, options);
    const response: AiWorkerResponse = { requestId, choice };
    self.postMessage(response);
  } catch (err) {
    const response: AiWorkerResponse = {
      requestId,
      choice: null,
      error: err instanceof Error ? err.message : 'AI search failed',
    };
    self.postMessage(response);
  }
};

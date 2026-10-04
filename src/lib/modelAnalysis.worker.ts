import { analyzeModel, type AnalysisInput } from './modelAnalysis';

self.onmessage = (event: MessageEvent<AnalysisInput>) => {
  try { self.postMessage({ result: analyzeModel(event.data) }); }
  catch (error) { self.postMessage({ error: error instanceof Error ? error.message : 'Model analysis could not finish.' }); }
};

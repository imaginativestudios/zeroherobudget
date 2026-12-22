/**
 * Batch AI Categorization Utility
 * 
 * Handles batch categorization of transactions using the categorize-transaction edge function.
 * Processes sequentially with delays to respect rate limits.
 */

import { supabase } from '@/integrations/supabase/client';
import { getAllCategoryNames } from '@/lib/categoryRegistry';

export interface CategorizationResult {
  duplicateKey: string;
  suggestedCategory: string;
  error?: string | undefined;
}

const DELAY_BETWEEN_REQUESTS_MS = 200;

type SingleResult =
  | { kind: 'categorized'; category: string }
  | { kind: 'skipped' }
  | { kind: 'rate-limited' };

async function categorizeSingleTransaction(
  description: string,
  amount?: number | undefined
): Promise<SingleResult> {
  try {
    const { data, error } = await supabase.functions.invoke('categorize-transaction', {
      body: { description, amount },
    });
    if (error) {
      // A 429 used to be swallowed as a null and counted as "no suggestion", so
      // a bulk import quietly categorized the first few rows and abandoned the
      // rest while still reporting success. Surface it instead.
      const status = (error as { context?: { status?: number | undefined }, status?: number | undefined }).context?.status
        ?? (error as { status?: number | undefined }).status;
      if (status === 429) return { kind: 'rate-limited' };
      console.error('Categorization error:', error);
      return { kind: 'skipped' };
    }
    return data?.category
      ? { kind: 'categorized', category: data.category }
      : { kind: 'skipped' };
  } catch (error) {
    console.error('Error calling categorization function:', error);
    return { kind: 'skipped' };
  }
}

function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

export interface TransactionToCategorize {
  duplicateKey: string;
  description: string;
  rawText: string;
  amount: number;
  flow: 'in' | 'out';
}

export interface BatchCategorizationProgress {
  current: number;
  total: number;
  currentDescription: string;
}

export interface BatchCategorizationOutcome {
  results: Map<string, string>;
  /** Rows we never got to, because the server started refusing requests. */
  notAttempted: number;
  /** True when the run stopped early rather than finishing the list. */
  stoppedEarly: boolean;
}

export async function batchCategorizeTransactions(
  transactions: TransactionToCategorize[],
  onProgress?: ((progress: BatchCategorizationProgress) => void) | undefined
): Promise<BatchCategorizationOutcome> {
  const results = new Map<string, string>();
  const toCategorize = transactions.filter(t => t.flow === 'out');
  
  for (let i = 0; i < toCategorize.length; i++) {
    const transaction = toCategorize[i]!;
    if (onProgress) {
      onProgress({
        current: i + 1,
        total: toCategorize.length,
        currentDescription: transaction.description.slice(0, 30),
      });
    }
    const textForCategorization = transaction.rawText || transaction.description;
    const outcome = await categorizeSingleTransaction(
      textForCategorization,
      transaction.amount
    );
    if (outcome.kind === 'rate-limited') {
      // Stop rather than hammering a server that is already refusing us, and
      // tell the caller how much of the list went untouched.
      return {
        results,
        notAttempted: toCategorize.length - i,
        stoppedEarly: true,
      };
    }
    if (outcome.kind === 'categorized') {
      results.set(transaction.duplicateKey, outcome.category);
    }
    if (i < toCategorize.length - 1) {
      await delay(DELAY_BETWEEN_REQUESTS_MS);
    }
  }
  return { results, notAttempted: 0, stoppedEarly: false };
}

/**
 * Categories available in the system — derived from the central registry.
 */
export const BUDGET_CATEGORIES = getAllCategoryNames();

export type BudgetCategory = string;

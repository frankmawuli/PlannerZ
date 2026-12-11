import { Queue } from "bullmq";
import { getRedis } from "@/lib/redis";

export const GENERATION_QUEUE = "plan-generation";
export const GENERATION_ATTEMPTS = 3;

let queue: Queue | undefined;

function getQueue(): Queue {
  queue ??= new Queue(GENERATION_QUEUE, {
    connection: getRedis(),
    defaultJobOptions: {
      attempts: GENERATION_ATTEMPTS,
      backoff: { type: "exponential", delay: 5000 },
      removeOnComplete: 1000,
      removeOnFail: 5000,
    },
  });
  return queue;
}

/** jobId = runId, so enqueueing the same run twice is a no-op. */
export async function enqueueGeneration(runId: string): Promise<void> {
  await getQueue().add("generate", { runId }, { jobId: runId });
}

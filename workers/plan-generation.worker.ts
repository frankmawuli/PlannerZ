import "dotenv/config";
import { Worker } from "bullmq";
import { logger } from "@/lib/logger";
import { prisma } from "@/lib/prisma";
import { getRedis } from "@/lib/redis";
import { processPlanGeneration } from "@/modules/ai-planner/service";
import { GENERATION_ATTEMPTS, GENERATION_QUEUE } from "@/services/generation/queue";

const worker = new Worker<{ runId: string }>(
  GENERATION_QUEUE,
  async (job) => processPlanGeneration(job.data.runId),
  { connection: getRedis(), concurrency: 2 },
);

worker.on("completed", (job) => logger.info({ runId: job.data.runId }, "Plan generation completed"));

worker.on("failed", async (job, error) => {
  if (!job) return;
  const final = job.attemptsMade >= (job.opts.attempts ?? GENERATION_ATTEMPTS);
  logger.error({ runId: job.data.runId, attempt: job.attemptsMade, final, err: error.message }, "Plan generation failed");
  await prisma.generationRun
    .update({
      where: { id: job.data.runId },
      data: { status: final ? "failed" : "queued", errorMessage: error.message.slice(0, 2000), finishedAt: final ? new Date() : null },
    })
    .catch((e) => logger.error({ err: e }, "Could not record run failure"));
});

async function shutdown() {
  await worker.close();
  await prisma.$disconnect();
  process.exit(0);
}
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
logger.info("Plan generation worker started");

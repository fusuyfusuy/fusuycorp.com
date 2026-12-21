import type { VirtualJob } from './types.ts';

export class ProcessManager {
  private jobs: Map<number, VirtualJob> = new Map();
  private nextPid = 1001;
  private currentForegroundController: AbortController | null = null;

  createForegroundContext(): { controller: AbortController; signal: AbortSignal } {
    if (this.currentForegroundController) {
      this.currentForegroundController.abort('New foreground command launched');
    }
    this.currentForegroundController = new AbortController();
    return {
      controller: this.currentForegroundController,
      signal: this.currentForegroundController.signal
    };
  }

  abortForeground(): boolean {
    if (this.currentForegroundController) {
      this.currentForegroundController.abort('SIGINT');
      this.currentForegroundController = null;
      return true;
    }
    return false;
  }

  spawn(cmd: string, runner: (signal: AbortSignal) => Promise<void>): number {
    const pid = this.nextPid++;
    const controller = new AbortController();
    const job: VirtualJob = {
      pid,
      cmd,
      status: 'running',
      controller,
      startTime: Date.now()
    };

    this.jobs.set(pid, job);

    runner(controller.signal)
      .then(() => {
        job.status = 'done';
      })
      .catch(() => {
        job.status = 'aborted';
      });

    return pid;
  }

  kill(pid: number): boolean {
    const job = this.jobs.get(pid);
    if (!job || job.status !== 'running') return false;
    job.controller.abort('SIGTERM');
    job.status = 'aborted';
    return true;
  }

  listJobs(): VirtualJob[] {
    // Return all currently running or recently stopped jobs
    return Array.from(this.jobs.values()).filter(j => j.status === 'running');
  }

  getAllJobs(): VirtualJob[] {
    return Array.from(this.jobs.values());
  }
}

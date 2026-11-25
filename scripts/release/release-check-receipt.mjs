const workflow = 'release-check.yml';
const aggregateJob = 'Verify release evidence';
const fullSha = /^[a-f0-9]{40}$/;

async function* successfulRuns({github, owner, repo, branch, sha}) {
  const query = {owner, repo, workflow_id: workflow, branch, event: 'workflow_dispatch', status: 'success', per_page: 50};
  if (sha) query.head_sha = sha;
  for await (const {data: runs} of github.paginate.iterator(github.rest.actions.listWorkflowRuns, query)) {
    for (const run of runs) {
      if (run.event !== 'workflow_dispatch' || run.head_branch !== branch || run.conclusion !== 'success' ||
        !fullSha.test(run.head_sha) || (sha && run.head_sha !== sha)) continue;
      const jobs = await github.paginate(github.rest.actions.listJobsForWorkflowRun, {owner, repo, run_id: run.id, per_page: 100});
      if (jobs.some(job => job.name === aggregateJob && job.conclusion === 'success')) yield run;
    }
  }
}

export async function requireReleaseCheck({github, owner, repo, branch, sha, allowEarlierCut = false}) {
  if (!branch || !fullSha.test(sha)) throw new Error('A release check lookup needs a branch and full commit SHA.');
  const query = {github, owner, repo, branch};
  for await (const run of successfulRuns({...query, sha})) {
    return {id: run.id, attempt: run.run_attempt, url: run.html_url, branch, sha};
  }

  const message = `No passing ${workflow} release check on ${branch} at ${sha}.`;
  if (allowEarlierCut) {
    // A newer run can be detached from the current branch after a force push.
    const {data: ref} = await github.rest.git.getRef({owner, repo, ref: `heads/${branch}`});
    for await (const run of successfulRuns(query)) {
      if (run.head_sha !== ref.object.sha) {
        try {
          const {data: comparison} = await github.rest.repos.compareCommitsWithBasehead({owner, repo, basehead: `${run.head_sha}...${ref.object.sha}`, per_page: 1});
          if (comparison.status !== 'ahead') continue;
        } catch (error) {
          if (error.status === 404) continue;
          throw error;
        }
      }
      throw new Error(`${message} Latest passing cut still on ${branch}: ${run.head_sha} (${run.html_url}).`);
    }
  }
  throw new Error(message);
}

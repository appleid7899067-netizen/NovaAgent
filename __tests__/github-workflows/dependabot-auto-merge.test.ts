// @vitest-environment node
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const repoRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../..",
);

const workflow = readFileSync(
  path.join(repoRoot, ".github/workflows/dependabot-auto-merge.yml"),
  "utf-8",
);

function section(name: string, nextName: string): string {
  const match = workflow.match(
    new RegExp(`^${name}:\\n([\\s\\S]*?)\\n${nextName}:`, "m"),
  );
  expect(match, `missing ${name}: section`).toBeTruthy();
  return match![1];
}

describe("Dependabot auto-merge workflow", () => {
  it("runs from workflow_run so Dependabot's read-only token is not a problem", () => {
    const triggers = section("on", "permissions");

    expect(triggers).toContain("workflow_run:");
    expect(triggers).toContain("workflows: [CI]");
    expect(triggers).toContain("types: [completed]");
    // pull_request_target runs with a writable token in the base repository,
    // which is only safe while no PR code is touched.
    expect(triggers).not.toContain("pull_request_target:");
    expect(triggers).not.toContain("pull_request:");
  });

  it("never checks out or executes pull request code", () => {
    expect(workflow).not.toContain("actions/checkout");
    expect(workflow).toContain("github.event.workflow_run.head_sha");
  });

  it("only merges successful CI runs for same-repo Dependabot PRs", () => {
    expect(workflow).toContain(
      "github.event.workflow_run.conclusion == 'success'",
    );
    expect(workflow).toContain(
      "github.event.workflow_run.event == 'pull_request'",
    );
    expect(workflow).toContain('"$author" != "dependabot[bot]"');
    expect(workflow).toContain('"$head_repo" != "$GITHUB_REPOSITORY"');
    expect(workflow).toContain('"$head_sha" != "$TESTED_SHA"');
  });

  it("waits for every check and merges only the tested commit", () => {
    expect(workflow).toContain('gh pr checks "$PR_NUMBER"');
    expect(workflow).toContain("--json name,workflow,bucket");
    expect(workflow).toContain('select(.bucket == "pending")');
    expect(workflow).toContain("--squash");
    expect(workflow).toContain('--match-head-commit "$TESTED_SHA"');
    expect(workflow).toContain("contents: write");
    expect(workflow).toContain("pull-requests: write");
  });

  it("excludes only registry-publishing workflows from the gate", () => {
    const waitStep = workflow.match(
      /- name: Wait for every check[\s\S]*?(?=\n {6}- name:)/,
    )?.[0];

    expect(waitStep).toBeTruthy();
    // Docker pushes to the upstream org's GHCR, which a fork cannot do, so it
    // must not hold a dependency bump open forever.
    expect(waitStep).toContain('IGNORED_WORKFLOWS: "Docker"');
    expect(waitStep).toContain("($skip | index($w) | not)");
  });
});

// src/index.ts
import { readFileSync as readFileSync4 } from "fs";
import { resolve } from "path";

// src/json.ts
var isRecord = (value) => typeof value === "object" && value !== null && !Array.isArray(value);
var readPath = (value, path) => path.reduce((current, key) => isRecord(current) ? current[key] : void 0, value);
function readString(value, path, source) {
  const found = readPath(value, path);
  if (typeof found !== "string" || found === "") {
    throw new Error(`${source} has no "${path.join(".")}".`);
  }
  return found;
}
function readNumber(value, path, source) {
  const found = readPath(value, path);
  if (typeof found !== "number") {
    throw new Error(`${source} has no "${path.join(".")}".`);
  }
  return found;
}

// src/event.ts
var EVENT_KINDS = { pullRequest: "pull_request", push: "push", other: "other" };
var EVENT_PAYLOAD = "The event payload";
function readVariable(environment, name) {
  const value = environment[name];
  if (value === void 0 || value === "") {
    throw new Error(`${name} is not set. Run the action in a GitHub Actions workflow.`);
  }
  return value;
}
function parseEvent(name, payload, environment) {
  if (name === EVENT_KINDS.pullRequest) {
    return {
      kind: EVENT_KINDS.pullRequest,
      number: readNumber(payload, ["pull_request", "number"], EVENT_PAYLOAD),
      baseSha: readString(payload, ["pull_request", "base", "sha"], EVENT_PAYLOAD)
    };
  }
  if (name === EVENT_KINDS.push) {
    return {
      kind: EVENT_KINDS.push,
      ref: readString(payload, ["ref"], EVENT_PAYLOAD),
      sha: readVariable(environment, "GITHUB_SHA"),
      defaultBranch: readString(payload, ["repository", "default_branch"], EVENT_PAYLOAD)
    };
  }
  return { kind: EVENT_KINDS.other, name };
}
function readRepository(environment) {
  const [owner, name, ...rest] = readVariable(environment, "GITHUB_REPOSITORY").split("/");
  if (owner === void 0 || name === void 0 || rest.length > 0) {
    throw new Error("GITHUB_REPOSITORY must look like owner/name.");
  }
  return { owner, name, apiUrl: readVariable(environment, "GITHUB_API_URL") };
}
var isPushToDefaultBranch = (event) => event.kind === EVENT_KINDS.push && event.ref === `refs/heads/${event.defaultBranch}`;

// src/github-client.ts
var GitHubRequestError = class extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
    this.name = "GitHubRequestError";
  }
  status;
};
var PERMISSION_DENIED_STATUSES = [401, 403, 404];
var NOT_FOUND_STATUS = 404;
var PAGE_SIZE = 100;
var RESPONSE = "The GitHub API response";
var encodePath = (path) => path.split("/").map(encodeURIComponent).join("/");
var toArray = (value) => Array.isArray(value) ? value : [];
var toAuthor = (value) => {
  const login = readPath(value, ["login"]);
  const type = readPath(value, ["type"]);
  return typeof login === "string" && typeof type === "string" ? { login, type } : void 0;
};
var toIssueComment = (value) => ({
  id: readNumber(value, ["id"], RESPONSE),
  body: isRecord(value) && typeof value.body === "string" ? value.body : "",
  author: toAuthor(readPath(value, ["user"]))
});
var toPullRequestLink = (value) => ({
  number: readNumber(value, ["number"], RESPONSE),
  url: readString(value, ["html_url"], RESPONSE)
});
function createRestGitHubClient({ repository, token }) {
  const repositoryPath = `/repos/${repository.owner}/${repository.name}`;
  async function request(method, path, body) {
    const response = await fetch(`${repository.apiUrl}${path}`, {
      method,
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json"
      },
      ...body === void 0 ? {} : { body: JSON.stringify(body) }
    });
    const text = await response.text();
    if (!response.ok) {
      throw new GitHubRequestError(
        response.status,
        `${method} ${path} returned ${response.status}: ${text}`
      );
    }
    return text === "" ? void 0 : JSON.parse(text);
  }
  const inRepository = (path) => `${repositoryPath}${path}`;
  async function listIssueComments(issueNumber) {
    const comments = [];
    for (let page = 1; ; page += 1) {
      const response = await request(
        "GET",
        inRepository(`/issues/${issueNumber}/comments?per_page=${PAGE_SIZE}&page=${page}`)
      );
      const pageComments = toArray(response).map(toIssueComment);
      comments.push(...pageComments);
      if (pageComments.length < PAGE_SIZE) {
        return comments;
      }
    }
  }
  async function findOrUndefined(read) {
    try {
      return await read();
    } catch (error) {
      if (error instanceof GitHubRequestError && error.status === NOT_FOUND_STATUS) {
        return void 0;
      }
      throw error;
    }
  }
  return {
    listIssueComments,
    async createIssueComment(issueNumber, body) {
      await request("POST", inRepository(`/issues/${issueNumber}/comments`), { body });
    },
    async updateIssueComment(commentId, body) {
      await request("PATCH", inRepository(`/issues/comments/${commentId}`), { body });
    },
    async findBranchSha(branch) {
      return findOrUndefined(async () => {
        const response = await request("GET", inRepository(`/git/ref/heads/${encodePath(branch)}`));
        return readString(response, ["object", "sha"], RESPONSE);
      });
    },
    async createBranch(branch, sha) {
      await request("POST", inRepository("/git/refs"), { ref: `refs/heads/${branch}`, sha });
    },
    async resetBranch(branch, sha) {
      await request("PATCH", inRepository(`/git/refs/heads/${encodePath(branch)}`), {
        sha,
        force: true
      });
    },
    async updateFile({ path, branch, content, blobSha, message }) {
      await request("PUT", inRepository(`/contents/${encodePath(path)}`), {
        message,
        content: Buffer.from(content, "utf8").toString("base64"),
        sha: blobSha,
        branch
      });
    },
    async findOpenPullRequest(head, base) {
      const query = new URLSearchParams({
        state: "open",
        head: `${repository.owner}:${head}`,
        base
      });
      const response = await request("GET", inRepository(`/pulls?${query.toString()}`));
      const [first] = toArray(response);
      return first === void 0 ? void 0 : toPullRequestLink(first);
    },
    async createPullRequest(pullRequest) {
      const response = await request("POST", inRepository("/pulls"), pullRequest);
      return toPullRequestLink(response);
    },
    async updatePullRequestBody(pullNumber, body) {
      await request("PATCH", inRepository(`/pulls/${pullNumber}`), { body });
    },
    async closePullRequest(pullNumber) {
      await request("PATCH", inRepository(`/pulls/${pullNumber}`), { state: "closed" });
    }
  };
}

// src/suppressions.ts
var PLUGIN_PREFIX_END = "/";
var isCount = (value) => typeof value === "number" && Number.isInteger(value) && value >= 0;
function parseRuleEntry(file, rule, value, source) {
  const count = isRecord(value) ? value.count : void 0;
  if (!isCount(count)) {
    throw new Error(`${source}: "${file}" > "${rule}" needs a whole-number "count".`);
  }
  return { file, rule, count };
}
function parseFileEntries(file, value, source) {
  if (!isRecord(value)) {
    throw new Error(`${source}: "${file}" needs an object of rules.`);
  }
  return Object.entries(value).map(([rule, entry]) => parseRuleEntry(file, rule, entry, source));
}
function parseSuppressions(text, source) {
  const parsed = JSON.parse(text);
  if (!isRecord(parsed)) {
    throw new Error(`${source} is not an ESLint suppressions file: it needs an object of files.`);
  }
  return Object.entries(parsed).flatMap(([file, rules]) => parseFileEntries(file, rules, source));
}
var parseRuleFilter = (text) => text.split(/[\s,]+/).map((rule) => rule.trim()).filter((rule) => rule !== "");
var matchesFilterEntry = (rule, entry) => entry.endsWith(PLUGIN_PREFIX_END) ? rule.startsWith(entry) : rule === entry;
var isSelected = (rule, filter) => filter.length === 0 || filter.some((entry) => matchesFilterEntry(rule, entry));
var selectRules = (suppressions, filter) => suppressions.filter((entry) => isSelected(entry.rule, filter));
var totalCount = (suppressions) => suppressions.reduce((total, entry) => total + entry.count, 0);
function countBy(suppressions, key) {
  const counts = /* @__PURE__ */ new Map();
  for (const entry of suppressions) {
    counts.set(key(entry), (counts.get(key(entry)) ?? 0) + entry.count);
  }
  return counts;
}

// src/inputs.ts
var UNPRUNED_POLICIES = { fail: "fail", warn: "warn" };
var TRUE_VALUES = ["true", "True", "TRUE"];
var FALSE_VALUES = ["false", "False", "FALSE"];
var environmentName = (input) => `INPUT_${input.replaceAll(" ", "_").toUpperCase()}`;
var readOptionalInput = (environment, input) => environment[environmentName(input)]?.trim() ?? "";
function readInput(environment, input) {
  const value = readOptionalInput(environment, input);
  if (value === "") {
    throw new Error(`Input "${input}" is required.`);
  }
  return value;
}
function readChoice(environment, input, choices) {
  const value = readInput(environment, input);
  const choice = Object.values(choices).find((candidate) => candidate === value);
  if (choice === void 0) {
    throw new Error(`Input "${input}" must be one of: ${Object.values(choices).join(", ")}.`);
  }
  return choice;
}
function readBoolean(environment, input) {
  const value = readInput(environment, input);
  if (TRUE_VALUES.includes(value)) {
    return true;
  }
  if (FALSE_VALUES.includes(value)) {
    return false;
  }
  throw new Error(`Input "${input}" must be true or false.`);
}
var readInputs = (environment) => ({
  workingDirectory: readInput(environment, "working-directory"),
  rules: parseRuleFilter(readOptionalInput(environment, "rules")),
  suppressionsLocation: readInput(environment, "suppressions-location"),
  unpruned: readChoice(environment, "unpruned", UNPRUNED_POLICIES),
  comment: readBoolean(environment, "comment"),
  autoPrune: readBoolean(environment, "auto-prune"),
  pruneBranch: readInput(environment, "prune-branch"),
  githubToken: readInput(environment, "github-token")
});

// src/installed-eslint.ts
import { readFileSync } from "fs";
import { createRequire } from "module";
import { dirname, join } from "path";

// src/version.ts
var VERSION_PATTERN = /^v?(\d+)\.(\d+)\.(\d+)/;
function parseVersion(text) {
  const match = VERSION_PATTERN.exec(text.trim());
  if (!match) {
    return void 0;
  }
  const [, major, minor, patch] = match.map(Number);
  return major === void 0 || minor === void 0 || patch === void 0 ? void 0 : { major, minor, patch };
}
var isAtLeast = (version, minimum) => version.major !== minimum.major ? version.major > minimum.major : version.minor !== minimum.minor ? version.minor > minimum.minor : version.patch >= minimum.patch;
var formatVersion = (version) => `${version.major}.${version.minor}.${version.patch}`;

// src/installed-eslint.ts
var MINIMUM_ESLINT_VERSION = { major: 9, minor: 24, patch: 0 };
function readBin(manifest) {
  const bin = readPath(manifest, ["bin"]);
  const path = isRecord(bin) ? bin.eslint : bin;
  if (typeof path !== "string") {
    throw new Error("ESLint's package.json has no eslint bin.");
  }
  return path;
}
function resolveFrom(cwd, request) {
  try {
    return createRequire(join(cwd, "package.json")).resolve(request);
  } catch {
    throw new Error(
      `ESLint is not installed in ${cwd}. Install your dependencies before this action runs.`
    );
  }
}
function findInstalledEslint(cwd) {
  const manifestPath = resolveFrom(cwd, "eslint/package.json");
  const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
  return {
    binPath: join(dirname(manifestPath), readBin(manifest)),
    version: readString(manifest, ["version"], "ESLint's package.json")
  };
}
function unsupportedVersionMessage(installed) {
  const version = parseVersion(installed);
  if (version !== void 0 && isAtLeast(version, MINIMUM_ESLINT_VERSION)) {
    return void 0;
  }
  return `ESLint ${installed} is installed. This action needs ESLint ${formatVersion(MINIMUM_ESLINT_VERSION)} or later, the first version with bulk suppressions.`;
}

// src/run.ts
import { posix as posix2 } from "path";

// src/report.ts
import { createHash } from "crypto";
import { posix } from "path";

// src/action-id.ts
var ACTION_ID = "eslint-ratchet";

// src/report.ts
var MARKER_HASH_LENGTH = 12;
function reportMarker(subject) {
  const key = JSON.stringify([
    subject.workingDirectory,
    subject.suppressionsLocation,
    subject.rules.toSorted()
  ]);
  const hash = createHash("sha256").update(key).digest("hex").slice(0, MARKER_HASH_LENGTH);
  return `<!-- ${ACTION_ID}:${hash} -->`;
}
var plural = (count, one, many) => `${count} ${count === 1 ? one : many}`;
var signed = (value) => value > 0 ? `+${value}` : `${value}`;
var filterLine = (rules) => rules.length === 0 ? "Rules: every rule." : `Rules: ${rules.map((rule) => `\`${rule}\``).join(", ")}.`;
function renderDiffTable(diff) {
  return [
    "| Rule | Before | After | Change |",
    "| --- | ---: | ---: | ---: |",
    ...diff.rules.map(
      (row) => `| \`${row.rule}\` | ${row.before} | ${row.after} | ${signed(row.change)} |`
    ),
    `| **Total** | ${diff.total.before} | ${diff.total.after} | ${signed(diff.total.change)} |`
  ];
}
var increaseLine = (increase) => increase.base === 0 ? `- New suppression: \`${increase.rule}\` in \`${increase.file}\` (${increase.head}).` : `- More suppressions: \`${increase.rule}\` in \`${increase.file}\` went from ${increase.base} to ${increase.head}.`;
function unprunedLine(report) {
  if (report.unpruned === 0) {
    return [];
  }
  const verdict = report.unprunedPolicy === UNPRUNED_POLICIES.fail ? "This fails the check." : "This is a warning.";
  return [
    `- ${plural(report.unpruned, "suppression no longer occurs", "suppressions no longer occur")}. Run \`eslint --prune-suppressions\` and commit \`${report.suppressionsLocation}\`. ${verdict}`
  ];
}
function problems(report) {
  const lines = [...report.increases.map(increaseLine), ...unprunedLine(report)];
  return lines.length === 0 ? [] : ["", "### Problems", "", ...lines];
}
var subjectLine = (report) => `File: \`${posix.join(report.workingDirectory, report.suppressionsLocation)}\`. ${filterLine(report.rules)}`;
var comparisonLine = (report) => report.baseHasFile ? "Before is the merge base. After is this branch once ESLint prunes suppressions that no longer occur." : "The merge base has no suppressions file, so these counts are the starting point. After is this branch once ESLint prunes suppressions that no longer occur.";
var renderReport = (report) => [
  reportMarker(report),
  "## ESLint suppressions",
  "",
  subjectLine(report),
  comparisonLine(report),
  "",
  ...renderDiffTable(report.diff),
  ...problems(report),
  ""
].join("\n");

// src/prune-pull-request.ts
var PRUNE_TITLE = "Prune ESLint suppressions";
var renderPruneBody = (path, diff) => [
  `\`eslint --prune-suppressions\` removed suppressions that no longer occur from \`${path}\`.`,
  "",
  ...renderDiffTable(diff),
  ""
].join("\n");
var pruneBranchProblem = (branch, defaultBranch) => branch === defaultBranch ? `prune-branch is the default branch, ${defaultBranch}. Auto-prune resets its branch, so it needs a branch of its own.` : void 0;
async function pointBranchAt(client, branch, sha) {
  const current = await client.findBranchSha(branch);
  if (current === void 0) {
    await client.createBranch(branch, sha);
  } else {
    await client.resetBranch(branch, sha);
  }
}
async function openPrunePullRequest(client, request) {
  await pointBranchAt(client, request.branch, request.baseSha);
  await client.updateFile({
    path: request.path,
    branch: request.branch,
    content: request.content,
    blobSha: request.blobSha,
    message: PRUNE_TITLE
  });
  const body = renderPruneBody(request.path, request.diff);
  const existing = await client.findOpenPullRequest(request.branch, request.baseBranch);
  if (existing !== void 0) {
    await client.updatePullRequestBody(existing.number, body);
    return existing;
  }
  return client.createPullRequest({
    head: request.branch,
    base: request.baseBranch,
    title: PRUNE_TITLE,
    body
  });
}
async function closeStalePrunePullRequest(client, branch, baseBranch) {
  const stale = await client.findOpenPullRequest(branch, baseBranch);
  if (stale !== void 0) {
    await client.closePullRequest(stale.number);
  }
  return stale;
}

// src/ratchet.ts
var entryKey = (entry) => JSON.stringify([entry.file, entry.rule]);
function findIncreases(base, head) {
  const baseCounts = countBy(base, entryKey);
  return head.map((entry) => ({
    file: entry.file,
    rule: entry.rule,
    base: baseCounts.get(entryKey(entry)) ?? 0,
    head: entry.count
  })).filter((increase) => increase.head > increase.base || !baseCounts.has(entryKey(increase)));
}
var countChange = (before, after) => ({
  before,
  after,
  change: after - before
});
function diffByRule(before, after) {
  const beforeCounts = countBy(before, (entry) => entry.rule);
  const afterCounts = countBy(after, (entry) => entry.rule);
  const rules = [.../* @__PURE__ */ new Set([...beforeCounts.keys(), ...afterCounts.keys()])].toSorted((left, right) => left.localeCompare(right)).map((rule) => ({
    rule,
    ...countChange(beforeCounts.get(rule) ?? 0, afterCounts.get(rule) ?? 0)
  })).filter((row) => row.change !== 0);
  return { rules, total: countChange(totalCount(before), totalCount(after)) };
}
var sameSuppressions = (left, right) => findIncreases(left, right).length === 0 && findIncreases(right, left).length === 0;
var followRenames = (suppressions, renames) => suppressions.map((entry) => ({ ...entry, file: renames.get(entry.file) ?? entry.file }));

// src/sticky-comment.ts
var STICKY_COMMENT_RESULTS = { created: "created", updated: "updated" };
var BOT_AUTHOR_TYPE = "Bot";
var isOwnComment = (comment, marker) => comment.body.includes(marker) && comment.author?.type === BOT_AUTHOR_TYPE;
async function upsertStickyComment(client, issueNumber, marker, body) {
  const comments = await client.listIssueComments(issueNumber);
  const existing = comments.find((comment) => isOwnComment(comment, marker));
  if (existing === void 0) {
    await client.createIssueComment(issueNumber, body);
    return STICKY_COMMENT_RESULTS.created;
  }
  await client.updateIssueComment(existing.id, body);
  return STICKY_COMMENT_RESULTS.updated;
}

// src/suppression-linter.ts
import { mkdtempSync, readFileSync as readFileSync2, rmSync, writeFileSync } from "fs";
import { tmpdir } from "os";
import { join as join2 } from "path";

// src/command.ts
import { spawnSync } from "child_process";
var OUTPUT_LIMIT_BYTES = 256 * 1024 * 1024;
function runCommand(command, args, cwd) {
  const result = spawnSync(command, args, {
    cwd,
    encoding: "utf8",
    maxBuffer: OUTPUT_LIMIT_BYTES
  });
  if (result.error) {
    throw new Error(`Could not run ${command}: ${result.error.message}`);
  }
  return { exitCode: result.status ?? 1, stdout: result.stdout, stderr: result.stderr };
}

// src/suppression-linter.ts
var ESLINT_EXIT_CODES = { clean: 0, violations: 1 };
var createEslintCli = (eslint, cwd) => ({
  version: eslint.version,
  lintAndPrune(suppressionsText) {
    const directory = mkdtempSync(join2(tmpdir(), `${ACTION_ID}-`));
    try {
      const copy = join2(directory, "eslint-suppressions.json");
      writeFileSync(copy, suppressionsText);
      const result = runCommand(
        process.execPath,
        [eslint.binPath, "--prune-suppressions", "--suppressions-location", copy, "."],
        cwd
      );
      return {
        exitCode: result.exitCode,
        output: `${result.stdout}${result.stderr}`.trimEnd(),
        prunedText: readFileSync2(copy, "utf8")
      };
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  }
});

// src/workflow.ts
import { appendFileSync } from "fs";
import { EOL } from "os";
var escapeAnnotation = (message) => message.replaceAll("%", "%25").replaceAll("\r", "%0D").replaceAll("\n", "%0A");
var createWorkflowLogger = (write) => ({
  info: (message) => write(message),
  warning: (message) => write(`::warning::${escapeAnnotation(message)}`),
  error: (message) => write(`::error::${escapeAnnotation(message)}`)
});
function writeOutputs(files, outputs) {
  if (files.outputPath === void 0) {
    return;
  }
  const lines = Object.entries(outputs).map(([name, value]) => `${name}=${value}${EOL}`);
  appendFileSync(files.outputPath, lines.join(""));
}
function writeSummary(files, markdown) {
  if (files.summaryPath === void 0) {
    return false;
  }
  appendFileSync(files.summaryPath, `${markdown}${EOL}`);
  return true;
}

// src/run.ts
var EMPTY_SUPPRESSIONS = "{}";
var EMPTY_DIFF = { rules: [], total: { before: 0, after: 0, change: 0 } };
var FAILED = { failed: true, remaining: 0, diff: EMPTY_DIFF };
var normalizeLocation = (location) => posix2.normalize(location.replaceAll("\\", "/")).replace(/^\.\//, "");
var reportSubject = (inputs) => ({
  workingDirectory: normalizeLocation(inputs.workingDirectory),
  suppressionsLocation: normalizeLocation(inputs.suppressionsLocation),
  rules: inputs.rules
});
async function publishReport(context, issueNumber, markdown) {
  if (context.inputs.comment) {
    try {
      const result = await upsertStickyComment(
        context.github,
        issueNumber,
        reportMarker(reportSubject(context.inputs)),
        markdown
      );
      context.logger.info(`The pull request comment was ${result}.`);
      return;
    } catch (error) {
      const denied = error instanceof GitHubRequestError && PERMISSION_DENIED_STATUSES.includes(error.status);
      const message = error instanceof Error ? error.message : String(error);
      context.logger.info(
        denied ? "The token cannot write pull request comments, as on pull requests from forks. The report is in the job summary." : `Could not write the pull request comment (${message}). The report is in the job summary.`
      );
    }
  }
  if (!writeSummary(context.files, markdown)) {
    context.logger.info(markdown);
  }
}
var unprunedCount = (suppressed, inputs) => totalCount(selectRules(suppressed.committed, inputs.rules)) - totalCount(selectRules(suppressed.pruned, inputs.rules));
function readMergeBase(context, event, location) {
  const mergeBase = context.history.mergeBase(event.baseSha);
  const text = context.history.readFile(mergeBase, location);
  return text === void 0 ? void 0 : followRenames(
    parseSuppressions(text, `${location} at ${mergeBase}`),
    context.history.renames(mergeBase)
  );
}
async function checkPullRequest(context, event, suppressed) {
  const { inputs } = context;
  const mergeBase = readMergeBase(context, event, suppressed.location);
  if (mergeBase !== void 0 && suppressed.committedText === void 0) {
    context.logger.warning(
      `${suppressed.location} is missing, but the merge base has one. Check suppressions-location and working-directory.`
    );
  }
  const base = selectRules(mergeBase ?? [], inputs.rules);
  const increases = mergeBase === void 0 ? [] : findIncreases(base, selectRules(suppressed.committed, inputs.rules));
  for (const increase of increases) {
    context.logger.error(
      `${increase.file}: ${increase.rule} suppressions went from ${increase.base} to ${increase.head}. Fix the new violations instead of suppressing them.`
    );
  }
  const diff = diffByRule(base, selectRules(suppressed.pruned, inputs.rules));
  const markdown = renderReport({
    ...reportSubject(inputs),
    unprunedPolicy: inputs.unpruned,
    baseHasFile: mergeBase !== void 0,
    diff,
    increases,
    unpruned: unprunedCount(suppressed, inputs)
  });
  await publishReport(context, event.number, markdown);
  return { failed: increases.length > 0, diff };
}
function checkUnpruned(context, suppressed) {
  const unpruned = unprunedCount(suppressed, context.inputs);
  if (unpruned === 0) {
    return false;
  }
  const message = `Suppressions in ${suppressed.location} that no longer occur: ${unpruned}. Run \`eslint --prune-suppressions\` and commit the file.`;
  if (context.inputs.unpruned === UNPRUNED_POLICIES.fail) {
    context.logger.error(message);
    return true;
  }
  context.logger.warning(message);
  return false;
}
async function autoPrune(context, event, suppressed) {
  const branch = context.inputs.pruneBranch;
  const problem = pruneBranchProblem(branch, event.defaultBranch);
  if (problem !== void 0) {
    context.logger.error(problem);
    return true;
  }
  if (suppressed.committedText === void 0 || sameSuppressions(suppressed.committed, suppressed.pruned)) {
    context.logger.info("No suppressions to prune.");
    const stale = await closeStalePrunePullRequest(context.github, branch, event.defaultBranch);
    if (stale !== void 0) {
      context.logger.info(`Closed ${stale.url}: nothing is left to prune.`);
    }
    return false;
  }
  const pullRequest = await openPrunePullRequest(context.github, {
    branch,
    baseBranch: event.defaultBranch,
    baseSha: event.sha,
    path: context.history.repositoryPath(suppressed.location),
    blobSha: context.history.blobSha(event.sha, suppressed.location),
    content: suppressed.prunedText,
    diff: diffByRule(suppressed.committed, suppressed.pruned)
  });
  context.logger.info(`Opened ${pullRequest.url} to prune suppressions.`);
  return false;
}
function lintFailure(exitCode) {
  if (exitCode === ESLINT_EXIT_CODES.violations) {
    return "ESLint found violations that are not suppressed. Fix them.";
  }
  if (exitCode !== ESLINT_EXIT_CODES.clean) {
    return `ESLint exited with code ${exitCode}: it could not lint the project.`;
  }
  return void 0;
}
async function runRatchet(context) {
  const versionProblem = unsupportedVersionMessage(context.suppressionLinter.version);
  if (versionProblem !== void 0) {
    context.logger.error(versionProblem);
    return FAILED;
  }
  const location = normalizeLocation(context.inputs.suppressionsLocation);
  const committedText = context.workingTree.read(location);
  const lint = context.suppressionLinter.lintAndPrune(committedText ?? EMPTY_SUPPRESSIONS);
  if (lint.output !== "") {
    context.logger.info(lint.output);
  }
  const lintProblem = lintFailure(lint.exitCode);
  if (lintProblem !== void 0) {
    context.logger.error(lintProblem);
  }
  if (lint.exitCode !== ESLINT_EXIT_CODES.clean && lint.exitCode !== ESLINT_EXIT_CODES.violations) {
    return FAILED;
  }
  const suppressed = {
    location,
    committedText,
    prunedText: lint.prunedText,
    committed: parseSuppressions(committedText ?? EMPTY_SUPPRESSIONS, location),
    pruned: parseSuppressions(lint.prunedText, `${location} after pruning`)
  };
  const { event, inputs } = context;
  const pruneOnPush = inputs.autoPrune && isPushToDefaultBranch(event);
  const unprunedFailed = pruneOnPush ? false : checkUnpruned(context, suppressed);
  const pruneFailed = pruneOnPush ? await autoPrune(context, event, suppressed) : false;
  const pullRequest = event.kind === EVENT_KINDS.pullRequest ? await checkPullRequest(context, event, suppressed) : {
    failed: false,
    diff: diffByRule(
      selectRules(suppressed.committed, inputs.rules),
      selectRules(suppressed.pruned, inputs.rules)
    )
  };
  return {
    failed: lintProblem !== void 0 || unprunedFailed || pruneFailed || pullRequest.failed,
    remaining: totalCount(selectRules(suppressed.pruned, inputs.rules)),
    diff: pullRequest.diff
  };
}

// src/source-history.ts
var RENAME_STATUS = "R";
var COPY_STATUS = "C";
var relativeToCwd = (path) => `./${path}`;
function parseRenames(nameStatus) {
  const fields = nameStatus.split("\0").filter((field) => field !== "");
  const renames = /* @__PURE__ */ new Map();
  let index = 0;
  while (index < fields.length) {
    const status = fields[index] ?? "";
    const pathCount = status.startsWith(RENAME_STATUS) || status.startsWith(COPY_STATUS) ? 2 : 1;
    const [from, to] = fields.slice(index + 1, index + 1 + pathCount);
    if (status.startsWith(RENAME_STATUS) && from !== void 0 && to !== void 0) {
      renames.set(from, to);
    }
    index += 1 + pathCount;
  }
  return renames;
}
function createGitSourceHistory(cwd) {
  const tryGit = (args) => runCommand("git", args, cwd);
  const git = (args) => {
    const result = tryGit(args);
    if (result.exitCode !== 0) {
      throw new Error(`git ${args.join(" ")} failed: ${result.stderr.trim()}`);
    }
    return result.stdout;
  };
  const hasObject = (object) => tryGit(["cat-file", "-e", object]).exitCode === 0;
  const findMergeBase = (baseSha) => {
    const result = tryGit(["merge-base", baseSha, "HEAD"]);
    return result.exitCode === 0 ? result.stdout.trim() : void 0;
  };
  const isShallow = () => git(["rev-parse", "--is-shallow-repository"]).trim() === "true";
  return {
    mergeBase(baseSha) {
      if (!hasObject(`${baseSha}^{commit}`)) {
        git(["fetch", "--no-tags", "--depth=1", "origin", baseSha]);
      }
      const found = findMergeBase(baseSha);
      if (found !== void 0) {
        return found;
      }
      if (isShallow()) {
        git(["fetch", "--no-tags", "--unshallow", "origin", baseSha]);
      }
      const unshallowed = findMergeBase(baseSha);
      if (unshallowed === void 0) {
        throw new Error(`The base commit ${baseSha} and HEAD have no common ancestor.`);
      }
      return unshallowed;
    },
    readFile(commit, path) {
      const object = `${commit}:${relativeToCwd(path)}`;
      return hasObject(object) ? git(["show", object]) : void 0;
    },
    renames(fromCommit) {
      return parseRenames(
        git(["diff", "--find-renames", "--name-status", "--relative", "-z", fromCommit, "HEAD"])
      );
    },
    blobSha: (commit, path) => git(["rev-parse", `${commit}:${relativeToCwd(path)}`]).trim(),
    repositoryPath: (path) => `${git(["rev-parse", "--show-prefix"]).trim()}${path}`
  };
}

// src/working-tree.ts
import { existsSync, readFileSync as readFileSync3 } from "fs";
import { join as join3 } from "path";
var createFileWorkingTree = (cwd) => ({
  read(path) {
    const absolute = join3(cwd, path);
    return existsSync(absolute) ? readFileSync3(absolute, "utf8") : void 0;
  }
});

// src/index.ts
var readEventPayload = (environment) => {
  const path = environment.GITHUB_EVENT_PATH;
  return path === void 0 ? {} : JSON.parse(readFileSync4(path, "utf8"));
};
async function main(environment, workspace) {
  const logger = createWorkflowLogger((line) => process.stdout.write(`${line}
`));
  const files = {
    outputPath: environment.GITHUB_OUTPUT,
    summaryPath: environment.GITHUB_STEP_SUMMARY
  };
  try {
    const inputs = readInputs(environment);
    const cwd = resolve(workspace, inputs.workingDirectory);
    const eslint = findInstalledEslint(cwd);
    const outcome = await runRatchet({
      inputs,
      event: parseEvent(
        environment.GITHUB_EVENT_NAME ?? "",
        readEventPayload(environment),
        environment
      ),
      github: createRestGitHubClient({
        repository: readRepository(environment),
        token: inputs.githubToken
      }),
      history: createGitSourceHistory(cwd),
      workingTree: createFileWorkingTree(cwd),
      suppressionLinter: createEslintCli(eslint, cwd),
      logger,
      files
    });
    writeOutputs(files, { remaining: outcome.remaining, diff: JSON.stringify(outcome.diff) });
    return !outcome.failed;
  } catch (error) {
    logger.error(error instanceof Error ? error.message : String(error));
    return false;
  }
}
var succeeded = await main(process.env, process.env.GITHUB_WORKSPACE ?? process.cwd());
process.exitCode = succeeded ? 0 : 1;

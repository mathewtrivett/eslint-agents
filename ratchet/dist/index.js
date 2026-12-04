// src/index.ts
import { readFileSync as readFileSync3 } from "fs";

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
var PAGE_SIZE = 100;
var RESPONSE = "The GitHub API response";
var encodePath = (path) => path.split("/").map(encodeURIComponent).join("/");
var toArray = (value) => Array.isArray(value) ? value : [];
var toIssueComment = (value) => ({
  id: readNumber(value, ["id"], RESPONSE),
  body: isRecord(value) && typeof value.body === "string" ? value.body : ""
});
var toPullRequestLink = (value) => ({
  number: readNumber(value, ["number"], RESPONSE),
  url: readString(value, ["html_url"], RESPONSE)
});
function createRestGitHubClient({ repository, token }) {
  const repositoryUrl = `${repository.apiUrl}/repos/${repository.owner}/${repository.name}`;
  async function request(method, path, body) {
    const response = await fetch(`${repositoryUrl}${path}`, {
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
  async function listIssueComments(issueNumber) {
    const comments = [];
    for (let page = 1; ; page += 1) {
      const response = await request(
        "GET",
        `/issues/${issueNumber}/comments?per_page=${PAGE_SIZE}&page=${page}`
      );
      const pageComments = toArray(response).map(toIssueComment);
      comments.push(...pageComments);
      if (pageComments.length < PAGE_SIZE) {
        return comments;
      }
    }
  }
  return {
    listIssueComments,
    async createIssueComment(issueNumber, body) {
      await request("POST", `/issues/${issueNumber}/comments`, { body });
    },
    async updateIssueComment(commentId, body) {
      await request("PATCH", `/issues/comments/${commentId}`, { body });
    },
    async findBranchSha(branch) {
      try {
        const response = await request("GET", `/git/ref/heads/${encodePath(branch)}`);
        return readString(response, ["object", "sha"], RESPONSE);
      } catch (error) {
        if (error instanceof GitHubRequestError && error.status === 404) {
          return void 0;
        }
        throw error;
      }
    },
    async createBranch(branch, sha) {
      await request("POST", "/git/refs", { ref: `refs/heads/${branch}`, sha });
    },
    async resetBranch(branch, sha) {
      await request("PATCH", `/git/refs/heads/${encodePath(branch)}`, { sha, force: true });
    },
    async updateFile({ path, branch, content, blobSha: blobSha2, message }) {
      await request("PUT", `/contents/${encodePath(path)}`, {
        message,
        content: Buffer.from(content, "utf8").toString("base64"),
        sha: blobSha2,
        branch
      });
    },
    async findOpenPullRequest(head, base) {
      const query = new URLSearchParams({
        state: "open",
        head: `${repository.owner}:${head}`,
        base
      });
      const response = await request("GET", `/pulls?${query.toString()}`);
      const [first] = toArray(response);
      return first === void 0 ? void 0 : toPullRequestLink(first);
    },
    async createPullRequest(pullRequest) {
      const response = await request("POST", "/pulls", pullRequest);
      return toPullRequestLink(response);
    }
  };
}

// src/suppressions.ts
var SCOPES = { agentComments: "agent-comments", all: "all" };
var AGENT_COMMENTS_RULE_PREFIX = "agent-comments/";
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
var isRuleInScope = (rule, scope) => scope === SCOPES.all || rule.startsWith(AGENT_COMMENTS_RULE_PREFIX);
var inScope = (suppressions, scope) => suppressions.filter((entry) => isRuleInScope(entry.rule, scope));
var totalCount = (suppressions) => suppressions.reduce((total, entry) => total + entry.count, 0);
function countBy(suppressions, key) {
  const counts = /* @__PURE__ */ new Map();
  for (const entry of suppressions) {
    counts.set(key(entry), (counts.get(key(entry)) ?? 0) + entry.count);
  }
  return counts;
}

// src/inputs.ts
var MODES = { fail: "fail", warn: "warn" };
var TRUE_VALUES = ["true", "True", "TRUE"];
var FALSE_VALUES = ["false", "False", "FALSE"];
var environmentName = (input) => `INPUT_${input.replaceAll("-", "_").toUpperCase()}`;
function readInput(environment, input) {
  const value = environment[environmentName(input)]?.trim() ?? "";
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
  scope: readChoice(environment, "scope", SCOPES),
  suppressionsLocation: readInput(environment, "suppressions-location"),
  mode: readChoice(environment, "mode", MODES),
  comment: readBoolean(environment, "comment"),
  autoPrune: readBoolean(environment, "auto-prune"),
  pruneBranch: readInput(environment, "prune-branch"),
  githubToken: readInput(environment, "github-token")
});

// src/run.ts
import { existsSync, mkdtempSync, readFileSync as readFileSync2, rmSync, writeFileSync } from "fs";
import { tmpdir } from "os";
import { join as join2, relative, resolve, sep } from "path";

// src/eslint.ts
import { readFileSync } from "fs";
import { createRequire } from "module";
import { dirname, join } from "path";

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

// src/eslint.ts
var MINIMUM_ESLINT_VERSION = { major: 9, minor: 24, patch: 0 };
var ESLINT_EXIT_CODES = { clean: 0, violations: 1, failure: 2 };
function readBin(manifest) {
  const bin = readPath(manifest, ["bin"]);
  const path = isRecord(bin) ? bin.eslint : bin;
  if (typeof path !== "string") {
    throw new Error("ESLint's package.json has no eslint bin.");
  }
  return path;
}
function resolveManifest(cwd) {
  try {
    return createRequire(join(cwd, "package.json")).resolve("eslint/package.json");
  } catch {
    throw new Error(
      `ESLint is not installed in ${cwd}. Install your dependencies before this action runs.`
    );
  }
}
function findEslint(cwd) {
  const manifestPath = resolveManifest(cwd);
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
var lintAndPrune = (eslint, cwd, suppressionsLocation) => runCommand(
  process.execPath,
  [eslint.binPath, "--prune-suppressions", "--suppressions-location", suppressionsLocation, "."],
  cwd
);

// src/git.ts
var relativeToCwd = (path) => `./${path}`;
function git(cwd, args) {
  const result = runCommand("git", args, cwd);
  if (result.exitCode !== 0) {
    throw new Error(`git ${args.join(" ")} failed: ${result.stderr.trim()}`);
  }
  return result.stdout;
}
var hasObject = (cwd, object) => runCommand("git", ["cat-file", "-e", object], cwd).exitCode === 0;
function ensureCommit(cwd, sha) {
  if (!hasObject(cwd, `${sha}^{commit}`)) {
    git(cwd, ["fetch", "--no-tags", "--depth=1", "origin", sha]);
  }
}
function readFileAtCommit(cwd, sha, path) {
  const object = `${sha}:${relativeToCwd(path)}`;
  return hasObject(cwd, object) ? git(cwd, ["show", object]) : void 0;
}
var blobSha = (cwd, sha, path) => git(cwd, ["rev-parse", `${sha}:${relativeToCwd(path)}`]).trim();
var repositoryPath = (cwd, path) => `${git(cwd, ["rev-parse", "--show-prefix"]).trim()}${path}`;

// src/prune-pull-request.ts
var PRUNE_TITLE = "Prune ESLint suppressions";
var renderPruneBody = (path, changes) => [
  `\`eslint --prune-suppressions\` removed suppressions that no longer occur from \`${path}\`.`,
  "",
  "| Rule | Before | After |",
  "| --- | ---: | ---: |",
  ...changes.map((change) => `| \`${change.rule}\` | ${change.base} | ${change.head} |`),
  ""
].join("\n");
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
  const existing = await client.findOpenPullRequest(request.branch, request.baseBranch);
  return existing ?? client.createPullRequest({
    head: request.branch,
    base: request.baseBranch,
    title: PRUNE_TITLE,
    body: renderPruneBody(request.path, request.changes)
  });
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
function compareCounts(base, head) {
  const keys = /* @__PURE__ */ new Set([...base.keys(), ...head.keys()]);
  return [...keys].map((key) => ({ key, base: base.get(key) ?? 0, head: head.get(key) ?? 0 })).filter((change) => change.base !== change.head).toSorted((left, right) => left.key.localeCompare(right.key));
}
var compareRules = (base, head) => compareCounts(
  countBy(base, (entry) => entry.rule),
  countBy(head, (entry) => entry.rule)
).map(({ key, ...counts }) => ({ rule: key, ...counts }));
var filesWithFewerSuppressions = (base, head) => compareCounts(
  countBy(base, (entry) => entry.file),
  countBy(head, (entry) => entry.file)
).filter((change) => change.head < change.base).map((change) => change.key);
var sameSuppressions = (left, right) => findIncreases(left, right).length === 0 && findIncreases(right, left).length === 0;

// src/comments.ts
var KEYWORDS_BEFORE_EXPRESSION = /* @__PURE__ */ new Set([
  "return",
  "typeof",
  "instanceof",
  "in",
  "of",
  "new",
  "delete",
  "void",
  "throw",
  "case",
  "do",
  "else",
  "yield",
  "await"
]);
var VALUE_END = /[\w$)\]]/;
var WORD_CHARACTER = /[\w$]/;
function skipQuoted(source, start, quote) {
  let index = start + 1;
  while (index < source.length && source[index] !== quote && source[index] !== "\n") {
    index += source[index] === "\\" ? 2 : 1;
  }
  return index + 1;
}
function scanTemplate(state, start) {
  let index = start;
  while (index < state.source.length) {
    const character = state.source[index];
    if (character === "\\") {
      index += 2;
    } else if (character === "`") {
      state.index = index + 1;
      state.lastToken = "`";
      return;
    } else if (character === "$" && state.source[index + 1] === "{") {
      state.templateBraceDepths.push(state.braceDepth);
      state.braceDepth = 0;
      state.index = index + 2;
      state.lastToken = "{";
      return;
    } else {
      index += 1;
    }
  }
  state.index = index;
}
function skipRegularExpression(source, start) {
  let index = start + 1;
  let inClass = false;
  while (index < source.length && source[index] !== "\n") {
    const character = source[index];
    if (character === "\\") {
      index += 2;
      continue;
    }
    if (character === "/" && !inClass) {
      break;
    }
    inClass = character === "[" ? true : character === "]" ? false : inClass;
    index += 1;
  }
  index += 1;
  while (index < source.length && WORD_CHARACTER.test(source[index] ?? "")) {
    index += 1;
  }
  return index;
}
var startsRegularExpression = (lastToken) => !VALUE_END.test(lastToken.at(-1) ?? "") || KEYWORDS_BEFORE_EXPRESSION.has(lastToken);
function readComment(state, end) {
  state.comments.push(state.source.slice(state.index, end));
  state.index = end;
}
function endOf(source, search, from, extra) {
  const found = source.indexOf(search, from);
  return found === -1 ? source.length : found + extra;
}
function readWord(state) {
  let end = state.index;
  while (end < state.source.length && WORD_CHARACTER.test(state.source[end] ?? "")) {
    end += 1;
  }
  state.lastToken = state.source.slice(state.index, end);
  state.index = end;
}
function closeBrace(state) {
  const resumedDepth = state.braceDepth === 0 ? state.templateBraceDepths.pop() : void 0;
  if (resumedDepth === void 0) {
    state.braceDepth = Math.max(0, state.braceDepth - 1);
    state.lastToken = "}";
    state.index += 1;
    return;
  }
  state.braceDepth = resumedDepth;
  scanTemplate(state, state.index + 1);
}
function scanToken(state) {
  const { source, index } = state;
  const character = source[index] ?? "";
  const next = source[index + 1];
  if (character === "/" && next === "/") {
    readComment(state, endOf(source, "\n", index, 0));
  } else if (character === "/" && next === "*") {
    readComment(state, endOf(source, "*/", index + 2, 2));
  } else if (character === "/" && startsRegularExpression(state.lastToken)) {
    state.index = skipRegularExpression(source, index);
    state.lastToken = "/";
  } else if (character === '"' || character === "'") {
    state.index = skipQuoted(source, index, character);
    state.lastToken = character;
  } else if (character === "`") {
    scanTemplate(state, index + 1);
  } else if (character === "{") {
    state.braceDepth += 1;
    state.lastToken = character;
    state.index += 1;
  } else if (character === "}") {
    closeBrace(state);
  } else if (WORD_CHARACTER.test(character)) {
    readWord(state);
  } else {
    state.lastToken = /\s/.test(character) ? state.lastToken : character;
    state.index += 1;
  }
}
function listComments(source) {
  const state = {
    source,
    comments: [],
    templateBraceDepths: [],
    index: 0,
    braceDepth: 0,
    lastToken: ""
  };
  while (state.index < source.length) {
    scanToken(state);
  }
  return state.comments;
}
var countCommentCharacters = (source) => listComments(source).reduce((total, comment) => total + comment.length, 0);

// src/tokens.ts
var CHARACTERS_PER_TOKEN = 4;
var estimateTokens = (characters) => Math.round(characters / CHARACTERS_PER_TOKEN);
var commentCharactersRemoved = ({ base, head }) => Math.max(0, countCommentCharacters(base ?? "") - countCommentCharacters(head ?? ""));

// src/report.ts
var REPORT_MARKER = "<!-- eslint-ratchet -->";
var plural = (count, one, many) => `${count} ${count === 1 ? one : many}`;
var signed = (value) => value > 0 ? `+${value}` : `${value}`;
var scopeLine = (scope) => scope === SCOPES.all ? "Scope: every rule." : `Scope: rules that start with \`${AGENT_COMMENTS_RULE_PREFIX}\`.`;
function changesTable(changes) {
  if (changes.length === 0) {
    return ["No suppression counts changed."];
  }
  return [
    "| Rule | Base | Head | Change |",
    "| --- | ---: | ---: | ---: |",
    ...changes.map(
      (change) => `| \`${change.rule}\` | ${change.base} | ${change.head} | ${signed(change.head - change.base)} |`
    )
  ];
}
var increaseLine = (increase) => increase.base === 0 ? `- New suppression: \`${increase.rule}\` in \`${increase.file}\` (${increase.head}).` : `- More suppressions: \`${increase.rule}\` in \`${increase.file}\` went from ${increase.base} to ${increase.head}.`;
function unprunedLine(report) {
  if (report.unpruned === 0) {
    return [];
  }
  const verdict = report.mode === MODES.fail ? "This fails the check." : "This is a warning.";
  return [
    `- ${plural(report.unpruned, "suppression no longer occurs", "suppressions no longer occur")}. Run \`eslint --prune-suppressions\` and commit \`${report.suppressionsLocation}\`. ${verdict}`
  ];
}
function problems(report) {
  const lines = [...report.increases.map(increaseLine), ...unprunedLine(report)];
  return lines.length === 0 ? [] : ["", "### Problems", "", ...lines];
}
var renderReport = (report) => [
  REPORT_MARKER,
  "## ESLint suppressions",
  "",
  scopeLine(report.scope),
  "",
  ...changesTable(report.changes),
  "",
  `Remaining: ${plural(report.remaining, "suppressed violation", "suppressed violations")}.`,
  `Comment tokens removed: about ${report.tokens} (${plural(report.commentCharactersRemoved, "character", "characters")} / ${CHARACTERS_PER_TOKEN}).`,
  ...problems(report),
  ""
].join("\n");

// src/sticky-comment.ts
var STICKY_COMMENT_RESULTS = { created: "created", updated: "updated" };
async function upsertStickyComment(client, issueNumber, marker, body) {
  const comments = await client.listIssueComments(issueNumber);
  const existing = comments.find((comment) => comment.body.includes(marker));
  if (existing === void 0) {
    await client.createIssueComment(issueNumber, body);
    return STICKY_COMMENT_RESULTS.created;
  }
  await client.updateIssueComment(existing.id, body);
  return STICKY_COMMENT_RESULTS.updated;
}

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
var toCwdPath = (cwd, path) => relative(cwd, resolve(cwd, path)).split(sep).join("/");
var readOptional = (path) => existsSync(path) ? readFileSync2(path, "utf8") : void 0;
function lintWithPrunedCopy(eslint, context, location) {
  const committedText = readOptional(join2(context.cwd, location));
  const directory = mkdtempSync(join2(tmpdir(), "eslint-ratchet-"));
  try {
    const copy = join2(directory, "eslint-suppressions.json");
    writeFileSync(copy, committedText ?? EMPTY_SUPPRESSIONS);
    const result = lintAndPrune(eslint, context.cwd, copy);
    const output = `${result.stdout}${result.stderr}`.trimEnd();
    if (output !== "") {
      context.logger.info(output);
    }
    return { exitCode: result.exitCode, committedText, prunedText: readFileSync2(copy, "utf8") };
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}
function commentTokens(context, baseSha, base, head) {
  const files = filesWithFewerSuppressions(
    inScope(base, SCOPES.agentComments),
    inScope(head, SCOPES.agentComments)
  );
  const characters = files.reduce(
    (total, file) => total + commentCharactersRemoved({
      base: readFileAtCommit(context.cwd, baseSha, file),
      head: readOptional(join2(context.cwd, file))
    }),
    0
  );
  return { characters, tokens: estimateTokens(characters) };
}
async function publishReport(context, issueNumber, markdown) {
  if (context.inputs.comment) {
    try {
      const result = await upsertStickyComment(
        context.github,
        issueNumber,
        REPORT_MARKER,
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
async function checkPullRequest(context, event, suppressed) {
  const { scope, mode, suppressionsLocation } = context.inputs;
  ensureCommit(context.cwd, event.baseSha);
  const baseText = readFileAtCommit(context.cwd, event.baseSha, suppressed.location);
  const base = parseSuppressions(baseText ?? EMPTY_SUPPRESSIONS, `${suppressed.location} on base`);
  const increases = findIncreases(inScope(base, scope), inScope(suppressed.committed, scope));
  for (const increase of increases) {
    context.logger.error(
      `${increase.file}: ${increase.rule} suppressions went from ${increase.base} to ${increase.head}. Fix the new violations instead of suppressing them.`
    );
  }
  const comments = commentTokens(context, event.baseSha, base, suppressed.pruned);
  const markdown = renderReport({
    scope,
    suppressionsLocation,
    mode,
    changes: compareRules(inScope(base, scope), inScope(suppressed.pruned, scope)),
    increases,
    unpruned: unprunedCount(suppressed, context.inputs),
    remaining: totalCount(inScope(suppressed.pruned, scope)),
    commentCharactersRemoved: comments.characters,
    tokens: comments.tokens
  });
  await publishReport(context, event.number, markdown);
  return { failed: increases.length > 0, tokens: comments.tokens };
}
var unprunedCount = (suppressed, inputs) => totalCount(inScope(suppressed.committed, inputs.scope)) - totalCount(inScope(suppressed.pruned, inputs.scope));
function checkUnpruned(context, suppressed) {
  const unpruned = unprunedCount(suppressed, context.inputs);
  if (unpruned === 0) {
    return false;
  }
  const message = `Suppressions in ${suppressed.location} that no longer occur: ${unpruned}. Run \`eslint --prune-suppressions\` and commit the file.`;
  if (context.inputs.mode === MODES.fail) {
    context.logger.error(message);
    return true;
  }
  context.logger.warning(message);
  return false;
}
async function autoPrune(context, event, suppressed) {
  if (suppressed.committedText === void 0 || sameSuppressions(suppressed.committed, suppressed.pruned)) {
    context.logger.info("No suppressions to prune.");
    return;
  }
  const pullRequest = await openPrunePullRequest(context.github, {
    branch: context.inputs.pruneBranch,
    baseBranch: event.defaultBranch,
    baseSha: event.sha,
    path: repositoryPath(context.cwd, suppressed.location),
    blobSha: blobSha(context.cwd, event.sha, suppressed.location),
    content: suppressed.prunedText,
    changes: compareRules(suppressed.committed, suppressed.pruned)
  });
  context.logger.info(`Opened ${pullRequest.url} to prune suppressions.`);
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
  const eslint = findEslint(context.cwd);
  const versionProblem = unsupportedVersionMessage(eslint.version);
  if (versionProblem !== void 0) {
    context.logger.error(versionProblem);
    return { failed: true, remaining: 0, tokens: 0 };
  }
  const location = toCwdPath(context.cwd, context.inputs.suppressionsLocation);
  const lint = lintWithPrunedCopy(eslint, context, location);
  const lintProblem = lintFailure(lint.exitCode);
  if (lintProblem !== void 0) {
    context.logger.error(lintProblem);
  }
  if (lint.exitCode !== ESLINT_EXIT_CODES.clean && lint.exitCode !== ESLINT_EXIT_CODES.violations) {
    return { failed: true, remaining: 0, tokens: 0 };
  }
  const suppressed = {
    location,
    committedText: lint.committedText,
    prunedText: lint.prunedText,
    committed: parseSuppressions(lint.committedText ?? EMPTY_SUPPRESSIONS, location),
    pruned: parseSuppressions(lint.prunedText, `${location} after pruning`)
  };
  const remaining = totalCount(inScope(suppressed.pruned, context.inputs.scope));
  const { event } = context;
  const pruneOnPush = context.inputs.autoPrune && isPushToDefaultBranch(event);
  const unprunedFailed = pruneOnPush ? false : checkUnpruned(context, suppressed);
  if (pruneOnPush) {
    await autoPrune(context, event, suppressed);
  }
  const pullRequest = event.kind === EVENT_KINDS.pullRequest ? await checkPullRequest(context, event, suppressed) : { failed: false, tokens: 0 };
  return {
    failed: lintProblem !== void 0 || unprunedFailed || pullRequest.failed,
    remaining,
    tokens: pullRequest.tokens
  };
}

// src/index.ts
var readEventPayload = (environment) => {
  const path = environment.GITHUB_EVENT_PATH;
  return path === void 0 ? {} : JSON.parse(readFileSync3(path, "utf8"));
};
async function main(environment) {
  const logger = createWorkflowLogger((line) => process.stdout.write(`${line}
`));
  const files = {
    outputPath: environment.GITHUB_OUTPUT,
    summaryPath: environment.GITHUB_STEP_SUMMARY
  };
  try {
    const inputs = readInputs(environment);
    const outcome = await runRatchet({
      cwd: process.cwd(),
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
      logger,
      files
    });
    writeOutputs(files, { remaining: outcome.remaining, tokens: outcome.tokens });
    return !outcome.failed;
  } catch (error) {
    logger.error(error instanceof Error ? error.message : String(error));
    return false;
  }
}
var succeeded = await main(process.env);
process.exitCode = succeeded ? 0 : 1;

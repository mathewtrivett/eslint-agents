import { ESLintUtils } from "@typescript-eslint/utils";

import type { PackageMeta } from "./package-meta.js";

const DOCS_BRANCH = "main";

const repositoryWebUrl = (url: string): string => url.replace(/^git\+/, "").replace(/\.git$/, "");

const ruleDocsUrl = ({ repository }: PackageMeta, ruleName: string): string =>
  `${repositoryWebUrl(repository.url)}/blob/${DOCS_BRANCH}/${repository.directory}/docs/rules/${ruleName}.md`;

export const createRuleCreator = <Docs = unknown>(packageJson: PackageMeta) =>
  ESLintUtils.RuleCreator<Docs>((ruleName) => ruleDocsUrl(packageJson, ruleName));

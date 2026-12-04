import type { CommentType } from "./comment-types.js";
import type { IgnoredTrait } from "./traits.js";

/** The options every rule but `no-comments` takes. Each rule accepts only the traits its declarations have. */
export interface TargetRuleOptions {
  /** The comment types to report: `line` (`//`), `block` (`/* *\/`) and `jsdoc` (`/** *\/`). Defaults to all three. */
  commentTypes?: CommentType[];
  /** Ignore comments on declarations with any of these traits, and report the rest. A trait prefixed with `!` matches declarations without it: `"!implements"` is a class with no `implements` clause. Each rule accepts the traits its declarations have: `exported` (for a member, whether the class, enum, interface or type alias it belongs to is exported), `implements` (a class with an `implements` clause, or a member of one), `static`, an accessibility (`public`, `protected`, `private`) and a kind: variables (`const`, `let`, `var`), types (`interface`, `typeAlias`), class members (`constructor`, `method`, `get`, `set`, `property`) or type members (`property`, `method`, `get`, `set`, `call`, `construct`, `index`). */
  ignores?: IgnoredTrait[];
  /** The message to report in place of the rule's own. */
  message?: string;
}

/** The options of `no-statement-comments` and `no-trailing-comments`, which can fix what they report. */
export interface FixableTargetRuleOptions extends TargetRuleOptions {
  /** Remove reported comments with `--fix`, when they take whole lines or end a line after code. JSDoc comments are only suggested. Defaults to `false`, because removing a comment loses what it says. Rules also suggest removal, whatever this is set to. */
  fix?: boolean;
}

/** A selector for `no-comments`, or a selector with the message to report for it. */
export type NoCommentsContext = string | { context: string; message?: string };

/** The options of `no-comments`. */
export interface NoCommentsOptions {
  /** Selectors for the nodes whose comments to report. With none, every comment in the file is reported. */
  contexts?: NoCommentsContext[];
  /** Ignore comments on declarations with any of these traits, out of every trait the declaration rules take. A trait prefixed with `!` matches declarations without it. File headers, trailing comments and comments on statements have no traits, so they are always reported. */
  ignores?: IgnoredTrait[];
  /** The message to report in place of "Comments are not allowed here.". A `contexts` entry's own `message` takes precedence for the comments it matches. */
  message?: string;
  /** The comment types to report: `line` (`//`), `block` (`/* *\/`) and `jsdoc` (`/** *\/`). Defaults to all three. */
  commentTypes?: CommentType[];
  /** Remove reported comments with `--fix`, when they are statement or trailing comments. Comments on declarations and file headers are never fixed. Comments with code after them, JSX comment containers and JSDoc comments are only suggested. Defaults to `false`, because removing a comment loses what it says. */
  fix?: boolean;
}

/** The plugin's shared settings, read from `settings["agent-comments"]`. */
export interface AgentCommentsSettings {
  /** Regular expressions for further directive comments, added to the built-in list. Each is matched against the start of a comment's text, after any leading `*` and whitespace. */
  directives?: string[];
}

import type { Accessibility } from "./classifier.js";
import type { CommentType } from "./comment-types.js";

/** The options every rule but `no-comments` takes. Each rule accepts only the filters its target has. */
export interface TargetRuleOptions {
  /** The comment types to report: `line` (`//`), `block` (`/* *\/`) and `jsdoc` (`/** *\/`). Defaults to all three. */
  commentTypes?: CommentType[];
  /** Only declarations that are (`true`) or are not (`false`) exported; for a member, whether the class, enum, interface or type alias it belongs to is. Leave it out to report both. */
  exported?: boolean;
  /** Only classes, or members of classes, that have (`true`) or lack (`false`) an `implements` clause. */
  implements?: boolean;
  /** Only class members that are (`true`) or are not (`false`) `static`. */
  static?: boolean;
  /** Only declarations of these kinds: variables (`const`, `let`, `var`), types (`interface`, `typeAlias`), class members (`constructor`, `method`, `get`, `set`, `property`) or type members (`property`, `method`, `get`, `set`, `call`, `construct`, `index`). */
  kind?: string[];
  /** Only class members with one of these accessibilities. A member with no modifier is `public`; a `#private` member is `private`. */
  accessibility?: Accessibility[];
}

/** A selector for `no-comments`, or a selector with the message to report for it. */
export type NoCommentsContext = string | { context: string; message?: string };

/** The options of `no-comments`. */
export interface NoCommentsOptions {
  /** Selectors for the nodes whose comments to report. With none, every comment in the file is reported. */
  contexts?: NoCommentsContext[];
  /** The comment types to report: `line` (`//`), `block` (`/* *\/`) and `jsdoc` (`/** *\/`). Defaults to all three. */
  commentTypes?: CommentType[];
}

/** The plugin's shared settings, read from `settings["agent-comments"]`. */
export interface AgentCommentsSettings {
  /** Regular expressions for further directive comments, added to the built-in list. Each is matched against the start of a comment's text, after any leading `*` and whitespace. */
  directives?: string[];
}

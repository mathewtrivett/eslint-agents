import { countCommentCharacters } from "./comments.js";

export const CHARACTERS_PER_TOKEN = 4;

export const estimateTokens = (characters: number): number =>
  Math.round(characters / CHARACTERS_PER_TOKEN);

export interface SourceVersions {
  base: string | undefined;
  head: string | undefined;
}

export const commentCharactersRemoved = ({ base, head }: SourceVersions): number =>
  Math.max(0, countCommentCharacters(base ?? "") - countCommentCharacters(head ?? ""));

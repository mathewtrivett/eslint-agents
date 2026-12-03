import prettier from "prettier";

/** @type {import('eslint-doc-generator').GenerateOptions} */
export default {
  pathRuleDoc: "docs/rules/{name}.md",
  pathRuleList: "README.md",
  postprocess: async (content, path) => {
    const options = await prettier.resolveConfig(path);
    return prettier.format(content, { ...options, parser: "markdown" });
  },
};

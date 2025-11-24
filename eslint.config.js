import pluginJs from "@eslint/js";
import react from "eslint-plugin-react";
import reactHooks from "eslint-plugin-react-hooks";
import { defineConfig } from "eslint/config";
import globals from "globals";
import tseslint from "typescript-eslint";

// based off https://github.com/preactjs/eslint-config-preact/blob/master/index.js
const preactConfig = {
	plugins: { react, "react-hooks": reactHooks },
	settings: {
		react: { version: "16.0" },
		"react-hooks": { additionalEffectHooks: "(useDisposable|useAsyncEffect)" },
	},
	rules: {
		"react/no-deprecated": 2,
		"react/react-in-jsx-scope": 0, // handled this automatically
		"react/display-name": [1, { ignoreTranspilerName: false }],
		"react/jsx-no-bind": [1, { ignoreRefs: true, allowFunctions: true, allowArrowFunctions: true }],
		"react/jsx-no-comment-textnodes": 2,
		"react/jsx-no-duplicate-props": 2,
		"react/jsx-no-target-blank": 2,
		"react/jsx-no-undef": 2,
		"react/jsx-uses-react": 2, // debatable
		"react/jsx-uses-vars": 2,
		"react/jsx-key": [2, { checkFragmentShorthand: true }],
		"react/self-closing-comp": 2,
		"react/prefer-es6-class": 2,
		"react/prefer-stateless-function": 1,
		"react/require-render-return": 2,
		"react/no-danger": 1,
		"react/no-did-mount-set-state": 2,
		"react/no-did-update-set-state": 2,
		"react/no-find-dom-node": 2,
		"react/no-is-mounted": 2,
		"react/no-string-refs": 2,
		"react-hooks/rules-of-hooks": 2,
		"react-hooks/exhaustive-deps": 1,
		"constructor-super": 2,
		"no-caller": 2,
		"no-const-assign": 2,
		"no-delete-var": 2,
		"no-dupe-class-members": 2,
		"no-dupe-keys": 2,
		"no-duplicate-imports": 2,
		"no-else-return": 1,
		"no-empty-pattern": 0,
		"no-empty": 0,
		"no-iterator": 2,
		"no-lonely-if": 2,
		"no-multi-str": 1,
		"no-new-wrappers": 2,
		"no-proto": 2,
		"no-redeclare": 2,
		"no-shadow-restricted-names": 2,
		"no-shadow": 0,
		"no-this-before-super": 2,
		"no-undef-init": 2,
		"no-unneeded-ternary": 2,
		"no-unused-vars": [2, { args: "after-used", ignoreRestSiblings: true }],
		"no-useless-call": 1,
		"no-useless-computed-key": 1,
		"no-useless-concat": 1,
		"no-useless-constructor": 1,
		"no-useless-escape": 1,
		"no-useless-rename": 1,
		"no-var": 1,
		"no-with": 2,
		strict: [2, "never"],
		"object-shorthand": 1,
		"prefer-arrow-callback": 1,
		"prefer-rest-params": 1,
		"prefer-spread": 1,
		"prefer-template": 1,
		quotes: [0, "single", { avoidEscape: true, allowTemplateLiterals: true }],
		radix: 1,
		"unicode-bom": 2,
		"valid-jsdoc": 0,
	},
};

const commonRules = {
	"@typescript-eslint/ban-ts-comment": "off",
	"@typescript-eslint/require-await": "off",
	"@typescript-eslint/strict-boolean-expressions": "warn",
	"no-useless-constructor": "off",
	"@typescript-eslint/require-array-sort-compare": "warn",
	"@typescript-eslint/no-unused-vars": ["warn", {
		argsIgnorePattern: "^_[^_].*$|^_$",
		varsIgnorePattern: "^_[^_].*$|^_$",
		caughtErrorsIgnorePattern: "^_[^_].*$|^_$",
	}],
};

const common = { rules: commonRules };

export default defineConfig([
	{
		files: ["src/**/*", "shared/**/*"],
		extends: [
			pluginJs.configs.recommended,
			preactConfig,
			...tseslint.configs.recommendedTypeChecked,
			common,
		],
		languageOptions: { globals: { ...globals.browser }, parserOptions: { projectService: true } },
	},
	{ ignores: ["dist"] },
	{
		files: ["scripts/**/*", "shared/**/*"],
		extends: [pluginJs.configs.recommended, ...tseslint.configs.recommendedTypeChecked, common],
		languageOptions: { globals: { ...globals.node }, parserOptions: { projectService: true } },
	},
]);

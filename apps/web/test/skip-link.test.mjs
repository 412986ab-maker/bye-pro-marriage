import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const homePage = readFileSync(new URL("../app/page.tsx", import.meta.url), "utf8");
const globalStyles = readFileSync(new URL("../app/globals.css", import.meta.url), "utf8");

test("landing page offers a keyboard skip link before the site header", () => {
  const linkIndex = homePage.indexOf(
    '<a className="skip-link" href="#welcome-title">تجاوز إلى المحتوى الرئيسي</a>'
  );
  const headerIndex = homePage.indexOf("<header className=\"welcome-header\">");

  assert.notEqual(linkIndex, -1, "the skip link should have a clear Arabic label and target");
  assert.ok(headerIndex > linkIndex, "the skip link must be the first control before navigation");
  assert.match(
    homePage,
    /<h1\b[^>]*id="welcome-title"[^>]*tabIndex=\{-1\}/,
    "the target heading must receive programmatic focus after navigation"
  );
});

test("skip link is visually hidden until keyboard focus and then brought into view", () => {
  const hiddenRule = globalStyles.match(/\.skip-link\s*\{([^}]*)\}/)?.[1];
  const focusRule = globalStyles.match(/\.skip-link:focus-visible\s*\{([^}]*)\}/)?.[1];

  assert.ok(hiddenRule, "a centralized skip-link style should exist");
  assert.match(hiddenRule, /position:\s*fixed/);
  assert.match(hiddenRule, /transform:\s*translateY\(calc\(-100%/);
  assert.ok(focusRule, "a keyboard-focus state should exist");
  assert.match(focusRule, /transform:\s*translateY\(0\)/);
  assert.match(
    globalStyles,
    /:where\(a, button, input, select, textarea, \[tabindex\]\):focus-visible/,
    "the link and focusable heading should retain the shared visible focus indicator"
  );
});

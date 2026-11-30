import { useEffect } from "react";
import { toArabicDigits } from "../utils/arabic";

// العناصر اللي ما نلمسش أرقامها (إدخال/كود)، أو أي عنصر عليه data-latin-digits
const SKIP_TAGS = new Set(["INPUT", "TEXTAREA", "SCRIPT", "STYLE", "CODE", "PRE", "NOSCRIPT"]);
const HAS_LATIN = /[0-9]/;
const ATTRS = ["placeholder", "title", "aria-label"];

const skip = (el: Element | null): boolean => {
  for (let e = el; e; e = e.parentElement) {
    if (SKIP_TAGS.has(e.tagName)) return true;
    if (e.hasAttribute("data-latin-digits") || (e as HTMLElement).isContentEditable) return true;
  }
  return false;
};

const fixText = (node: Text) => {
  const v = node.nodeValue;
  if (!v || !HAS_LATIN.test(v) || skip(node.parentElement)) return;
  node.nodeValue = toArabicDigits(v);
};

const fixAttrs = (el: Element) => {
  if (el.hasAttribute("data-latin-digits")) return;
  for (const a of ATTRS) {
    const v = el.getAttribute(a);
    if (v && HAS_LATIN.test(v)) el.setAttribute(a, toArabicDigits(v));
  }
};

const fixTree = (root: Node) => {
  if (root.nodeType === Node.TEXT_NODE) return fixText(root as Text);
  if (root.nodeType !== Node.ELEMENT_NODE) return;
  const el = root as Element;
  if (skip(el)) return;
  fixAttrs(el);
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    if (n.nodeType === Node.TEXT_NODE) fixText(n as Text);
    else fixAttrs(n as Element);
  }
};

/**
 * توحيد الأرقام في الواجهة كلها لأرقام عربية (٠١٢٣...) — بما فيها رسايل السيرفر والتواريخ والتليفونات.
 * بيراقب أي تغيير في الصفحة ويحوّل الأرقام في النصوص (مش في خانات الإدخال).
 */
const ArabicDigits = () => {
  useEffect(() => {
    fixTree(document.body);
    const observer = new MutationObserver((mutations) => {
      for (const m of mutations) {
        if (m.type === "characterData") fixText(m.target as Text);
        else if (m.type === "attributes") fixAttrs(m.target as Element);
        else m.addedNodes.forEach(fixTree);
      }
    });
    observer.observe(document.body, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: ATTRS,
    });
    // عنوان التاب
    const t = document.querySelector("title");
    const titleObs = new MutationObserver(() => {
      if (HAS_LATIN.test(document.title)) document.title = toArabicDigits(document.title);
    });
    if (t) titleObs.observe(t, { childList: true, characterData: true, subtree: true });
    return () => {
      observer.disconnect();
      titleObs.disconnect();
    };
  }, []);
  return null;
};

export default ArabicDigits;

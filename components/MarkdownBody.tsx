import {
  Children,
  cloneElement,
  isValidElement,
  type JSX,
  type ReactNode,
} from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { MermaidDiagram } from "./MermaidDiagram";

const ALERT_RE =
  /^\[!(IMPORTANT|NOTE|TIP|WARNING|CAUTION)\](?:[ \t]*\r?\n|[ \t]+|$)/;

function extractText(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") {
    return String(node);
  }
  if (Array.isArray(node)) {
    return node.map(extractText).join("");
  }
  if (isValidElement<{ children?: ReactNode }>(node)) {
    return extractText(node.props.children);
  }
  return "";
}

function hasNonEmptyContent(nodes: ReactNode[]): boolean {
  return nodes.some((node) =>
    typeof node === "string" ? node.trim().length > 0 : node != null,
  );
}

function parseAlert(
  children: ReactNode,
): { kind: string; body: ReactNode[] } | null {
  const blocks = Children.toArray(children);
  const firstIdx = blocks.findIndex(
    (child) => !(typeof child === "string" && child.trim() === ""),
  );
  if (firstIdx === -1) return null;

  const firstBlock = blocks[firstIdx];
  if (
    !isValidElement<{ children?: ReactNode }>(firstBlock) ||
    firstBlock.type !== "p"
  ) {
    return null;
  }

  const pChildren = Children.toArray(firstBlock.props.children);
  if (pChildren.length === 0 || typeof pChildren[0] !== "string") {
    return null;
  }

  const match = pChildren[0].match(ALERT_RE);
  if (!match) return null;

  const kind = match[1];
  const remainder = pChildren[0].slice(match[0].length);
  const restPChildren = pChildren.slice(1);

  let nextPChildren: ReactNode[];
  if (remainder.length > 0) {
    nextPChildren = [remainder, ...restPChildren];
  } else {
    nextPChildren = [...restPChildren];
    if (
      nextPChildren.length > 0 &&
      isValidElement(nextPChildren[0]) &&
      nextPChildren[0].type === "br"
    ) {
      const afterBr = nextPChildren.slice(1);
      const head = afterBr[0];
      if (typeof head === "string") {
        afterBr[0] = head.replace(/^\r?\n/, "");
      }
      nextPChildren = afterBr;
    }
  }

  const remainingBlocks = blocks.slice(firstIdx + 1);
  const body: ReactNode[] = hasNonEmptyContent(nextPChildren)
    ? [cloneElement(firstBlock, undefined, ...nextPChildren), ...remainingBlocks]
    : remainingBlocks;

  return { kind, body };
}

const components: Components = {
  a({ href, children }) {
    if (href && (href.startsWith("http://") || href.startsWith("https://"))) {
      return (
        <a href={href} target="_blank" rel="noreferrer">
          {children}
        </a>
      );
    }
    return <a href={href}>{children}</a>;
  },

  table({ children }) {
    return (
      <div className="sheet comparison-card story-table-wrap">
        <table className="story-table">{children}</table>
      </div>
    );
  },

  hr() {
    return <hr className="story-divider" />;
  },

  pre({ children }) {
    const childArray = Children.toArray(children).filter(
      (child) => !(typeof child === "string" && child.trim() === ""),
    );
    const single = childArray.length === 1 ? childArray[0] : null;
    if (
      isValidElement<{ className?: string; children?: ReactNode }>(single) &&
      typeof single.props.className === "string" &&
      /\blanguage-mermaid\b/.test(single.props.className)
    ) {
      const raw = extractText(single.props.children).replace(/\n$/, "");
      return <MermaidDiagram chart={raw} />;
    }
    return <pre className="sheet comparison-card story-code">{children}</pre>;
  },

  code({ children, className }) {
    return <code className={className}>{children}</code>;
  },

  blockquote({ children }) {
    const alert = parseAlert(children);
    if (alert) {
      return (
        <aside
          className={`sheet story-callout story-callout-${alert.kind.toLowerCase()}`}
          role="note"
        >
          <p className="card-kicker">{alert.kind}</p>
          <div className="story-callout-body">{alert.body}</div>
        </aside>
      );
    }
    return <blockquote className="story-quote">{children}</blockquote>;
  },
};

export function MarkdownBody({ content }: { content: string }): JSX.Element {
  return (
    <div className="article-copy story-markdown">
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
        {content}
      </ReactMarkdown>
    </div>
  );
}

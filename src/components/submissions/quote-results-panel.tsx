import { Download, FileText } from "lucide-react";
import type { SubmissionQuote } from "@/types/domain";
import { shortDate } from "@/lib/format";

export function QuoteResultsPanel({ quotes }: { quotes: SubmissionQuote[] }) {
  if (!quotes.length) {
    return (
      <div className="empty-state">
        <FileText size={28} />
        <strong>No quotations captured yet</strong>
        <span className="muted">When the agent downloads insurer quotation PDFs, they will appear here on the submission.</span>
      </div>
    );
  }

  return (
    <div className="quote-results-grid">
      {quotes.map((quote) => (
        <article className="quote-result-card" key={quote.id}>
          <div className="quote-result-icon">
            <FileText size={20} />
          </div>
          <div className="quote-result-body">
            <div className="quote-result-title">
              <strong>{quote.quoteReference ?? quote.id}</strong>
              <span className="muted">{shortDate(quote.extractedAt)}</span>
            </div>
            <div className="quote-result-premium">
              {quote.currency} {quote.premium.toLocaleString()}
            </div>
            <div className="quote-result-meta">
              <span>Portal: {quote.portalId}</span>
              <span>Job: {quote.portalJobId}</span>
            </div>
          </div>
          {quote.quotePdfUrl ? (
            <a className="button primary" href={quote.quotePdfUrl} target="_blank" rel="noreferrer">
              <Download size={16} />
              Open quotation PDF
            </a>
          ) : (
            <span className="badge neutral">PDF not captured</span>
          )}
        </article>
      ))}
    </div>
  );
}

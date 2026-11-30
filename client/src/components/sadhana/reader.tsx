import { useEffect, useRef, useState } from "react";
import type { PDFDocumentProxy, RenderTask } from "pdfjs-dist";
import { BookOpen, Check, ChevronLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Activity } from "@/lib/sadhana/core";
import { getStats, readStep, unitLabel } from "@/lib/sadhana/core";
import { useSadhana } from "@/lib/sadhana/store";
import { resumePage, textFor } from "@/lib/sadhana/texts";
import { useLang } from "./parts";

const MAX_SCALE = 2;
const NEARBY = "150% 0px";

/**
 * Opens a PDF with the PDF renderer, which is loaded only when a book is first read.
 */
async function openPdf(url: string): Promise<PDFDocumentProxy> {
  const [pdfjs, worker] = await Promise.all([import("pdfjs-dist"), import("pdfjs-dist/build/pdf.worker.min.mjs?url")]);
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
  return pdfjs.getDocument({ url }).promise;
}

/**
 * Draws one page of the book once it nears the screen, and frees it again when it is far away.
 */
function Page({ pdf, number, ratio, root }: { pdf: PDFDocumentProxy; number: number; ratio: number; root: HTMLElement | null }) {
  const holder = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [near, setNear] = useState(false);

  useEffect(() => {
    if (!holder.current || !root) return;
    const observer = new IntersectionObserver(([entry]) => setNear(entry.isIntersecting), { root, rootMargin: NEARBY });
    observer.observe(holder.current);
    return () => observer.disconnect();
  }, [root]);

  useEffect(() => {
    if (!near || !canvas.current || !holder.current) return;
    let live = true;
    let task: RenderTask | undefined;
    const target = canvas.current;
    const width = holder.current.clientWidth;
    pdf.getPage(number).then(page => {
      if (!live) return;
      const base = page.getViewport({ scale: 1 });
      const viewport = page.getViewport({ scale: (width / base.width) * Math.min(MAX_SCALE, window.devicePixelRatio || 1) });
      target.width = viewport.width;
      target.height = viewport.height;
      task = page.render({ canvasContext: target.getContext("2d")!, viewport });
      task.promise.catch(() => {});
    });
    return () => {
      live = false;
      task?.cancel();
      target.width = 0;
      target.height = 0;
    };
  }, [near, pdf, number]);

  return (
    <div ref={holder} data-page={number} className="bg-white shadow-sm" style={{ aspectRatio: String(ratio) }}>
      {near && <canvas ref={canvas} className="block w-full h-full" />}
    </div>
  );
}

/**
 * Shows a practice's book as PDF pages to read in place, reopening at the page where the reader last stopped.
 *
 * The page is kept in memory while scrolling and saved when the reader is closed or the tab is hidden.
 */
export function Reader({ activity, onClose }: { activity: Activity; onClose: () => void }) {
  const { lang, t } = useLang();
  const { entries, bookmarks, today, logAmount, setBookmark } = useSadhana();
  const textId = activity.catalogId || "";
  const info = textFor(textId);
  const stats = getStats(activity, entries[activity.id] || {}, today);
  const [saved] = useState(() => bookmarks[textId]);
  const [pdf, setPdf] = useState<PDFDocumentProxy | null>(null);
  const [ratio, setRatio] = useState(0.7);
  const [failed, setFailed] = useState(false);
  const [page, setPage] = useState(1);
  const [scroller, setScroller] = useState<HTMLDivElement | null>(null);
  const place = useRef(0);
  const url = info?.pdf;

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  useEffect(() => {
    if (!url) return;
    let live = true;
    let opened: PDFDocumentProxy | undefined;
    openPdf(url)
      .then(async doc => {
        opened = doc;
        const first = (await doc.getPage(1)).getViewport({ scale: 1 });
        if (!live) return;
        setRatio(first.width / first.height);
        setPdf(doc);
      })
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
      opened?.destroy();
    };
  }, [url]);

  useEffect(() => {
    if (!pdf || !scroller) return;
    const start = resumePage(saved, pdf.numPages);
    const node = scroller.querySelector<HTMLElement>(`[data-page="${start}"]`);
    scroller.scrollTop = node && start > 1 ? node.offsetTop : 0;
    place.current = start;
    setPage(start);
  }, [pdf, scroller, saved]);

  useEffect(() => {
    /**
     * Saves the current page when the tab is hidden or closed.
     */
    const save = () => {
      if (place.current > 0) setBookmark(textId, { page: place.current });
    };
    document.addEventListener("visibilitychange", save);
    window.addEventListener("pagehide", save);
    return () => {
      document.removeEventListener("visibilitychange", save);
      window.removeEventListener("pagehide", save);
      save();
    };
  }, [textId, setBookmark]);

  if (!info) return null;

  /**
   * Notes the page at the top of the screen as the one to come back to, once the saved page has been restored.
   */
  const track = () => {
    if (!scroller || place.current === 0) return;
    const top = scroller.scrollTop + scroller.clientHeight * 0.3;
    let current = 1;
    scroller.querySelectorAll<HTMLElement>("[data-page]").forEach(node => {
      if (node.offsetTop <= top) current = Number(node.dataset.page);
    });
    place.current = current;
    setPage(current);
  };

  /**
   * Scrolls straight to a page number typed by the reader.
   */
  const jump = (value: string) => {
    const wanted = Math.max(1, Math.min(parseInt(value, 10) || 1, pdf?.numPages || 1));
    const node = scroller?.querySelector<HTMLElement>(`[data-page="${wanted}"]`);
    if (node && scroller) scroller.scrollTop = node.offsetTop;
  };

  const unread = activity.kind === "text" ? stats.remaining !== 0 : !stats.doneToday;
  const unit = activity.unit[lang];
  const step = readStep(activity, stats.today);

  return (
    <div className="fixed inset-0 z-[70] bg-background flex flex-col" data-testid="sadhana-reader">
      <div className="border-b">
        <div className="max-w-3xl mx-auto w-full px-4 py-3 flex items-center gap-3">
          <Button variant="outline" size="icon" className="h-10 w-10 rounded-full flex-none" onClick={onClose} aria-label={t("మూసివేయి", "Close")}>
            <ChevronLeft />
          </Button>
          <div className="min-w-0 flex-1">
            <div className="font-telugu text-lg font-semibold truncate">{activity.name[lang]}</div>
            <div className="text-xs text-muted-foreground truncate">{info.source.name}</div>
          </div>
          {pdf && (
            <label className="flex items-center gap-1.5 text-sm text-muted-foreground tabular-nums">
              <span className="sr-only">{t("పేజీ", "Page")}</span>
              <input
                key={page}
                defaultValue={page}
                inputMode="numeric"
                onKeyDown={event => { if (event.key === "Enter") jump(event.currentTarget.value); }}
                onBlur={event => { if (Number(event.target.value) !== page) jump(event.target.value); }}
                className="h-10 w-14 rounded-md border bg-background text-center text-foreground"
                data-testid="input-reader-page"
              />
              / {pdf.numPages}
            </label>
          )}
        </div>
      </div>

      <div ref={setScroller} onScroll={track} className="relative flex-1 overflow-y-auto bg-muted/40" data-testid="reader-scroll">
        {failed && <p className="text-center text-muted-foreground pt-16 px-6">{t("పుస్తకం తెరవలేకపోయాం. ఇంటర్నెట్ చూసి మళ్ళీ ప్రయత్నించండి.", "Could not open the book. Check your connection and try again.")}</p>}
        {!failed && !pdf && <p className="text-center text-muted-foreground pt-16">{t("తెరుస్తోంది…", "Opening…")}</p>}
        {pdf && (
          <div className="max-w-3xl mx-auto w-full py-3 space-y-3">
            {Array.from({ length: pdf.numPages }, (_, i) => <Page key={i} pdf={pdf} number={i + 1} ratio={ratio} root={scroller} />)}
          </div>
        )}
      </div>

      {pdf && unread && (
        <div className="border-t bg-background">
          <div className="max-w-3xl mx-auto w-full px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            <Button className="w-full min-h-12 text-base" onClick={() => logAmount(activity.id, activity.kind === "text" ? step : 1)} data-testid="button-reader-finish">
              <Check />
              {activity.kind === "text"
                ? step > 1 || !activity.totalTarget
                  ? lang === "te" ? `${step} ${unit} చదివాను` : `Read ${step} ${unit.toLowerCase()}`
                  : lang === "te" ? `${unitLabel(activity.unit, 1, lang)} ${stats.total + 1} చదివాను` : `Finished ${unitLabel(activity.unit, 1, lang)} ${stats.total + 1}`
                : t("పఠనం పూర్తయింది", "Mark as done today")}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Offers to read a practice's book in place, saying which page it will reopen at; renders nothing when no book has been added.
 */
export function ReadButton({ activity }: { activity: Activity }) {
  const { t } = useLang();
  const { bookmarks } = useSadhana();
  const [open, setOpen] = useState(false);
  if (!textFor(activity.catalogId)) return null;
  const page = bookmarks[activity.catalogId || ""]?.page || 1;

  return (
    <>
      <Button variant="outline" className="w-full min-h-12 text-base" onClick={() => setOpen(true)} data-testid="button-read">
        <BookOpen />
        {page > 1 ? `${t("చదవడం కొనసాగించు · పేజీ", "Continue reading · page")} ${page}` : t("ఇక్కడే చదవండి", "Read it here")}
      </Button>
      {open && <Reader activity={activity} onClose={() => setOpen(false)} />}
    </>
  );
}

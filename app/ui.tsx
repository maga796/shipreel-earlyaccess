"use client";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { FormEvent } from "react";

function subscribeTheme(onChange: () => void): () => void {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme"],
  });
  return () => observer.disconnect();
}
export function ThemeToggle() {
  const dark = useSyncExternalStore(
    subscribeTheme,
    () => document.documentElement.dataset.theme === "dark",
    () => false,
  );
  function toggleTheme(): void {
    const theme: string = dark ? "light" : "dark";
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem("theme", theme);
    } catch {
      /* Theme still works without storage. */
    }
  }
  return (
    <button
      className="theme-toggle"
      type="button"
      onClick={toggleTheme}
      aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
    >
      <svg
        viewBox="0 0 24 24"
        width="18"
        height="18"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        {dark ? (
          <>
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.93 4.93l1.42 1.42M17.65 17.65l1.42 1.42M4.93 19.07l1.42-1.42M17.65 6.35l1.42-1.42" />
          </>
        ) : (
          <path d="M20 14.2A8 8 0 0 1 9.8 4 8 8 0 1 0 20 14.2z" />
        )}
      </svg>
    </button>
  );
}
export async function submitWaitlist(
  email: string,
  role: string,
): Promise<void> {
  const response: Response = await fetch("/api/waitlist", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, role }),
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error("Waitlist signup failed.");
}
export function WaitlistForm() {
  const [role, setRole] = useState<string>("App builder");
  const [status, setStatus] = useState<string>("");
  const [pending, setPending] = useState<boolean>(false);
  const [success, setSuccess] = useState<boolean>(false);
  const inputRef = useRef<HTMLInputElement>(null);
  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ): Promise<void> {
    event.preventDefault();
    if (pending) return;
    const input: HTMLInputElement | null = inputRef.current;
    if (!input) return;
    const email: string = input.value.trim();
    if (
      !email ||
      !input.validity.valid ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ) {
      setStatus("Enter a valid email address.");
      input.focus();
      return;
    }
    setPending(true);
    setStatus("");
    try {
      await submitWaitlist(email, role);
      setSuccess(true);
    } catch {
      setStatus("Couldn't save your email. Try again.");
    } finally {
      setPending(false);
    }
  }
  return (
    <div id="waitlist" className="waitlist">
      {success ? (
        <div className="success" role="status">
          <h3>You&apos;re on the list.</h3>
          <p>We&apos;ll email you when your spot opens.</p>
        </div>
      ) : (
        <>
          <form
            className="email-form"
            noValidate
            onSubmit={handleSubmit}
            aria-busy={pending}
          >
            <label className="sr-only" htmlFor="email">
              Email address
            </label>
            <input
              ref={inputRef}
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="you@company.com"
              required
              aria-describedby="waitlist-status"
              aria-invalid={status === "Enter a valid email address."}
              disabled={pending}
            />
            <button className="button" disabled={pending} type="submit">
              Get early access
            </button>
          </form>
          <div className="role-chips" role="group" aria-label="Your role">
            {["App builder", "Marketer", "Agency"].map((option: string) => (
              <button
                type="button"
                key={option}
                aria-pressed={role === option}
                onClick={() => setRole(option)}
                disabled={pending}
              >
                {option}
              </button>
            ))}
          </div>
          <p id="waitlist-status" className="status" role="status">
            {status}
          </p>
        </>
      )}
    </div>
  );
}
const DEMO_VIDEOS = [
  { source: "success", label: "Success ad preview" },
  { source: "timelapse", label: "Timelapse ad preview" },
  { source: "shop", label: "Shop ad preview" },
] as const;

export function VideoGallery() {
  const [paused, setPaused] = useState<boolean>(false);
  const galleryRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const gallery = galleryRef.current;
    if (!gallery) return;
    const observer = new IntersectionObserver((entries) => {
      gallery.dataset.visible = String(entries[0].isIntersecting);
    });
    observer.observe(gallery);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      className="video-row"
      aria-label="Example ad previews"
      ref={galleryRef}
      data-paused={paused}
    >
      <div className="video-window">
        <div className="video-track">
          <div className="video-group">
            {DEMO_VIDEOS.map((video) => (
              <VideoPreview key={video.source} source={video.source} label={video.label} />
            ))}
          </div>
          <div className="video-group video-repeat" aria-hidden="true">
            {DEMO_VIDEOS.map((video) => (
              <VideoPreview key={video.source} source={video.source} label={video.label} />
            ))}
          </div>
        </div>
      </div>
      <button
        className="gallery-pause"
        type="button"
        aria-pressed={paused}
        onClick={() => setPaused(!paused)}
      >
        {paused ? "Resume movement" : "Pause movement"}
      </button>
    </div>
  );
}

export function VideoPreview({
  source,
  label,
}: {
  source: string;
  label: string;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const video: HTMLVideoElement | null = videoRef.current;
    if (!video) return;
    const observer = new IntersectionObserver(
      (entries: IntersectionObserverEntry[]) => {
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.2)
            void video.play().catch(() => {
              /* Preserve poster when media is absent or autoplay is blocked. */
            });
          else video.pause();
        }
      },
      { threshold: [0, 0.2] },
    );
    observer.observe(video);
    return () => {
      observer.disconnect();
      video.pause();
    };
  }, []);
  return (
    <div className="video-tile">
      <video
        ref={videoRef}
        aria-label={label}
        src={`/videos/${source}.mp4`}
        poster={`/videos/${source}.jpg`}
        muted
        loop
        autoPlay
        playsInline
        preload="metadata"
      />
      <span className="play-badge" aria-hidden="true">
        ▶
      </span>
    </div>
  );
}

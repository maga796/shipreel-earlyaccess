import Image from "next/image";
import { ThemeToggle, WaitlistForm, VideoPreview } from "./ui";

const perks = [
  {
    icon: "✦",
    title: "First in line",
    description: "Get in before the public launch, in the order you joined.",
  },
  {
    icon: "◆",
    title: "Founding price",
    description: "Keep your early price for as long as you stay subscribed.",
  },
  {
    icon: "✉",
    title: "A direct line",
    description:
      "Tell us what to build next. Early members decide the roadmap.",
  },
];
const questions = [
  {
    question: "When do invites go out?",
    answer:
      "In small groups over the coming weeks. We'll email you when it's your turn.",
  },
  {
    question: "Is early access free?",
    answer:
      "No. Early members pay a discounted founding price, and failed videos are refunded.",
  },
  {
    question: "What do I need to start?",
    answer:
      "Screenshots or a screen recording of your app or site, and a social account to post to.",
  },
  {
    question: "Who is it for?",
    answer:
      "App builders, marketers and agencies who want more ad videos with less editing.",
  },
];
function Logo() {
  return (
    <span className="logo">
      <Image
        className="logo-mark"
        src="/shipreelr-logo.svg"
        alt=""
        width={22}
        height={22}
        unoptimized
      />
      <span className="logo-text">Shipreelr</span>
    </span>
  );
}
export default function Home() {
  return (
    <>
      <header className="navigation container">
        <nav className="nav-pill" aria-label="Main navigation">
          <a className="brand" href="#top" aria-label="Shipreelr home">
            <Logo />
          </a>
          <a className="nav-link" href="#perks">
            What you get
          </a>
          <a className="nav-link" href="#faq">
            FAQ
          </a>
          <ThemeToggle />
          <a className="button nav-join" href="#waitlist">
            Join waitlist
          </a>
        </nav>
      </header>
      <main id="top" className="container">
        <section className="hero" aria-labelledby="hero-heading">
          <h1 id="hero-heading">
            Be first to turn screen recordings into ads.
          </h1>
          <p className="hero-copy">
            Shipreelr makes the videos, posts them for you, and learns what
            works. Join the waitlist for early access.
          </p>
          <WaitlistForm />
        </section>
        <div className="video-row" aria-label="Example ad previews">
          <VideoPreview source="success" label="Success ad preview" />
          <VideoPreview source="timelapse" label="Timelapse ad preview" />
          <VideoPreview source="shop" label="Shop ad preview" />
        </div>
        <section id="perks" className="perks" aria-labelledby="perks-heading">
          <h2 id="perks-heading">What early members get.</h2>
          <p className="section-copy">
            Spots open in small groups, in the order people join.
          </p>
          <div className="perks-grid">
            {perks.map((perk) => (
              <article className="perk-card card" key={perk.title}>
                <span className="perk-icon" aria-hidden="true">
                  {perk.icon}
                </span>
                <h3>{perk.title}</h3>
                <p>{perk.description}</p>
              </article>
            ))}
          </div>
        </section>
        <section id="faq" className="faq" aria-labelledby="faq-heading">
          <div className="faq-intro">
            <h2 id="faq-heading">Questions, answered.</h2>
            <p>Early access details may change before launch.</p>
          </div>
          <div>
            {questions.map((item) => (
              <details className="faq-item card" key={item.question}>
                <summary>
                  {item.question}
                  <span className="faq-plus" aria-hidden="true">
                    +
                  </span>
                </summary>
                <p>{item.answer}</p>
              </details>
            ))}
          </div>
        </section>
      </main>
      <footer className="footer container">
        <div className="footer-inner">
          <div className="footer-row">
            <Logo />
            <small>© 2026 Shipreelr</small>
          </div>
          <div className="wordmark" aria-hidden="true">
            Shipreelr
          </div>
        </div>
      </footer>
    </>
  );
}

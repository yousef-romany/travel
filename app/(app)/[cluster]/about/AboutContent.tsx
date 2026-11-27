import Image from "next/image";
import Link from "@/components/ClusterLink";
import { Button } from "@/components/ui/button";
import {
  ArrowRight,
  Clock,
  Compass,
  Globe,
  Handshake,
  MapPin,
  MessageCircle,
  Plus,
  ShieldCheck,
  Sparkles,
  Star,
  Users,
} from "lucide-react";
import PlacesHero from "@/components/places/PlacesHero";
import SectionHeading from "@/components/sections/SectionHeading";
import FinalCtaSection from "@/components/sections/FinalCtaSection";
import HowItWorksSection from "../components/home/server/HowItWorksSection";

const STORY_IMAGE =
  "https://res.cloudinary.com/dir8ao2mt/image/upload/v1764621217/21_Beautiful_Places_to_Travel_in_Egypt_You_Must__f6bw1r.jpg";
const PEOPLE_IMAGE =
  "https://res.cloudinary.com/dir8ao2mt/image/upload/v1738112213/young-tourist-wearing-blue-turban-standing-near-great-sphinx-giza-cairo-egypt_1_sjvfoh.jpg";
const TRUSTPILOT = "https://www.trustpilot.com/review/zoeholidays.com";

/** Only facts the site states elsewhere (hero trust row, Trustpilot badge). */
const FACTS = [
  { icon: Clock, value: "40+ years", label: "Family-run, guiding travelers in Egypt" },
  { icon: Star, value: "4.8 / 5", label: "Rated by travelers on Trustpilot", href: TRUSTPILOT },
  { icon: Users, value: "Private", label: "Private & small-group trips only" },
  { icon: MessageCircle, value: "24/7", label: "WhatsApp support during your trip" },
];

const VALUES = [
  {
    icon: Compass,
    title: "Local Egyptian guides",
    text: "Egyptologists and local specialists who bring every temple, tomb and market to life.",
  },
  {
    icon: Sparkles,
    title: "Trips built around you",
    text: "Your dates, your pace, your hotel level. Every itinerary is tailored before you travel.",
  },
  {
    icon: Handshake,
    title: "Honest and transparent",
    text: "Clear prices and clear itineraries: you see what is included and what is not, from the first message.",
  },
  {
    icon: ShieldCheck,
    title: "Safety and comfort first",
    text: "Private transfers, vetted hotels and a team you can reach at any time while you are in Egypt.",
  },
  {
    icon: MapPin,
    title: "Authentic experiences",
    text: "Beyond the famous sights: local food, villages and the stories only people who live here can tell.",
  },
  {
    icon: Globe,
    title: "Responsible tourism",
    text: "We work with local people and respect the heritage we show, so it is still there for the next travelers.",
  },
];

export const ABOUT_FAQS = [
  {
    question: "Who is ZoeHoliday?",
    answer:
      "ZoeHoliday is a family-run travel company based in Luxor, Egypt. For over 40 years we have planned private trips across Egypt with local guides: the Pyramids, Luxor and Aswan, Nile cruises, the Red Sea and the Western Desert.",
  },
  {
    question: "What kind of trips do you offer?",
    answer:
      "Day tours, Nile cruises and multi-day journeys, all private or small-group. Every trip can be tailored to your dates, pace and hotel level.",
  },
  {
    question: "Can you customize an itinerary for me?",
    answer:
      "Yes. Send us an inquiry with your dates, group size and the places you want to see, and a local travel expert will design the trip with you.",
  },
  {
    question: "How do I book a trip?",
    answer:
      "Open any trip and press Inquire & Book, or use the contact form. There is no account and no payment needed to ask. We reply with a tailored plan, and you confirm when it feels right.",
  },
  {
    question: "What is included in the price?",
    answer:
      "Every trip page lists exactly what is included and what is not. It usually covers private transport, guiding and entrance fees, plus hotels on multi-day trips.",
  },
  {
    question: "How can I reach your team?",
    answer: "Through the contact form, on WhatsApp, or by email at info@zoeholidays.com.",
  },
];

/** About page: story, facts, values, how booking works, FAQ, call to action. */
export default function AboutContent() {
  return (
    <>
      <PlacesHero
        image={STORY_IMAGE}
        imageAlt="Temples along the Nile in Egypt"
        eyebrow="About us"
        title="Your trusted Egypt travel experts"
        subtitle="A family-run company based in Luxor that plans private trips across Egypt with local guides, for travelers who want to see it properly."
        crumbs={[{ label: "Home", href: "/" }, { label: "About Us" }]}
      />

      {/* Our story */}
      <section id="about-story" className="!w-full px-4 py-16 sm:px-6 sm:py-24 md:px-8">
        <div className="mx-auto grid max-w-7xl items-center gap-10 min-[1024px]:grid-cols-2 min-[1024px]:gap-16">
          <div>
            <SectionHeading align="left" eyebrow="Our story" title="Sharing the Egypt we grew up in" className="!mb-6" />
            <div className="space-y-5 [&_p]:!text-lg [&_p]:!leading-[1.8]">
              <p>
                ZoeHoliday was born from a simple passion: sharing the magic of Egypt with the world. For over 40 years, our
                family has guided travelers through the Pyramids of Giza, the temples of Luxor and along the Nile.
              </p>
              <p>
                We are still a family business, based in Luxor. Every journey is planned with the same personal care, local knowledge and love
                for our homeland as on day one, and guided by people who know these places best.
              </p>
            </div>
            <div className="mt-8 flex flex-col gap-3 md:flex-row">
              <Link href="/programs">
                <Button size="lg" data-season-accent="button" className="h-12 w-full gap-2 px-8 text-base font-semibold md:w-auto">
                  See our trips
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </Button>
              </Link>
              <Link href="/contact">
                <Button size="lg" variant="outline" className="h-12 w-full border-primary/40 px-8 text-base font-semibold text-primary md:w-auto">
                  Plan your trip
                </Button>
              </Link>
            </div>
          </div>
          <div className="relative aspect-[4/3] overflow-hidden rounded-3xl border border-primary/20 shadow-2xl">
            <Image src={PEOPLE_IMAGE} alt="A traveler at the Great Sphinx of Giza" fill sizes="(max-width: 1024px) 100vw, 600px" className="object-cover" />
          </div>
        </div>
      </section>

      {/* Facts */}
      <section aria-label="ZoeHoliday in numbers" className="!w-full px-4 sm:px-6 md:px-8">
        <ul className="mx-auto grid max-w-7xl grid-cols-2 divide-primary/15 overflow-hidden rounded-3xl border border-primary/20 bg-card/50 md:grid-cols-4 md:divide-x">
          {FACTS.map(({ icon: Icon, value, label, href }) => {
            const body = (
              <>
                <Icon className="mb-3 h-6 w-6 text-primary" aria-hidden />
                <span className="block text-3xl font-bold text-primary [font-family:var(--font-display),serif]">{value}</span>
                <span className="mt-1 block text-sm text-primary/80">{label}</span>
              </>
            );
            return (
              <li key={label} className="p-6">
                {href ? (
                  <a href={href} target="_blank" rel="noopener noreferrer" className="block hover:underline underline-offset-4">
                    {body}
                  </a>
                ) : (
                  body
                )}
              </li>
            );
          })}
        </ul>
      </section>

      {/* Values */}
      <section id="about-values" className="!w-full px-4 py-16 sm:px-6 sm:py-24 md:px-8">
        <div className="mx-auto max-w-7xl">
          <SectionHeading
            eyebrow="What we stand for"
            title="Why travel with us"
            subtitle="The way we have always worked, and the reason travelers come back and send their friends."
          />
          <div className="grid gap-5 md:grid-cols-2 min-[1024px]:grid-cols-3">
            {VALUES.map(({ icon: Icon, title, text }) => (
              <div key={title} className="rounded-3xl border border-primary/20 bg-card/50 p-6 transition-colors hover:border-primary/45 sm:p-7">
                <span className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/15">
                  <Icon className="h-6 w-6 text-primary" aria-hidden />
                </span>
                <h3 className="mb-2 !text-xl font-bold">{title}</h3>
                <p className="!leading-relaxed">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <HowItWorksSection />

      {/* FAQ (also sent as FAQPage structured data by the page) */}
      <section id="about-faq" className="!w-full bg-secondary/30 px-4 py-16 sm:px-6 sm:py-24 md:px-8">
        <div className="mx-auto grid max-w-6xl gap-10 min-[1024px]:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] min-[1024px]:gap-16">
          <div className="min-[1024px]:sticky min-[1024px]:top-28 min-[1024px]:self-start">
            <SectionHeading align="left" eyebrow="FAQ" title="Questions about us" className="!mb-6" />
            <Link href="/contact" className="inline-flex items-center gap-2 font-semibold text-primary underline-offset-4 hover:underline">
              <MessageCircle className="h-5 w-5" aria-hidden />
              Ask us anything
            </Link>
          </div>
          <div className="divide-y divide-primary/15 rounded-3xl border border-primary/20 bg-card/70 px-5 sm:px-8">
            {ABOUT_FAQS.map((faq, i) => (
              <details key={faq.question} className="group py-5" open={i === 0}>
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-left [&::-webkit-details-marker]:hidden">
                  <h3 className="!text-base font-semibold sm:!text-lg">{faq.question}</h3>
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-primary/30 text-primary transition-transform duration-300 group-open:rotate-45">
                    <Plus className="h-4 w-4" aria-hidden />
                  </span>
                </summary>
                <p className="mt-3 pr-10 !leading-relaxed">{faq.answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <FinalCtaSection />
    </>
  );
}

import React, { useState, useEffect, useRef } from "react";
import Typed from "typed.js";
import { Link } from "react-router-dom";
import ThreePillars from "../components/ThreePillars";
import SEO from "../components/SEO";
import whentoseek from "../assets/photo/WhenToSeek.webp";
import whentoseekAvif from "../assets/photo/WhenToSeek.avif";
import ethicalguide from "../assets/photo/ethicalGuidance.webp";
import heroLcpImage from "../assets/photo/hero-lcp.webp";
import heroLcpImageAvif from "../assets/photo/hero-lcp.avif";
import beliefSecondaryImage from "../assets/photo/Rectangle 151.webp";
import boosterImage from "../assets/photo/Rectangle 162.webp";
import chairmanMessageImage from "../assets/photo/chairman-message.webp";
import sectionBg from "../assets/photo/bg.webp";
import sectionBgAvif from "../assets/photo/bg.avif";
import HowNITWorks from "../components/HowNITWorks";
import NITicon from "../assets/photo/NIT ICON.webp";
import Footer from "../components/Footer";
import asknit from "../assets/photo/asknit.webp";
import asknitAvif from "../assets/photo/asknit.avif";
import { RiChatAiLine } from "react-icons/ri";

const timedHeroTexts = [
  {
    time: 0,
    text: "Rebuilding the body's healing intelligence through natural cellular balance.",
  },

  {
    time: 8.15,
    text: "Disease begins when nutrition, toxins, and signals fall out of harmony.",
  },

  {
    time: 16.5,
    text: "Natural Immunotherapy restores what cells need to repair and survive.",
  },

  {
    time: 24.75,
    text: "Instead of attacking symptoms, it corrects internal biological conditions.",
  },

  {
    time: 33,
    text: "Vitamins, minerals, and coenzymes guide cells back to normal function.",
  },

  {
    time: 41.25,
    text: "As immunity stabilizes, abnormal growths lose their biological support.",
  },

  {
    time: 49.5,
    text: "Organs recover strength when toxicity and overload are resolved.",
  },

  {
    time: 57.75,
    text: "Healing emerges naturally when the body regains cellular intelligence.",
  },
];

const cateringMarqueeText =
  "Thank You NIT • Grateful for My Recovery • Life Saved • Forever Thankful •You Gave Me Hope • Thank You for Healing Me • Blessed & Grateful • Recovered & Thankful • New Life • Endless Gratitude";

const imageSet = (avif, webp) =>
  `image-set(url("${avif}") type("image/avif"), url("${webp}") type("image/webp"))`;

const Home = () => {
  const currentHeroText = timedHeroTexts[0].text;
  const [showHeroPanel, setShowHeroPanel] = useState(true);
  const heroTypedRef = useRef(null);
  const heroTypedInstanceRef = useRef(null);
  const heroCompactTypedRef = useRef(null);
  const heroCompactTypedInstanceRef = useRef(null);
  const heroPanelTimerRef = useRef(null);
  const videoRef = useRef(null);
  const mobileVideoRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMobilePlaying, setIsMobilePlaying] = useState(false);
  const [isMobileProblemsTextExpanded, setIsMobileProblemsTextExpanded] =
    useState(false);
  const [showVideo, setShowVideo] = useState(false);
  const [videoSources, setVideoSources] = useState({
    section: "",
    nitSolution: "",
  });

  const handlePlay = () => {
    videoRef.current.play();
    setIsPlaying(true);
  };

  const handleMobilePlay = () => {
    if (!mobileVideoRef.current) {
      return;
    }
    mobileVideoRef.current.play();
    setIsMobilePlaying(true);
  };

  useEffect(() => {
    let isMounted = true;

    const timer = window.setTimeout(async () => {
      const [sectionVideoModule, nitSolutionModule] = await Promise.all([
        import("../assets/photo/demo.mp4"),
        import("../assets/photo/Natural_Supplement.mp4"),
      ]);

      if (!isMounted) {
        return;
      }

      setVideoSources({
        section: sectionVideoModule.default,
        nitSolution: nitSolutionModule.default,
      });
      setShowVideo(true);
    }, 3000);

    return () => {
      isMounted = false;
      window.clearTimeout(timer);
    };
  }, []);

  useEffect(() => {
    if (!heroTypedRef.current) {
      return;
    }

    const initTyped = (targetRef, instanceRef) => {
      if (!targetRef.current) {
        return;
      }

      if (instanceRef.current) {
        instanceRef.current.destroy();
      }

      instanceRef.current = new Typed(targetRef.current, {
        strings: [currentHeroText],
        typeSpeed: 38,
        backSpeed: 0,
        showCursor: true,
        cursorChar: "|",
      });
    };

    initTyped(heroTypedRef, heroTypedInstanceRef);
    initTyped(heroCompactTypedRef, heroCompactTypedInstanceRef);

    return () => {
      if (heroTypedInstanceRef.current) {
        heroTypedInstanceRef.current.destroy();
        heroTypedInstanceRef.current = null;
      }
      if (heroCompactTypedInstanceRef.current) {
        heroCompactTypedInstanceRef.current.destroy();
        heroCompactTypedInstanceRef.current = null;
      }
    };
  }, [currentHeroText]);

  useEffect(() => {
    heroPanelTimerRef.current = setTimeout(() => {
      setShowHeroPanel(false);
    }, 7000);

    return () => {
      if (heroPanelTimerRef.current) {
        clearTimeout(heroPanelTimerRef.current);
      }
    };
  }, []);

  return (
    <div className="min-h-[100px] w-full bg-[#f4fbe7] absolute">
      <SEO
        title="Natural Immunotherapy Treatment | NIT Care"
        description="Natural Immunotherapy treatments for cancer, kidney disease and chronic conditions."
        canonical="/"
        image={heroLcpImage}
      />
      <style>
        {`
          @keyframes homeMarqueeLeft {
            from { transform: translateX(0); }
            to { transform: translateX(-50%); }
          }

          @keyframes homeMarqueeRight {
            from { transform: translateX(-50%); }
            to { transform: translateX(0); }
          }

          .home-marquee-track {
            width: max-content;
            will-change: transform;
          }

          .home-marquee-track--left {
            animation: homeMarqueeLeft 30s linear infinite;
          }

          .home-marquee-track--right {
            animation: homeMarqueeRight 30s linear infinite;
          }

          .home-marquee-track:hover .home-marquee-track {
            animation-play-state: paused;
          }

          @media (prefers-reduced-motion: reduce) {
            .home-marquee-track {
              animation: none;
            }
          }
        `}
      </style>
      <section className="relative min-h-[100vh] w-full overflow-hidden text-white bg-[#f4fbe7]">
        {/* bg-gradient-to-r from-[#0b5f10]/95 via-[#11841b]/82 to-[#6bca60]/55  */}
        {/* Background Overlay Image */}
        {/* <img
          src={heroBackground}
          alt="Leafy green backdrop"
          className="absolute inset-0 h-full w-full object-cover opacity-60 mix-blend-soft-light"
        /> */}
        <picture className="absolute inset-0 block min-h-[100vh] w-full">
          <source srcSet={heroLcpImageAvif} type="image/avif" />
          <img
            className="h-full min-h-[100vh] w-full object-cover"
            src={heroLcpImage}
            alt=""
            aria-hidden="true"
            width="1920"
            height="461"
            fetchPriority="high"
            decoding="async"
          />
        </picture>

        {/* Content Container */}
        <div
          className={`relative top-40 z-10 mx-auto flex max-w-[1200px] flex-col-reverse gap-8 transition-opacity duration-700 ${
            showHeroPanel ? "opacity-100" : "pointer-events-none opacity-0"
          }
rounded-3xl 
bg-gradient-to-r 
from-[#0b5f10]/45 
via-[#11841b]/40 
to-[#6bca60]/45 
backdrop-blur-2xl 
backdrop-saturate-150
border border-white/20
shadow-xl shadow-black/30
px-6 py-16 
lg:flex-row lg:items-center lg:justify-between lg:px-8`}
        >
          {/* Right side icon */}
          <div
            className="
      flex items-center justify-center
      h-[140px] w-[140px] 
      sm:h-[160px] sm:w-[160px] 
      lg:h-[180px] lg:w-[180px]
      rounded-full
    "
          >
            <img
              src={NITicon}
              alt="Natural Immunotherapy Icon"
              className="
        h-[90px] w-[90px]
        sm:h-[110px] sm:w-[110px]
        lg:h-[125px] lg:w-[125px]
        object-contain
        opacity-100
      "
            />
          </div>

          {/* ---------- LEFT SIDE: Text ---------- */}
          <div className="sm:flex-1 text-start sm:text-left">
            <p className="text-xs sm:text-sm font-semibold uppercase tracking-[0.35em] text-white/85">
              Recharge your health
            </p>

            <h1 className="mt-4 text-[2.2rem] sm:text-[3.2rem] lg:text-[4.2rem] font-limelight leading-tight font-normal text-white">
              Natural Immunotherapy
            </h1>

            <p
              className="
    mt-6
    max-w-full
    sm:max-w-[502px]
    h-auto
    sm:h-[93px]
    text-[22px]
    sm:text-[36px]
    leading-[32px]
    sm:leading-[52px]
    tracking-normal
    font-lora
    font-normal
    text-white
    opacity-100
  "
            >
              <span ref={heroTypedRef} />
            </p>
            <div className="mt-8 flex justify-center sm:justify-start lg:justify-center">
              <a
                href="#therapies"
                className="inline-flex items-center justify-center rounded-full bg-gradient-to-b from-[#76e16d] via-[#31a12d] to-[#0d6615] px-10 py-3 text-lg font-semibold text-white shadow-[0_16px_32px_rgba(20,110,33,0.35)] transition hover:-translate-y-0.5 hover:shadow-[0_18px_36px_rgba(20,110,33,0.45)] font-montserrat"
              >
                Ask Your Problem
              </a>
            </div>
          </div>
        </div>

        <div
          className={`absolute inset-x-0 top-40 z-10 flex justify-center px-6 transition-opacity duration-700 ${
            showHeroPanel ? "pointer-events-none opacity-0" : "opacity-100"
          }`}
        >
          <div className="flex min-h-[280px] w-full max-w-[720px] min-w-[320px] flex-col items-center gap-6 rounded-3xl border border-white/20 bg-white/10 px-8 py-10 text-center backdrop-blur-xl">
            <p
              className="min-h-[40px]
    sm:min-h-[44px]
    md:min-h-[48px] text-[34px] leading-[48px] font-lora font-normal text-white"
            >
              <span ref={heroCompactTypedRef} />
            </p>
            <a
              href="#therapies"
              className="
    inline-flex items-center justify-center
    uppercase rounded-full
    bg-gradient-to-b from-[#76e16d] via-[#31a12d] to-[#0d6615]
    px-10 py-3 text-lg font-semibold text-white
    shadow-[0_16px_32px_rgba(20,110,33,0.35)]
    transition hover:-translate-y-0.5
    hover:shadow-[0_18px_36px_rgba(20,110,33,0.45)]
    font-montserrat
  "
            >
              Ask Your Problem
            </a>
          </div>
        </div>

        <div
          className="
    absolute
    inset-x-0
    top-[98vh]
    h-[20px]
    bg-gradient-to-r
    from-[#0d6615]
    via-[#76e16d]
    to-[#0d6615]
    z-[5]
  "
        />
      </section>

      <section id="therapies" className=" mt-0 bg-[#f7ffe8] pt-20 pb-20">
        <div className="mx-auto max-w-[1180px] px-6 lg:px-10">
          <div className="md:hidden mb-3">
            <div className="relative overflow-hidden -translate-x-8 rounded-tr-[18px] rounded-br-[18px] bg-gradient-to-r from-[#0a5f12] via-[#1a7f1f] to-[#2f8f2d] px-4 py-3 text-center text-white shadow-[0_14px_28px_rgba(7,71,21,0.28)]">
              <h3 className="text-[33px] font-semibold tracking-[0.08em] font-montserrat leading-[1.3]">
                <span className="block">Healing Beyond</span>
                <span className="block">Medicine</span>
              </h3>
            </div>
            <p className="mt-2  px-3 py-2 text-center text-[20px] font-semibold leading-[1.35] text-[#000000] font-montserrat">
              Uniting Nature's Intelligence with Scientific Understanding.
            </p>
          </div>
          <div className="grid items-center gap-12 rounded-[36px] bg-[#f6ffe9] p-8 shadow-none sm:shadow-[0_22px_48px_rgba(22,108,39,0.18)]  lg:grid-cols-[1.05fr,0.95fr]">
            <div>
              <div className="relative overflow-hidden rounded-[32px] bg-white shadow-[0_18px_36px_rgba(22,108,39,0.18)]">
                <div className="absolute left-6 top-6 flex flex-col gap-1.5">
                  <span className="h-1 w-10 rounded-full bg-[#0f8f28]" />
                  <span className="h-1 w-7 rounded-full bg-[#0f8f28]" />
                  <span className="h-1 w-5 rounded-full bg-[#0f8f28]" />
                </div>
                {showVideo && videoSources.section ? (
                  <video
                    className="h-full w-full object-cover"
                    autoPlay
                    muted
                    loop
                    playsInline
                    preload="none"
                    poster={beliefSecondaryImage}
                  >
                    <source src={videoSources.section} type="video/mp4" />
                  </video>
                ) : (
                  <img
                    src={beliefSecondaryImage}
                    alt=""
                    aria-hidden="true"
                    className="h-full w-full object-cover"
                    loading="lazy"
                    decoding="async"
                  />
                )}
              </div>
            </div>

            <div className="space-y-6 text-primary-900">
              <div className="hidden md:flex items-start gap-4">
                <h2 className="text-3xl font-semibold leading-snug text-[#0e4d1b] font-montserrat">
                  <span className="text-[#0d7f1f]">
                    Healing Beyond Medicine
                  </span>
                  <span className="text-[#17371e]">
                    {" "}
                    Uniting Nature's Intelligence with Scientific Understanding.
                  </span>
                </h2>
                <span className="mt-1 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#0d8b1f] text-white shadow-[0_10px_18px_rgba(15,121,39,0.3)]">
                  <svg
                    className="h-5 w-5"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                    aria-hidden="true"
                  >
                    <path d="M20 4H4a2 2 0 0 0-2 2v9.5A2.5 2.5 0 0 0 4.5 18H8l4 3 4-3h3.5A2.5 2.5 0 0 0 22 15.5V6a2 2 0 0 0-2-2z" />
                  </svg>
                </span>
              </div>
              <div className="space-y-4  leading-8 text-[#1f3b1f] font-italic sm:font-lora">
                <p className=" -translate-y-7 italic md:not-italic sm:not-italic font-semibold text-[#0c5c18]  sm:-translate-y-0 text-[16px]">
                  When modern medicine says "no cure,"{" "}
                  <span className="italic md:not-italic sm:not-italic font-bold text-[#0b4713]">
                    Nature whispers "try again."
                  </span>
                </p>
                <p className="text-[#050505]  sm:text-[#0c5c18]">
                  At Natural Immunotherapy (NIT), we bring hope where
                  conventional medicine gives up. Our therapies rebuild the
                  body's natural healing intelligence to cure critical diseases
                  without chemotherapy, surgery, or radiation.
                </p>
                <p className="text-[#050505] sm:text-[#0c5c18]">
                  We have witnessed patients recover from cancer, kidney
                  failure, heart disease, thalassemia, nerve disorders, and
                  spinal atrophy through our scientifically designed Natural
                  Immunotherapy process.
                </p>
              </div>
              <button
                type="button"
                className="inline-flex items-center justify-center rounded-none translate-x-10 sm:translate-x-0 sm:rounded-[6px] bg-gradient-to-b from-[#76e16d] via-[#31a12d] to-[#0d6615] px-6 py-1.5 text-[22px] font-semibold text-white shadow-[0_8px_16px_rgba(20,110,33,0.35)] font-montserrat md:rounded-lg md:px-10 md:py-3 md:text-lg md:shadow-[0_16px_32px_rgba(20,110,33,0.35)] md:transition md:hover:-translate-y-0.5 md:hover:shadow-[0_18px_36px_rgba(20,110,33,0.45)]"
              >
                Our Mission
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* <section
        id="symptom-checker"
        className="bg-[#e9f8dd] py-16 pb-20 px-4 sm:px-6 lg:px-10"
      >
        <div
          className="
    relative
    h-[120px]
    w-full
    mb-8
    -ml-12
    mr-[160px]
    overflow-hidden
    bg-gradient-to-r
    from-[#0a5f12]
    via-[#1a7f1f]
    to-[#2f8f2d]
    px-6
    py-5
    text-center
    text-white
    shadow-[0_18px_36px_rgba(7,71,21,0.35)]
    sm:px-10
    flex
    flex-col
    items-center
    justify-center
    rounded-tr-[28px]
    rounded-br-[0px]
  "
        >
          <h3 className="text-[22px] font-bold tracking-[0.08em] translate-x-3 sm:text-3xl font-montserrat max-w-[1180px]">
            Body / Symptom Selector
          </h3>
          <p className="mt-2 text-[10px] uppercase tracking-[0.22em] translate-x-3 text-white/90 sm:text-base font-montserrat max-w-[1180px]">
            &rarr; Head | Chest | Gut | Kidney | Skin | Neuro | Cancer
          </p>
        </div>
        <div className="mx-auto max-w-[1180px] space-y-6 rounded-[36px] bg-gradient-to-r from-[#f6fff0] via-white to-[#ecf9e2] p-6 shadow-[0_26px_54px_rgba(13,93,23,0.12)] lg:p-10">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-[0.32em] text-[#0d7120]">
                Symptom Checker
              </p>
              <h2 className="text-3xl font-semibold leading-tight text-[#123a1e] sm:text-4xl font-montserrat">
                Explore conditions that may match your symptoms
              </h2>
              <p className="max-w-2xl text-lg leading-8 text-[#21412b] font-lora">
                Start the non-diagnostic checker right on the home page or open
                the full experience on its dedicated page.
              </p>
            </div>
            <Link
              to="/symptom-checker"
              className="inline-flex items-center justify-center rounded-full border border-[#0d7120] bg-white px-6 py-3 text-sm font-semibold uppercase tracking-[0.24em] text-[#0d7120] shadow-[0_14px_28px_rgba(13,93,23,0.16)] transition hover:-translate-y-0.5 hover:bg-[#e8f7ed]"
            >
              Open full checker
            </Link>
          </div>
          <SymptomChecker embedded />
        </div>
      </section> */}
      <>
        <div
          className="h-[120px] flex items-center justify-center mt-10 mb-8 ml-[60px] sm:ml-[140px] overflow-hidden rounded-tl-[28px]
    rounded-bl-[0px] bg-gradient-to-r from-[#0a5f12] via-[#1a7f1f] to-[#2f8f2d] px-6 py-5 text-center text-white shadow-[0_18px_36px_rgba(7,71,21,0.35)] sm:px-10"
        >
          <h3 className="text-2xl font-bold tracking-[0.08em] sm:text-3xl font-montserrat max-w-[980px] uppercase">
            What is Natural Immunotherapy?
          </h3>
        </div>
        <div className=" z-10 flex justify-center px-2">
          <div className="w-full max-w-[1180px]">
            <div className="flex flex-col items-center gap-10 rounded-[36px] bg-[#f6ffe9] p-8  lg:flex-row lg:gap-12">
              <div className="flex-1">
                <h2 className="text-3xl font-bold leading-tight text-slate-900">
                  Why Natural Immunotherapy?
                </h2>
                <p className="mt-4 text-lg leading-relaxed text-slate-800">
                  Natural Immunotherapy (NIT) is not just a therapy; it is a
                  scientific awakening. It restores what your body was always
                  meant to do: heal itself. Our mission is to educate, empower,
                  and help people rediscover the intelligence hidden within
                  their own cells. Through Cellular Intelligence, Nutrient
                  Signaling, and Toxin Detoxification, NIT offers a new
                  direction-beyond chemo, beyond radiation, beyond the fear of
                  genetics.
                </p>
              </div>
            </div>
          </div>
        </div>
        <section className="mt-10 bg-gradient-to-r from-[#e7f8d8] via-[#f3ffe7] to-[#e0f2d1] py-14 sm:py-20 sm:h-[700px]">
          <div className="mx-auto grid max-w-[1180px] items-end gap-8 px-6 lg:grid-cols-[1.08fr,0.92fr] lg:px-10">
            <div className="space-y-6 text-[#1f3b1f]">
              <h3 className="text-4xl font-bold uppercase tracking-[0.03em] text-[#0d7120] sm:text-4xl font-montserrat">
                Chairman&apos;s Message
              </h3>
              <p className="max-w-2xl text-xl font-semibold leading-10 tracking-[0.04em] text-[#23472b] font-lora">
                "Built on vision, Delivering the proof"
              </p>
              <p className="max-w-2xl text-lg leading-10 tracking-[0.04em] text-[#23472b] font-lora">
                Natural Immunotherapy (NIT) is a science-guided healing approach focused on restoring the body’s internal balance through immune strengthening, micronutrient correction, and functional system recovery.
                Rather than suppressing symptoms, NIT works to identify and correct the underlying imbalances that weaken the body over time.
              </p>
            </div>
            <div className="relative mx-auto w-full max-w-[430px] lg:max-w-[460px]">
              <div
                className="absolute inset-x-7 bottom-0 h-[86%] rounded-t-[200px] bg-[#8ecf86]/35 blur-md"
                aria-hidden="true"
              />
              <div className="relative rounded-[36px] bg-[linear-gradient(140deg,#f8fbf5_0%,#e8f5dd_22%,#7cae71_50%,#f7fcf2_74%,#d7e7c9_100%)] p-[6px] shadow-[0_20px_42px_rgba(24,72,33,0.35)]">
                <div className="rounded-[31px] border border-white/70 bg-[#eef8e7] p-1">
                  <img
                    src={chairmanMessageImage}
                    alt="Chairman portrait"
                    className="relative h-[360px] w-full rounded-3xl border-none border-[#7cae71]/60 object-contain object-top lg:h-[400px]"
                    loading="lazy"
                    decoding="async"
                  />
                </div>
              </div>
          
              <span
                className="pointer-events-none absolute -left-3 top-6 h-14 w-14 rounded-full border border-[#8ab881]/70 bg-white/40 backdrop-blur-[1px]"
                aria-hidden="true"
              />
              <span
                className="pointer-events-none absolute -right-2 bottom-10 h-10 w-10 rounded-full border border-[#8ab881]/70 bg-white/35 backdrop-blur-[1px]"
                aria-hidden="true"
              />
              <div className="absolute -bottom-25 right-0 z-20 text-right sm:bottom-22">
                <p className="font-signature text-3xl text-[#0d7120] font-bold leading-none md:text-3xl">
                  Subhankar Sarkar
                </p>
                <p className="mt-1 pr-1 text-sm font-bold tracking-[0.08em]">
                Founder & Chief Researcher, Natural Immunotherapy Founder, Save Medha Foundation
                </p>
              </div>
            </div>
             
          </div>
        </section>

        {/* home page case study intro */}
        <section
          className="home-marquee-shell relative overflow-hidden py-10 sm:py-14"
          aria-label="Promotional marquee"
        >
          <p
            className="pointer-events-none  inset-0 flex items-center justify-center whitespace-nowrap text-[2.3rem] font-black uppercase tracking-[0.12em] text-[#0d7120]  sm:text-[4.4rem] lg:text-[8rem]"
            aria-hidden="true"
          >
            NIT <p className="text-[#0a0a0a] tracking-[0.10em] pl-4 sm:text-[2.4rem]">VS</p>
            <p className="text-[#eb2e15] pl-4 sm:text-[3.8rem]"> CANCER</p>
          </p>

          {/* <p className="relative z-10 mx-auto max-w-6xl px-4 text-center text-sm font-semibold leading-7 tracking-normal text-[#1c140f] sm:px-8 sm:text-lg sm:leading-8 lg:px-12 lg:text-2xl lg:leading-[1.55]">
            Natural Immunotherapy is restoring lives, reversing cancer, and
            building a cancer-free world. By strengthening cellular
            intelligence, correcting micronutrient imbalances, and supporting
            the body&apos;s natural detox pathways, we focus on root causes - not
            symptoms. Our mission is simple: empower the human body to heal
            itself naturally and sustainably.
          </p> */}
          <p className="relative z-10 mx-auto max-w-6xl px-4 text-center text-sm font-semibold leading-7 tracking-normal text-[#1c140f] sm:px-8 sm:text-lg sm:leading-8 lg:px-12 lg:text-2xl lg:leading-[1.55]">
            Natural Immunotherapy is restoring lives, reversing cancer, and building a cancer-free world
          </p>

          <div className="relative z-10 flex justify-center m-6">
            <button className="rounded-full bg-[#ff5a00] px-8 py-3 text-sm font-bold uppercase tracking-wider text-white shadow-[0_10px_25px_rgba(0,0,0,0.25)] transition-all duration-300 hover:bg-[#ff7a1c] hover:scale-105 sm:text-base">
              Explore Our Case Studies
            </button>
          </div>

           <p className="mx-auto max-w-6xl px-4 pb-4 text-center text-sm font-semibold leading-7 tracking-[0.12em] text-[#1c140f] sm:px-8 sm:text-lg sm:leading-8 lg:px-12 lg:text-2xl lg:leading-[1.55]">What people say about Natural Immunotherapy!</p>

          <div className="relative overflow-hidden bg-[#0d7120] py-22 text-white shadow-[0_18px_36px_rgba(107,21,15,0.35)] flex flex-col justify-center gap-2  sm:py-16 sm:min-h-[800px] sm:gap-16">
            {/* Large faded background text */}

            {/* Top strip - scrolls right to left */}
            <div className="relative z-[1] -ml-[4%] w-[108%] rotate-[-3.5deg] overflow-hidden bg-[#ebe015] py-3 shadow-[0_8px_22px_rgba(66,13,9,0.35)] sm:py-5">
              <div className="home-marquee relative overflow-hidden">
                <div className="home-marquee-track home-marquee-track--left flex">
                  <p className="shrink-0 whitespace-nowrap pr-10 text-lg font-black uppercase tracking-[0.03em] text-[#18110f] sm:text-2xl lg:text-[3.1rem]">
                    {cateringMarqueeText}
                  </p>
                  <p
                    className="shrink-0 whitespace-nowrap pr-10 text-lg font-black uppercase tracking-[0.03em] text-[#18110f] sm:text-2xl lg:text-[3.1rem]"
                    aria-hidden="true"
                  >
                    {cateringMarqueeText}
                  </p>
                </div>
              </div>
            </div>

            {/* Bottom strip - scrolls left to right */}
            <div className="relative z-[2] -ml-[4%] mt-5 w-[108%] rotate-[8deg] overflow-hidden bg-[#efe9dd] py-3 shadow-[0_8px_22px_rgba(66,13,9,0.35)] sm:py-5">
              <div className="home-marquee relative overflow-hidden">
                <div className="home-marquee-track home-marquee-track--right flex">
                  <p className="shrink-0 whitespace-nowrap pr-10 text-lg font-black uppercase tracking-[0.03em] text-[#12820c] sm:text-2xl lg:text-[3.1rem]">
                    {cateringMarqueeText}
                  </p>
                  <p
                    className="shrink-0 whitespace-nowrap pr-10 text-center text-lg font-black uppercase tracking-[0.03em] text-[#c33d33] sm:text-2xl lg:text-[3.1rem]"
                    aria-hidden="true"
                  >
                    {cateringMarqueeText}
                  </p>
                </div>
              </div>
            </div>

            {/* Third strip - scrolls right to left */}
            <div className="relative z-[3] -ml-[4%] mt-10 w-[118%] rotate-[-9deg] overflow-hidden bg-[#ff7a1c] py-3 shadow-[0_8px_22px_rgba(66,13,9,0.35)] sm:py-5">
              <div className="home-marquee relative overflow-hidden">
                <div className="home-marquee-track home-marquee-track--left flex">
                  <p className="shrink-0 whitespace-nowrap p-10 text-center text-lg font-black uppercase tracking-[0.03em] text-[#21140f] sm:text-2xl lg:text-[3.1rem]">
                    {cateringMarqueeText}
                  </p>
                  <p
                    className="shrink-0 whitespace-nowrap p-10 text-center text-lg font-black uppercase tracking-[0.03em] text-[#21140f] sm:text-2xl lg:text-[3.1rem]"
                    aria-hidden="true"
                  >
                    {cateringMarqueeText}
                  </p>
                </div>
              </div>
            </div>

            {/* Fourth strip - scrolls left to right */}
            <div className="relative z-[4] -ml-[4%] mt-4 w-[108%] rotate-[3deg] overflow-hidden bg-[#f5eadc] py-3 shadow-[0_8px_22px_rgba(66,13,9,0.35)] sm:py-5">
              <div className="home-marquee relative overflow-hidden">
                <div className="home-marquee-track home-marquee-track--right flex">
                  <p className="shrink-0 whitespace-nowrap pr-10 text-lg font-black uppercase tracking-[0.03em] text-[#12820c] sm:text-2xl lg:text-[3.1rem]">
                    {cateringMarqueeText}
                  </p>
                  <p
                    className="shrink-0 whitespace-nowrap pr-10 text-lg font-black uppercase tracking-[0.03em] text-[#c33d33] sm:text-2xl lg:text-[3.1rem]"
                    aria-hidden="true"
                  >
                    {cateringMarqueeText}
                  </p>
                </div>
              </div>
            </div>

            {/* Fifth strip - scrolls right to left */}
            <div className="relative z-[5] -ml-[4%] mt-4 w-[108%] rotate-[-4deg] overflow-hidden bg-[#ebe015] py-3 shadow-[0_8px_22px_rgba(66,13,9,0.35)] sm:py-5">
              <div className="home-marquee relative overflow-hidden">
                <div className="home-marquee-track home-marquee-track--left flex">
                  <p className="shrink-0 whitespace-nowrap pr-10 text-lg font-black uppercase tracking-[0.03em] text-[#21140f] sm:text-2xl lg:text-[3.1rem]">
                    {cateringMarqueeText}
                  </p>
                  <p
                    className="shrink-0 whitespace-nowrap pr-10 text-lg font-black uppercase tracking-[0.03em] text-[#21140f] sm:text-2xl lg:text-[3.1rem]"
                    aria-hidden="true"
                  >
                    {cateringMarqueeText}
                  </p>
                </div>
              </div>
            </div>

            {/* Sixth strip - scrolls left to right */}
            <div className="relative z-[6] -ml-[4%] mt-4 w-[108%] rotate-[1.4deg] overflow-hidden bg-[#f4dfcb] py-3 shadow-[0_8px_22px_rgba(66,13,9,0.35)] sm:py-5">
              <div className="home-marquee relative overflow-hidden">
                <div className="home-marquee-track home-marquee-track--right flex">
                  <p className="shrink-0 whitespace-nowrap pr-10 text-lg font-black uppercase tracking-[0.03em] text-[#12820c] sm:text-2xl lg:text-[3.1rem]">
                    {cateringMarqueeText}
                  </p>
                  <p
                    className="shrink-0 whitespace-nowrap pr-10 text-lg font-black uppercase tracking-[0.03em] text-[#12820c] sm:text-2xl lg:text-[3.1rem]"
                    aria-hidden="true"
                  >
                    {cateringMarqueeText}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>
        <ThreePillars />
      </>

      <section className="bg-[#f7ffe8] py-10">
        <div className="mx-auto max-w-[1180px] px-6 lg:px-10">
          <div className="grid items-center gap-12 rounded-[36px] bg-[#f2ffdb] p-8 pb-16 shadow-[0_20px_46px_rgba(17,109,36,0.18)] lg:grid-cols-[1.1fr,0.9fr] lg:p-12 lg:pb-20">
            <div className="space-y-6 text-[#1f3b1f]">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-5">
                <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#0f8f28] text-white shadow-[0_12px_26px_rgba(17,109,36,0.35)]">
                  <svg
                    className="h-6 w-6"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                    aria-hidden="true"
                  >
                    <path d="M20 4H4a2 2 0 0 0-2 2v9.5A2.5 2.5 0 0 0 4.5 18H8l4 3 4-3h3.5A2.5 2.5 0 0 0 22 15.5V6a2 2 0 0 0-2-2z" />
                  </svg>
                </span>
                <h3 className="text-3xl font-semibold leading-snug text-[#0f3f19] sm:text-[2.2rem] font-montserrat">
                  <span className="text-[#0d7f1f]">
                    We Believe Every Body Can Heal Itself
                  </span>
                  <span className="text-[#17361d]"> If Guided Right.</span>
                </h3>
              </div>
              <div className="space-y-5 text-lg leading-8 text-[#22432a] font-lora">
                <p>
                  Your body is not broken it is intelligent. At Natural
                  Immunotherapy, we reactivate that intelligence through
                  nutrients, not chemicals. Our process focuses on restoring
                  cellular balance and awakening natural immunity to fight
                  disease from within.
                </p>
                <p>
                  We treat not just symptoms, but the cause giving patients a
                  new life, naturally.
                </p>
              </div>
            </div>
            <div className="relative flex justify-center lg:justify-end">
              <div className="absolute -right-6 top-6 hidden flex-col gap-1.5 lg:flex">
                <span className="h-1 w-12 rounded-full bg-[#0f8f28]" />
                <span className="h-1 w-9 rounded-full bg-[#0f8f28]" />
                <span className="h-1 w-7 rounded-full bg-[#0f8f28]" />
              </div>
              <div className="relative w-full max-w-[420px]">
                <div className="overflow-hidden rounded-[32px] bg-white shadow-[0_18px_36px_rgba(17,109,36,0.22)]">
                  <img
                    src={beliefSecondaryImage}
                    alt="Guided natural healing"
                    className="h-full w-full object-cover"
                    loading="lazy"
                    decoding="async"
                  />
                </div>
                <div className="absolute -bottom-14 left-6 w-[220px] overflow-hidden rounded-[28px] border-4 border-[#f2ffdb] shadow-[0_18px_32px_rgba(17,109,36,0.25)]">
                  <img
                    src={boosterImage}
                    alt="Immune system support"
                    className="h-full w-full object-cover"
                    loading="lazy"
                    decoding="async"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
      <>
        <HowNITWorks />
      </>
      {/* What Problem NIT can help with section */}
      <section className="bg-white py-16 px-4 sm:px-6 lg:px-10">
        <div className="mx-auto">
          <div className="md:hidden">
            <div className="mx-auto max-w-[360px]">
              <div className="rounded-[8px]   bg-gradient-to-r from-[#0a5f12] via-[#1a7f1f] to-[#2f8f2d] px-4 py-3 translate-x-10   text-center text-white shadow-[0_12px_24px_rgba(7,71,21,0.25)]">
                <h3 className="text-2xl font-semibold tracking-[0.08em]  sm:text-3xl font-montserrat max-w-[980px]">
                  What Problems NIT Can Help With
                </h3>
              </div>

              <div className="mt-4 pt-10 pr-5 rounded-[20px] bg-gradient-to-b from-[#1b7a16] to-[#54E040] p-3 -translate-x-9 shadow-[0_18px_36px_rgba(7,71,21,0.25)]">
                <div className="overflow-hidden rounded-[22px] bg-white translate-x-4">
                  <div className="relative ">
                    {showVideo && videoSources.nitSolution ? (
                      <video
                        ref={mobileVideoRef}
                        src={videoSources.nitSolution}
                        controls={isMobilePlaying}
                        playsInline
                        preload="none"
                        className="h-[190px] w-full object-cover"
                        poster={beliefSecondaryImage}
                      />
                    ) : (
                      <img
                        src={beliefSecondaryImage}
                        alt="Natural Immunotherapy overview video"
                        className="h-[190px] w-full object-cover"
                        loading="lazy"
                        decoding="async"
                      />
                    )}

                    {showVideo && videoSources.nitSolution && !isMobilePlaying && (
                      <button
                        onClick={handleMobilePlay}
                        aria-label="Play video"
                        className="absolute left-1/2 top-1/2 flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white shadow-[0_10px_30px_rgba(0,0,0,0.35)] transition hover:scale-105"
                      >
                        <svg
                          className="h-5 w-5 translate-x-[1px] text-red-600"
                          viewBox="0 0 24 24"
                          fill="currentColor"
                        >
                          <path d="M8 5.5v13l10-6.5-10-6.5z" />
                        </svg>
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <p className="mt-4 text-center font-inter text-[25px] font-semibold leading-[1.35] text-[#B93A0C]">
                Natural Immunotherapy is intended as a supportive and
                complementary approach and should be used under proper guidance.
              </p>

              <p className="mt-3 text-center font-inter text-[20px] leading-[1.6] text-slate-700">
                {isMobileProblemsTextExpanded ? (
                  <>
                    Natural Immunotherapy (NIT) has shown positive supportive
                    outcomes in managing chronic conditions such as cancer,
                    kidney disorders, heart disease, spinal problems, and
                    neurological conditions by strengthening the immune system
                    through natural food-based supplements. It helps improve
                    energy levels, immunity, cellular health, detoxification,
                    and overall quality of life. Many patients experience better
                    physical strength, reduced fatigue, improved nerve and organ
                    support, and enhanced well-being while following Natural
                    Immunotherapy as a holistic, nutrition-focused approach.
                  </>
                ) : (
                  <>
                    Natural Immunotherapy (NIT) has shown positive supportive
                    outcomes in managing chronic conditions such as cancer,
                    kidney disorders, heart disease, spinal problems, and
                    neurological conditions by strengthening the immune system
                    through natural food-based supplements.
                  </>
                )}
              </p>

              {!isMobileProblemsTextExpanded && (
                <div className="mt-4 flex justify-center">
                  <button
                    type="button"
                    onClick={() => setIsMobileProblemsTextExpanded(true)}
                    className="rounded-full bg-gradient-to-r from-[#53d744] via-[#2ea02e] to-[#0b5d16] px-6 py-2 text-[11px] font-semibold uppercase text-white shadow-[0_10px_20px_rgba(12,89,31,0.35)]"
                    aria-expanded={isMobileProblemsTextExpanded}
                  >
                    Read Full
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="hidden md:block">
            <div
              className=" relative
                 h-[120px]
    mb-8
    -ml-12
    mr-[140px]
    overflow-hidden
    bg-gradient-to-r
    from-[#0a5f12]
    via-[#1a7f1f]
    to-[#2f8f2d]
    px-6
    py-5
    text-center
    text-white
    shadow-[0_18px_36px_rgba(7,71,21,0.35)]
    sm:px-10
    flex
    flex-col
    items-center
    justify-center
        rounded-tr-[28px]
    rounded-br-[0px]"
            >
              <h3 className="text-2xl font-semibold tracking-[0.08em] sm:text-3xl font-montserrat max-w-[800px]">
                What Problems NIT Can Help With ?
              </h3>
            </div>

            {/* <div className="mx-auto max-w-[980px]">
            <div className="rounded-[60px] bg-gradient-to-r from-[#53d744] via-[#2ea02e] to-[#0b5d16] p-6 shadow-[0_18px_40px_rgba(12,89,31,0.35)] sm:p-8">
              <div className="overflow-hidden rounded-[36px] border-4 border-white bg-white shadow-[0_20px_40px_rgba(12,18,12,0.35)]">
                <div className="relative">
                  <iframe
                    className="h-[300px] w-full sm:h-[380px]"
                    src="https://www.youtube.com/embed/aqz-KE-bpKQ"
                    title="Big Buck Bunny"
                    frameBorder="0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                </div>
              </div>
            </div>
          </div> */}
            <div className="mx-auto max-w-[1200px] px-4 pb-[90px]">
              {/* Outer green frame */}
              <div className="relative  rounded-tl-[64px] rounded-tr-[22px] rounded-bl-[0px] rounded-br-[0px] bg-gradient-to-r from-[#53d744] via-[#2ea02e] to-[#0b5d16] p-5 sm:p-6 min-h-[550px]">
                {/* Inner white card */}
                <div className="absolute top-[20px] right-[50px] overflow-hidden rounded-[110px] bg-white shadow-[0_22px_50px_rgba(0,0,0,0.18)]">
                  <div className="relative flex h-[600px] w-[800px] items-center justify-center">
                    {/* Video */}
                    {showVideo && videoSources.nitSolution ? (
                      <video
                        ref={videoRef}
                        src={videoSources.nitSolution}
                        controls={isPlaying}
                        playsInline
                        preload="none"
                        className="h-[600px] w-[800px] object-fill"
                        poster={beliefSecondaryImage}
                      />
                    ) : (
                      <img
                        src={beliefSecondaryImage}
                        alt="Natural Immunotherapy overview video"
                        className="h-[600px] w-[800px] object-fill"
                        loading="lazy"
                        decoding="async"
                      />
                    )}

                    {/* Custom Play Button */}
                    {showVideo && videoSources.nitSolution && !isPlaying && (
                      <button
                        onClick={handlePlay}
                        aria-label="Play video"
                        className="absolute flex h-16 w-16 items-center justify-center
                       rounded-full bg-white shadow-[0_10px_30px_rgba(0,0,0,0.35)]
                       hover:scale-105 transition"
                      >
                        <svg
                          className="h-7 w-7 text-red-600 translate-x-[1px]"
                          viewBox="0 0 24 24"
                          fill="currentColor"
                        >
                          <path d="M8 5.5v13l10-6.5-10-6.5z" />
                        </svg>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <p
              className="
    mx-auto
    mt-8
    max-w-[980px]
 
    px-6
    py-4

    text-center
    font-inter
    text-[36px]
    font-semibold
    leading-[1]
    tracking-[0.05em]
    text-[#B93A0C]
  "
            >
              Natural Immunotherapy is intended as a supportive and
              complementary approach and should be used under proper guidance.
            </p>

            <p className="  mx-auto mt-4 max-w-[980px] font-inter font-normal text-[24px] leading-[1] tracking-[0.08em] text-justify text-black leading-[1.25] sm:leading-[1.6]">
              Natural Immunotherapy (NIT) has shown positive supportive outcomes
              in managing chronic conditions such as cancer, kidney disorders,
              heart disease, spinal problems, and neurological conditions by
              strengthening the immune system through natural food-based
              supplements. It helps improve energy levels, immunity, cellular
              health, detoxification, and overall quality of life. Many patients
              experience better physical strength, reduced fatigue, improved
              nerve and organ support, and enhanced well-being while following
              Natural Immunotherapy as a holistic, nutrition-focused approach.
            </p>
          </div>
        </div>
      </section>

      {/* WHEN TO SEEK MEDICAL HELP (ETHICAL GUIDANCE) section */}
      <section className="bg-white py-16 mb-10">
        <div
          className="relative
        h-[120px]
    mb-8
    -ml-12
    mr-[140px]
    overflow-hidden
    bg-gradient-to-r
    from-[#0a5f12]
    via-[#1a7f1f]
    to-[#2f8f2d]
    px-6
    py-5
    text-center
    text-white
    shadow-[0_18px_36px_rgba(7,71,21,0.35)]
    sm:px-10
    flex
    flex-col
    items-center
    justify-center
        rounded-tr-[28px]
    rounded-br-[0px]"
        >
          <h3 className="text-[15px] translate-x-6 font-semibold uppercase tracking-[0.22em] font-montserrat sm:text-2xl">
            When to Seek Medical Help ?
          </h3>
          <p className="mt-1 text-sm font-semibold uppercase tracking-[0.2em] text-white/90 font-montserrat">
            (Ethical Guidance)
          </p>
        </div>

        <div className="mx-auto max-w-[1180px] px-6 pt-10 lg:px-10">
          <div className="grid lg:grid-cols-[0.7fr,1fr] items-stretch h-[900px]">
            {/* LEFT CARD */}
            <div
              className="
    relative
    flex flex-col
    justify-center
    align-center
    overflow-hidden
    shadow-[0_18px_36px_rgba(18,41,25,0.2)]
    bg-right-bottom bg-no-repeat bg-cover
  "
              style={{
                backgroundImage: imageSet(whentoseekAvif, whentoseek),
              }}
            >
              {/* OVERLAY for readability */}
              <div className="absolute inset-0 bg-[#f4f0ea]/40" />

              {/* CONTENT */}
              <div className="relative z-10 flex flex-col items-center Justify-center gap-10 px-8 py-10 text-center">
                {/* <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-white shadow-[0_10px_20px_rgba(0,0,0,0.12)]">
      <img
        src={NITicon}
        alt="Natural Immunotherapy icon"
        className="h-10 w-10 object-contain"
      />
    </div> */}

                <h4 className="text-2xl font-semibold text-[#2b3a2f] font-montserrat">
                  Natural Immunotherapy (NIT)
                </h4>

                <p className="mt-3 max-w-[340px] text-lg font-semibold leading-6 text-[#48584a] font-lora">
                  Even if you follow Natural Immunotherapy (NIT) or other
                  natural therapies, there are situations where immediate
                  conventional medical care is ethically essential.
                </p>
              </div>
            </div>

            {/* RIGHT CARD */}
            <div className="overflow-hidden shadow-[0_18px_36px_rgba(18,41,25,0.2)] bg-white">
              {/* IMAGE SECTION (TOP) */}
              <div className="h-[380px] w-full">
                <img
                  src={ethicalguide}
                  alt="Medical team"
                  className="h-full w-full object-cover"
                  loading="lazy"
                  decoding="async"
                />
              </div>

              {/* TEXT SECTION (BOTTOM) */}
              <div
                className="
    flex-1
    px-8 py-6
    bg-[#1B212C]
    text-white
    h-full
  "
              >
                <p className="text-2xl font-semibold uppercase tracking-[0.2em] text-[#E23A3A] font-montserrat">
                  Emergency Conditions –
                </p>

                <h4 className="mt-2 text-2xl font-semibold uppercase text-[#E23A3A] font-montserrat">
                  Do Not Delay Medical Care
                </h4>

                <p className="mt-5 text-xl text-white/85 font-lora">
                  Natural Immunotherapy should not be used as a substitute in
                  the following situations:
                </p>

                <ul className="mt-5 space-y-1 text-lg text-white/90 font-lora">
                  <li>• Severe trauma / accidents</li>
                  <li>• Heart attack symptoms</li>
                  <li>• Stroke symptoms</li>
                  <li>• Severe bleeding</li>
                  <li>• Acute infections</li>
                  <li>• High fever in infants</li>
                  <li>• Loss of consciousness</li>
                  <li>• Sudden, severe pain</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
        {/* Emergency conditions when choose for substitute */}
        <div>
          <div className="mx-auto max-w-[980px] rounded-[24px] bg-white px-6 py-10  sm:px-10">
            <h3 className="text-2xl font-bold uppercase tracking-[0.18em] text-[#E23A3A] font-montserrat sm:text-xl">
              Emergency Conditions When Choose for Substitute:
            </h3>
            <ul className="mt-3 list-disc space-y-2 pl-5 text-lg leading-7 text-[#1f2933] font-lora">
              <li>
                Severe chest pain, suspected heart attack, or stroke symptoms
                (sudden weakness, slurred speech, facial drooping)
              </li>
              <li>Unconsciousness, seizures, or sudden collapse</li>
              <li>Severe breathing difficulty, choking, or bluish lips/face</li>
              <li>Heavy bleeding, major injury, fractures, or head trauma</li>
              <li>High fever with confusion, stiff neck, or seizures</li>
              <li>
                Severe allergic reactions (swelling of face/throat, hives,
                breathlessness)
              </li>
              <li>
                Acute abdominal pain (appendicitis, intestinal obstruction,
                perforation)
              </li>
              <li>Poisoning, overdose, or snake/insect bites</li>
              <li>
                Pregnancy emergencies (heavy bleeding, severe pain, reduced
                fetal movement)
              </li>
              <li>
                Severe dehydration, persistent vomiting, or diarrhea (especially
                in children/elderly)
              </li>
              <li>Sudden loss of vision or speech</li>
            </ul>
          </div>
        </div>
      </section>

      {/* Discover the science of natural immunotherapy */}

      {/* <PatientStories /> */}
      <div className="mb-10 relative">
        <section
          className="relative overflow-hidden py-16 -mt-20 text-white z-10"
          style={{
            clipPath:
              "polygon(0 18%, 50% 0, 100% 18%, 100% 82%, 50% 100%, 0 82%)",
          }}
        >
          <picture className="absolute inset-0 block h-full w-full">
            <source srcSet={sectionBgAvif} type="image/avif" />
            <img
              src={sectionBg}
              alt="Herbal background"
              className="h-full w-full object-cover"
              loading="lazy"
              decoding="async"
            />
          </picture>
          <div className="relative z-10  px-6 text-center flex flex-col items-center justify-center">
            <div
              className="
    relative
    w-screen
    h-[300px]
    -mx-4
    sm:-mx-6
    lg:-mx-10

    px-8
    py-10

    flex
    flex-col
    justify-center
    items-center
    space-y-6

    shadow-[0_24px_48px_rgba(8,62,16,0.35)]
  "
            >
              <h2 className="text-2xl font-semibold sm:text-[46px] font-montserrat">
                Discover the Science of Natural Immunotherapy
              </h2>

              <p className="text-sm text-white/90 sm:text-base font-lora">
                Learn how Cellular Intelligence, Micronutrients, and
                Detoxification work together to heal your body naturally.
              </p>

              <button
                onClick={() => window.open("https://dantura.com", "_blank")}
                className="
      w-fit
      items-center
      justify-center
      rounded-md
      bg-white
      px-6
      py-2
      text-base
      font-semibold
      uppercase
      tracking-[0.2em]
      text-[#114616]
      shadow-[0_14px_26px_rgba(0,0,0,0.28)]
    "
              >
                Explore Today
              </button>
            </div>
          </div>
        </section>
        <div
          className=" absolute w-[100%] h-[850px] top-[300px] pt-80 mt-12 flex flex-col items-center gap-4   bg-center
    bg-no-repeat
    bg-cover"
          style={{
            backgroundImage: imageSet(asknitAvif, asknit),
          }}
        >
          <p
            className="
  text-[46px]
  font-semibold
  uppercase
  tracking-[0.20em]
  text-white
  font-montserrat
  [text-shadow:0px_2px_10px_rgba(0,0,0,0.45),0px_6px_19px_rgba(0,0,0,0.55)]
   leading-[1.35]
  flex
  flex-col
  justify-center
  items-center
  pb-16
"
          >
            <span className="block translate-x-4 tracking-[0.08em] sm:tracking-[0.08em]">
              Ask our NIT Chatbot Agent
            </span>
            <span className="block translate-x-5 tracking-[0.15em] sm:tracking-[0.08em]">
              For your any queries.
            </span>
          </p>
          <div
            className="-translate-y-10
    flex items-center justify-center
    h-35 w-35 sm:h-32 sm:w-32
    rounded-full
    bg-gradient-to-b
    from-[#2ebd3a]
    to-[#0b6c1a]

    shadow-[0_0_45px_rgba(255,255,255,0.70),0_0_80px_rgba(255,255,255,0.65)]
  "
          >
            <div
              className=" 
      flex items-center justify-center
      h-22 w-22
      rounded-full
      border-2 border-white
      bg-white/10
      p-5
    "
            >
              <RiChatAiLine
                className="
        h-14 w-14
        text-white
        drop-shadow-[0_6px_14px_rgba(0,0,0,0.45)]
      "
              />
            </div>
          </div>
        </div>
      </div>

      <section className="mb-5 mt-[800px] w-full">
        <div className="w-full overflow-hidden bg-gradient-to-r from-[#0c4d1a] via-[#0b8d26] to-[#0c4d1a] shadow-[0_32px_60px_rgba(5,46,16,0.4)]">
          <div className="mx-auto flex w-full max-w-[1400px] flex-col items-center gap-10 px-8 py-12 text-center text-white lg:flex-row lg:items-center lg:justify-between lg:px-10 lg:text-left">
            <div className="max-w-[520px] space-y-4 font-lora text-lg leading-9">
              <p className="text-2xl font-semibold text-white/95">
                “We don't treat diseases we restore life.”
              </p>
              <p className="text-white/85">
                Book a free health assessment and begin your natural recovery
                plan. Our specialists listen, map your immune terrain, and craft
                nutrient-driven protocols customized to your journey.
              </p>
            </div>
            <div className="relative flex w-full max-w-[360px] flex-col items-center">
              <div className="w-full rounded-full bg-white/20 p-1.5 shadow-[0_20px_36px_rgba(0,0,0,0.25)]">
                <Link
                  to="/contact"
                  className="flex w-full items-center justify-center gap-3 rounded-full bg-white px-8 py-3 text-base font-semibold text-[#0d7f1f] transition hover:-translate-y-0.5 hover:bg-[#f9fff3] hover:text-[#0a4f15] font-montserrat"
                >
                  Book a Free Health Assessment
                  <span className="inline-grid h-8 w-8 place-items-center rounded-full bg-[#0d8b1f] text-white">
                    <svg
                      className="h-4 w-4"
                      viewBox="0 0 20 20"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <path
                        d="M7.5 4.5 12.5 10 7.5 15.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
      <Footer />
    </div>
  );
};

export default Home;


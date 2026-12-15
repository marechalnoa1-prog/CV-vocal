import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  MotionConfig,
  motion,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react';
import { ArrowDown, ArrowUpRight, Check, Copy, Mail, Mic, PhoneOff } from 'lucide-react';
import { NonoVoiceStudio } from './components/NonoVoiceStudio';
import { RobotAvatar } from './components/RobotAvatar';
import {
  AUTOMATION_CAPABILITIES,
  CERTIFICATIONS,
  CURATED_MALE_VOICES,
  EDUCATION,
  EXPERIENCES,
  KEY_METRICS,
  LANGUAGES,
  NOA_CONTACT,
  type LanguageCode,
  type VoiceToneOption,
} from './data/noaProfile';
import { useNonoLive, type FocusTarget } from './hooks/useNonoLive';

const EASE_EDITORIAL = [0.16, 1, 0.3, 1] as const;

export default function App() {
  const [language, setLanguage] = useState<LanguageCode>('fr');
  const [voiceName, setVoiceName] = useState<string>('Charon');
  const [voices, setVoices] = useState<VoiceToneOption[]>(CURATED_MALE_VOICES);
  const [activeRusHourTab, setActiveRusHourTab] = useState<string>('rushour-ops');
  const [focusedSection, setFocusedSection] = useState<string | null>(null);
  const [copiedEmail, setCopiedEmail] = useState(false);

  const heroContainerRef = useRef<HTMLElement | null>(null);

  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 28,
    restDelta: 0.001,
  });

  const { scrollYProgress: heroScroll } = useScroll({
    target: heroContainerRef,
    offset: ['start start', 'end start'],
  });

  const heroTitleY = useTransform(heroScroll, [0, 1], [0, -36]);
  const heroTitleOpacity = useTransform(heroScroll, [0, 0.85], [1, 0.2]);
  const heroMetricsX = useTransform(heroScroll, [0, 1], [0, 28]);

  useEffect(() => {
    fetch('/api/voices')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { voices?: { id: string; name: string; description?: string }[] } | null) => {
        if (data?.voices && data.voices.length > 0) {
          const mapped = data.voices.slice(0, 8).map((v) => ({
            id: v.id,
            name: v.name,
            character: v.description || 'Professional Male',
          }));
          setVoices(mapped);
          if (!mapped.some((m) => m.id === voiceName)) {
            setVoiceName(mapped[0].id);
          }
        }
      })
      .catch(() => {
        // Keep curated male voices
      });
  }, []);

  const currentLang = useMemo(
    () => LANGUAGES.find((l) => l.code === language) ?? LANGUAGES[0],
    [language]
  );

  const rusHourRoles = useMemo(
    () => EXPERIENCES.filter((e) => e.company.includes('RusHour')),
    []
  );
  const earlierRoles = useMemo(
    () => EXPERIENCES.filter((e) => !e.company.includes('RusHour')),
    []
  );
  const selectedRusHour = useMemo(
    () => rusHourRoles.find((r) => r.id === activeRusHourTab) ?? rusHourRoles[0],
    [activeRusHourTab, rusHourRoles]
  );

  const handleFocusSection = useCallback((target: FocusTarget) => {
    setFocusedSection(target.section);
    if (target.experienceId && target.experienceId.startsWith('rushour')) {
      setActiveRusHourTab(target.experienceId);
    }
    const el = document.getElementById(target.section);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    window.setTimeout(() => {
      setFocusedSection((current) => (current === target.section ? null : current));
    }, 3000);
  }, []);

  const {
    connectionState,
    isMuted,
    isNonoSpeaking,
    isUserSpeaking,
    audioLevel,
    errorMessage,
    transcript,
    connect,
    disconnect,
    toggleMute,
    sendTextPrompt,
    updateLanguageContext,
  } = useNonoLive({
    language,
    voiceName,
    greetingPrompt: currentLang.greetingPrompt,
    onFocusSection: handleFocusSection,
  });

  const handleSelectLanguage = (nextLang: LanguageCode) => {
    setLanguage(nextLang);
    updateLanguageContext(nextLang);
  };

  const scrollToRobotStage = () => {
    const el = document.getElementById('nono-robot');
    el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const handleHeaderCta = () => {
    if (connectionState === 'connected' || connectionState === 'connecting') {
      disconnect();
    } else {
      scrollToRobotStage();
      connect();
    }
  };

  const handleRobotClick = () => {
    if (connectionState === 'connected') {
      toggleMute();
    } else if (connectionState === 'connecting') {
      disconnect();
    } else {
      connect();
    }
  };

  const handleCopyEmail = () => {
    navigator.clipboard.writeText(NOA_CONTACT.email).catch(() => {});
    setCopiedEmail(true);
    window.setTimeout(() => setCopiedEmail(false), 2000);
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[#FAF7F2] text-[#171614]">
        {/* Top Bar Contract: 3 clean zones separated by gap-8 */}
        <header className="sticky top-0 z-40 border-b border-[#171614]/8 bg-[#FAF7F2]/90 backdrop-blur-md">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-6 py-4 lg:px-10">
            {/* Zone 1: Single-line Wordmark */}
            <a
              href="#overview"
              className="font-editorial text-2xl font-semibold tracking-tight text-[#171614] whitespace-nowrap shrink-0"
            >
              Noa Maréchal
            </a>

            {/* Zone 2: Concise Single-Line Navigation Links */}
            <nav
              aria-label="Primary navigation"
              className="hidden items-center gap-8 text-sm font-medium text-[#5C5850] md:flex"
            >
              <a
                href="#overview"
                className="whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-[#171614] hover:underline hover:underline-offset-4"
              >
                Intro
              </a>
              <a
                href="#trajectory"
                className="whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-[#171614] hover:underline hover:underline-offset-4"
              >
                Trajectory
              </a>
              <a
                href="#nono-robot"
                className="whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-[#171614] hover:underline hover:underline-offset-4"
              >
                Nono AI
              </a>
              <a
                href="#education"
                className="whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-[#171614] hover:underline hover:underline-offset-4"
              >
                Credentials
              </a>
              <a
                href="#contact"
                className="whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-[#171614] hover:underline hover:underline-offset-4"
              >
                Contact
              </a>
            </nav>

            {/* Zone 3: Single Primary Action */}
            <div className="flex items-center shrink-0">
              <button
                type="button"
                onClick={handleHeaderCta}
                className={`inline-flex cursor-pointer items-center gap-2 rounded-lg px-4 py-2 text-xs font-medium whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1C3D35] ${
                  connectionState === 'connected' || connectionState === 'connecting'
                    ? 'bg-[#171614] text-[#FAF7F2] hover:bg-[#2E2C28]'
                    : 'bg-[#1C3D35] text-[#FAF7F2] hover:bg-[#132C26]'
                }`}
              >
                {connectionState === 'connected' || connectionState === 'connecting' ? (
                  <>
                    <PhoneOff className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>End Call</span>
                  </>
                ) : (
                  <>
                    <Mic className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Talk to Nono</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Hairline Scroll Progress Indicator */}
          <motion.div
            style={{ scaleX: smoothProgress }}
            className="h-[1.5px] origin-left bg-[#1C3D35]"
            aria-hidden="true"
          />
        </header>

        <main className="mx-auto max-w-7xl px-6 lg:px-10">
          {/* 00. Wide Minimalist Scroll-Choreographed Intro */}
          <section
            ref={heroContainerRef}
            id="overview"
            className="scroll-mt-24 pt-12 pb-10 lg:pt-20 lg:pb-14"
          >
            <motion.div
              style={{ y: heroTitleY, opacity: heroTitleOpacity }}
              className="max-w-5xl"
            >
              <motion.div
                initial={{ opacity: 0, x: -24 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.55, ease: EASE_EDITORIAL }}
                className="flex flex-wrap items-center gap-2.5 text-xs font-medium text-[#5C5850]"
              >
                <span>Paris, Île-de-France</span>
                <span aria-hidden="true">·</span>
                <span>Business Operations &amp; Growth</span>
                <span aria-hidden="true">·</span>
                <span>RevOps &amp; AI Automation</span>
              </motion.div>

              <motion.h1
                initial={{ opacity: 0, y: 26 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.65, delay: 0.08, ease: EASE_EDITORIAL }}
                className="font-editorial mt-5 text-[clamp(2.85rem,5.4vw,5.1rem)] font-medium leading-[1.03] tracking-tight text-[#171614] text-balance"
              >
                Structuring B2B growth, automating the rest.
              </motion.h1>

              <div className="mt-7 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-end">
                <motion.p
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.6, delay: 0.16, ease: EASE_EDITORIAL }}
                  className="text-base leading-relaxed text-[#5C5850] lg:col-span-7"
                >
                  Noa Maréchal turns early-stage B2B services into scalable systems. From aligning
                  Sales, Customer Success, and Delivery at RusHour.io across 70+ accounts to
                  engineering custom AI agents and MCP servers, every workflow is built to perform.
                </motion.p>

                <motion.div
                  initial={{ opacity: 0, x: 24 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.6, delay: 0.22, ease: EASE_EDITORIAL }}
                  className="flex flex-wrap items-center gap-4 lg:col-span-5 lg:justify-end"
                >
                  <button
                    type="button"
                    onClick={() => {
                      scrollToRobotStage();
                      if (connectionState === 'idle') connect();
                    }}
                    className="inline-flex cursor-pointer items-center gap-2.5 rounded-lg bg-[#1C3D35] px-5 py-3 text-sm font-medium text-[#FAF7F2] whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-[#132C26] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1C3D35]"
                  >
                    <Mic className="h-4 w-4" aria-hidden="true" />
                    <span>Meet Nono, My AI Twin</span>
                  </button>

                  <a
                    href="#trajectory"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#171614]/14 bg-[#FFFDF9] px-4 py-3 text-xs font-medium text-[#171614] whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-[#F3EFE6]"
                  >
                    <span>Scroll Journey</span>
                    <ArrowDown className="h-3.5 w-3.5 text-[#5C5850]" aria-hidden="true" />
                  </a>
                </motion.div>
              </div>
            </motion.div>

            {/* Full-Width Key Metrics Strip with Multi-Directional Entrance */}
            <motion.div
              style={{ x: heroMetricsX }}
              className="mt-12 grid grid-cols-2 divide-y divide-[#171614]/10 border-y border-[#171614]/10 sm:divide-y-0 sm:divide-x lg:grid-cols-4"
            >
              {KEY_METRICS.map((metric, idx) => (
                <motion.div
                  key={metric.label}
                  initial={{
                    opacity: 0,
                    x: idx % 2 === 0 ? -18 : 18,
                    y: 12,
                  }}
                  animate={{ opacity: 1, x: 0, y: 0 }}
                  transition={{
                    duration: 0.5,
                    delay: 0.24 + idx * 0.06,
                    ease: EASE_EDITORIAL,
                  }}
                  className="px-4 py-6 first:pl-0 last:pr-0 sm:px-6"
                >
                  <div className="font-mono-tabular text-2xl font-medium tracking-tight text-[#171614] sm:text-3xl">
                    {metric.value}
                  </div>
                  <div className="mt-1.5 text-sm font-medium text-[#171614]">
                    {metric.label}
                  </div>
                  <div className="mt-0.5 text-xs text-[#7C776E]">{metric.detail}</div>
                </motion.div>
              ))}
            </motion.div>
          </section>

          {/* 01. Interactive Scroll Choreography: Trajectory & AI Stack (Compact, Wide, Multi-Directional Motion) */}
          <section
            id="trajectory"
            className={`scroll-mt-24 py-10 transition-colors duration-300 ${
              focusedSection === 'experience' || focusedSection === 'automation'
                ? 'rounded-3xl bg-[#FFFDF9]/80 px-5 ring-1 ring-[#1C3D35]/30'
                : ''
            }`}
          >
            {/* Row A: Asymmetric Wide Split entering from Opposite Sides */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              {/* Left Wide Card (Enters from Left) */}
              <motion.div
                initial={{ opacity: 0, x: -36 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.6, ease: EASE_EDITORIAL }}
                className="flex flex-col justify-between rounded-3xl border border-[#171614]/10 bg-[#FFFDF9] p-7 lg:col-span-7"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-2 text-xs text-[#7C776E]">
                      <span className="font-semibold text-[#1C3D35]">RusHour.io</span>
                      <span aria-hidden="true">·</span>
                      <span>2 yrs 1 mo · Paris FoodTech SaaS</span>
                    </div>

                    {/* Interactive Role Switcher inside RusHour card */}
                    <div
                      role="group"
                      aria-label="RusHour career progression"
                      className="flex items-center gap-1 rounded-lg bg-[#F3EFE6] p-1"
                    >
                      {rusHourRoles.map((r, i) => {
                        const shortLabel =
                          i === 0 ? 'Ops & AI' : i === 1 ? 'Account Mgr' : 'CSM';
                        const active = r.id === selectedRusHour.id;
                        return (
                          <button
                            key={r.id}
                            type="button"
                            onClick={() => setActiveRusHourTab(r.id)}
                            className={`cursor-pointer rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap shrink-0 transition-colors duration-150 ${
                              active
                                ? 'bg-[#FFFDF9] text-[#171614] shadow-xs'
                                : 'text-[#5C5850] hover:text-[#171614]'
                            }`}
                          >
                            {shortLabel}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <motion.div
                    key={selectedRusHour.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.25, ease: EASE_EDITORIAL }}
                    className="mt-5"
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h2 className="font-editorial text-2xl font-medium tracking-tight text-[#171614] sm:text-3xl">
                        {selectedRusHour.role}
                      </h2>
                      <span className="font-mono-tabular text-xs text-[#7C776E]">
                        {selectedRusHour.period}
                      </span>
                    </div>
                    <p className="mt-3 text-sm leading-relaxed text-[#5C5850]">
                      {selectedRusHour.summary}
                    </p>

                    <div className="mt-5 grid grid-cols-1 gap-4 border-t border-[#171614]/8 pt-5 sm:grid-cols-2">
                      {selectedRusHour.pillars.slice(0, 4).map((pillar) => (
                        <div key={pillar.title}>
                          <h3 className="text-xs font-semibold text-[#171614]">
                            {pillar.title}
                          </h3>
                          <p className="mt-1 text-xs leading-relaxed text-[#5C5850]">
                            {pillar.points[0]}
                          </p>
                        </div>
                      ))}
                    </div>
                  </motion.div>
                </div>
              </motion.div>

              {/* Right Card (Enters from Right) */}
              <motion.div
                id="automation"
                initial={{ opacity: 0, x: 36 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.6, delay: 0.08, ease: EASE_EDITORIAL }}
                className="flex flex-col justify-between rounded-3xl border border-[#171614]/10 bg-[#F3EFE6] p-7 lg:col-span-5"
              >
                <div>
                  <p className="text-xs font-medium text-[#7C776E]">
                    Automation &amp; AI Architecture
                  </p>
                  <h2 className="font-editorial mt-2 text-2xl font-medium tracking-tight text-[#171614] sm:text-3xl">
                    Built to eliminate manual friction
                  </h2>

                  <div className="mt-5 divide-y divide-[#171614]/10">
                    {AUTOMATION_CAPABILITIES.map((cap) => (
                      <div key={cap.index} className="py-3.5 first:pt-0 last:pb-0">
                        <div className="flex items-baseline justify-between gap-2">
                          <h3 className="text-sm font-semibold text-[#171614]">
                            {cap.title}
                          </h3>
                          <span className="font-mono-tabular text-[11px] text-[#7C776E]">
                            {cap.index}
                          </span>
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-[#5C5850]">
                          {cap.description}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </motion.div>
            </div>

            {/* Row B: 3 Compact Earlier Operations & Education Cards (Staggered Multi-Directional Reveals) */}
            <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-3">
              {earlierRoles.slice(0, 2).map((exp, idx) => (
                <motion.article
                  key={exp.id}
                  initial={{
                    opacity: 0,
                    y: 28,
                    x: idx === 0 ? -18 : 0,
                  }}
                  whileInView={{ opacity: 1, y: 0, x: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{
                    duration: 0.5,
                    delay: idx * 0.08,
                    ease: EASE_EDITORIAL,
                  }}
                  className="rounded-2xl border border-[#171614]/10 bg-[#FFFDF9] p-6"
                >
                  <div className="flex items-baseline justify-between gap-2 text-xs text-[#7C776E]">
                    <span className="font-medium text-[#1C3D35]">{exp.company}</span>
                    <span className="font-mono-tabular">{exp.duration}</span>
                  </div>
                  <h3 className="mt-1.5 text-sm font-semibold text-[#171614]">
                    {exp.role}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-[#5C5850]">
                    {exp.summary}
                  </p>
                </motion.article>
              ))}

              <motion.article
                initial={{ opacity: 0, y: 28, x: 18 }}
                whileInView={{ opacity: 1, y: 0, x: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.5, delay: 0.16, ease: EASE_EDITORIAL }}
                className="rounded-2xl border border-[#171614]/10 bg-[#FFFDF9] p-6"
              >
                <div className="flex items-baseline justify-between gap-2 text-xs text-[#7C776E]">
                  <span className="font-medium text-[#1C3D35]">ESCE &amp; EU Business</span>
                  <span className="font-mono-tabular">2022 – 2028</span>
                </div>
                <h3 className="mt-1.5 text-sm font-semibold text-[#171614]">
                  Programme Grande École · International Business
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[#5C5850]">
                  International Business track with Erasmus exchange at EU Business School, HubSpot
                  Sales Hub certification, and Techaway Data Analyst Level 1.
                </p>
              </motion.article>
            </div>
          </section>

          {/* 02. Interactive Robot "Nono" Stage — Prominent Mid-Page Placement */}
          <section
            id="nono-robot"
            className="scroll-mt-24 py-12 lg:py-16"
          >
            <motion.div
              initial={{ opacity: 0, y: 24, scale: 0.985 }}
              whileInView={{ opacity: 1, y: 0, scale: 1 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.65, ease: EASE_EDITORIAL }}
              className="rounded-[2rem] border border-[#171614]/10 bg-[#F3EFE6]/75 p-6 sm:p-10 lg:p-12"
            >
              <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="text-xs font-medium text-[#7C776E]">
                    Interactive AI Twin · Gemini 4 Live
                  </p>
                  <h2 className="font-editorial mt-2 text-3xl font-medium tracking-tight text-[#171614] sm:text-4xl text-balance">
                    Click Nono to talk directly with my digital twin
                  </h2>
                </div>
                <p className="max-w-md text-xs leading-relaxed text-[#5C5850]">
                  Built with Noa’s likeness and career knowledge. Speaks French, English, Spanish,
                  Portuguese, and Chinese with adaptive tone and natural turn-taking.
                </p>
              </div>

              <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-10">
                {/* Left Column: Clickable Animated Robot Portrait */}
                <motion.div
                  initial={{ opacity: 0, x: -24 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.55, delay: 0.1, ease: EASE_EDITORIAL }}
                  className="lg:col-span-5"
                >
                  <RobotAvatar
                    connectionState={connectionState}
                    isNonoSpeaking={isNonoSpeaking}
                    isUserSpeaking={isUserSpeaking}
                    isMuted={isMuted}
                    audioLevel={audioLevel}
                    onRobotClick={handleRobotClick}
                  />
                </motion.div>

                {/* Right Column: Voice Studio Controls & Live Transcript */}
                <motion.div
                  initial={{ opacity: 0, x: 24 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.55, delay: 0.15, ease: EASE_EDITORIAL }}
                  className="h-full lg:col-span-7"
                >
                  <NonoVoiceStudio
                    language={language}
                    onSelectLanguage={handleSelectLanguage}
                    voiceName={voiceName}
                    onSelectVoice={setVoiceName}
                    voices={voices}
                    connectionState={connectionState}
                    isMuted={isMuted}
                    isNonoSpeaking={isNonoSpeaking}
                    isUserSpeaking={isUserSpeaking}
                    audioLevel={audioLevel}
                    errorMessage={errorMessage}
                    transcript={transcript}
                    onConnect={() => connect()}
                    onDisconnect={disconnect}
                    onToggleMute={toggleMute}
                    onSendText={sendTextPrompt}
                  />
                </motion.div>
              </div>
            </motion.div>
          </section>

          {/* 03. Full Credentials & Education Summary */}
          <section
            id="education"
            className={`scroll-mt-24 border-t border-[#171614]/10 py-14 transition-colors duration-300 ${
              focusedSection === 'education'
                ? 'rounded-2xl bg-[#FFFDF9] px-6 ring-1 ring-[#1C3D35]/35'
                : ''
            }`}
          >
            <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
              <motion.div
                initial={{ opacity: 0, x: -24 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.55, ease: EASE_EDITORIAL }}
                className="lg:col-span-7"
              >
                <p className="text-xs font-medium text-[#7C776E]">Academic Path</p>
                <h2 className="font-editorial mt-2 text-3xl font-medium tracking-tight text-[#171614]">
                  Education
                </h2>

                <div className="mt-6 divide-y divide-[#171614]/10 border-t border-[#171614]/10">
                  {EDUCATION.map((edu) => (
                    <div key={edu.school} className="py-4">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <h3 className="text-sm font-semibold text-[#171614]">
                          {edu.school}
                        </h3>
                        <span className="font-mono-tabular text-xs text-[#7C776E]">
                          {edu.period}
                        </span>
                      </div>
                      <p className="mt-1 text-xs font-medium text-[#1C3D35]">
                        {edu.degree}
                      </p>
                      <p className="mt-1 text-xs text-[#5C5850]">{edu.note}</p>
                    </div>
                  ))}
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, x: 24 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.55, delay: 0.08, ease: EASE_EDITORIAL }}
                className="lg:col-span-5"
              >
                <p className="text-xs font-medium text-[#7C776E]">Verified Credentials</p>
                <h2 className="font-editorial mt-2 text-3xl font-medium tracking-tight text-[#171614]">
                  Certifications
                </h2>

                <div className="mt-6 space-y-4">
                  {CERTIFICATIONS.map((cert) => (
                    <div
                      key={cert.name}
                      className="rounded-2xl border border-[#171614]/10 bg-[#FFFDF9] p-5"
                    >
                      <p className="text-xs font-medium text-[#7C776E]">{cert.issuer}</p>
                      <h3 className="mt-1 text-sm font-semibold text-[#171614]">
                        {cert.name}
                      </h3>
                      <p className="mt-1.5 text-xs leading-relaxed text-[#5C5850]">
                        {cert.focus}
                      </p>
                    </div>
                  ))}
                </div>
              </motion.div>
            </div>
          </section>

          {/* 04. Contact */}
          <section
            id="contact"
            className={`scroll-mt-24 pb-16 transition-colors duration-300 ${
              focusedSection === 'contact'
                ? 'rounded-2xl bg-[#FFFDF9] px-6 ring-1 ring-[#1C3D35]/35'
                : ''
            }`}
          >
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.55, ease: EASE_EDITORIAL }}
              className="flex flex-col justify-between gap-8 rounded-3xl border border-[#171614]/10 bg-[#F3EFE6] p-8 sm:p-10 lg:flex-row lg:items-center"
            >
              <div className="max-w-xl">
                <p className="text-xs font-medium text-[#7C776E]">Direct Contact</p>
                <h2 className="font-editorial mt-2 text-3xl font-medium tracking-tight text-[#171614] sm:text-4xl text-balance">
                  Let’s build and scale something meaningful.
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-[#5C5850]">
                  Reach out directly to Noa Maréchal in Paris or continue chatting with Nono above
                  for any role-specific breakdown.
                </p>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row lg:flex-col">
                <div className="flex items-center gap-2">
                  <a
                    href={`mailto:${NOA_CONTACT.email}`}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-[#1C3D35] px-5 py-3 text-xs font-medium text-[#FAF7F2] whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-[#132C26]"
                  >
                    <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{NOA_CONTACT.email}</span>
                  </a>
                  <button
                    type="button"
                    onClick={handleCopyEmail}
                    aria-label="Copy email address"
                    className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border border-[#171614]/15 bg-[#FFFDF9] text-[#171614] shrink-0 transition-colors duration-150 hover:bg-[#FAF7F2]"
                  >
                    {copiedEmail ? (
                      <Check className="h-4 w-4 text-[#1C3D35]" aria-hidden="true" />
                    ) : (
                      <Copy className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>

                <a
                  href={NOA_CONTACT.linkedin}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#171614]/15 bg-[#FFFDF9] px-5 py-3 text-xs font-medium text-[#171614] whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-[#FAF7F2]"
                >
                  <span>LinkedIn · {NOA_CONTACT.linkedinDisplay}</span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-[#5C5850]" aria-hidden="true" />
                </a>
              </div>
            </motion.div>
          </section>
        </main>

        {/* Quiet Editorial Footer */}
        <footer className="border-t border-[#171614]/10 py-8">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 text-xs text-[#7C776E] lg:px-10">
            <span>Noa Maréchal · Paris, Île-de-France</span>
            <span>Nono Multilingual Career Assistant</span>
          </div>
        </footer>
      </div>
    </MotionConfig>
  );
}

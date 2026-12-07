"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Network,
  Menu,
  X,
  ArrowRight,
  Compass,
  Users,
  GitFork,
  ShieldCheck,
  Sparkles,
  Languages,
  Dna,
  FlaskConical,
  AlertTriangle,
  Clock,
  MapPin,
  Layers,
} from "lucide-react";

interface PublicProblemPreview {
  id: string;
  post_code: string;
  title: string;
  description: string;
  category: string;
  status: string;
  skills: string[];
  created_at: string;
}

interface PlatformStats {
  totalPublicProblems: number;
  activeContributors: number;
  solutionsCompleted: number;
  communitiesFormed: number;
}

export function PublicLandingPage() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [problems, setProblems] = useState<PublicProblemPreview[]>([]);
  const [stats, setStats] = useState<PlatformStats>({
    totalPublicProblems: 0,
    activeContributors: 0,
    solutionsCompleted: 0,
    communitiesFormed: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch("/api/public/landing", { cache: "no-store" });
        const json = await res.json();
        if (active && json.ok && json.data) {
          setProblems(json.data.problems || []);
          if (json.data.stats) setStats(json.data.stats);
        }
      } catch {
        // leave empty state
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const howItWorks = [
    {
      step: "01",
      title: "Discover real-world problems",
      desc: "Browse structured, constraint-tagged challenges from communities, labs, and field practitioners.",
      icon: Compass,
    },
    {
      step: "02",
      title: "Connect with skilled builders",
      desc: "Match with researchers, engineers, and domain experts based on verified skills and problem DNA.",
      icon: Users,
    },
    {
      step: "03",
      title: "Collaborate on solutions",
      desc: "Fork solution lineages, run constraint differential analysis, and document dead-ends transparently.",
      icon: GitFork,
    },
    {
      step: "04",
      title: "Validate and showcase impact",
      desc: "Attach reproducible evidence, pass peer verification, and publish measurable real-world outcomes.",
      icon: ShieldCheck,
    },
  ];

  const coreFeatures = [
    {
      title: "AI Duplicate Detection",
      desc: "Automatically surfaces related or previously reported challenges before duplicate effort begins.",
      icon: Sparkles,
    },
    {
      title: "AI Builder Matching",
      desc: "Connects open problem briefs with contributors whose skills and history fit the constraints.",
      icon: Users,
    },
    {
      title: "Multilingual Problem Reporting",
      desc: "Report and explore challenges across languages without losing technical precision.",
      icon: Languages,
    },
    {
      title: "Problem DNA",
      desc: "Captures hard constraints, available resources, and environmental conditions in one structured brief.",
      icon: Dna,
    },
    {
      title: "Constraint Differential Analysis (CDEV)",
      desc: "Compares candidate solutions against physical, cost, and operational constraints.",
      icon: FlaskConical,
    },
    {
      title: "Solution Lineage & Forking",
      desc: "Trace how every solution evolved and fork proven approaches for new local contexts.",
      icon: GitFork,
    },
    {
      title: "Dead-End Intelligence",
      desc: "Preserves failed experiments and negative results so future teams never repeat the same dead-ends.",
      icon: AlertTriangle,
    },
    {
      title: "Community Evidence Verification",
      desc: "Peer-reviewed proof obligations ensure claims are backed by verifiable data.",
      icon: ShieldCheck,
    },
    {
      title: "Solution Journey Timeline",
      desc: "Follow every milestone from initial problem discovery to field deployment.",
      icon: Clock,
    },
    {
      title: "Problem Heatmap",
      desc: "Visualize regional and domain clusters where urgent real-world challenges are emerging.",
      icon: MapPin,
    },
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* 1. NAVBAR */}
      <header className="sticky top-0 z-50 bg-slate-950/90 backdrop-blur-md border-b border-slate-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-teal-500/15 border border-teal-400/30 text-teal-400 flex items-center justify-center">
              <Network className="w-5 h-5" />
            </div>
            <span className="text-sm font-bold tracking-[0.18em] text-white">
              PROBLEMTRACE
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-xs font-semibold text-slate-300">
            <a href="#top" className="hover:text-teal-400 transition">
              Home
            </a>
            <a href="#explore" className="hover:text-teal-400 transition">
              Explore Problems
            </a>
            <a href="#how-it-works" className="hover:text-teal-400 transition">
              How It Works
            </a>
            <a href="#features" className="hover:text-teal-400 transition">
              Features
            </a>
            <a href="#about" className="hover:text-teal-400 transition">
              About
            </a>
          </nav>

          <div className="hidden md:flex items-center gap-3">
            <Link
              href="/login"
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-200 hover:text-white hover:bg-slate-800 transition"
            >
              Login
            </Link>
            <Link
              href="/signup"
              className="px-4 py-2 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 text-xs font-bold transition"
            >
              Get Started
            </Link>
          </div>

          <button
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="md:hidden p-2 rounded-xl text-slate-300 hover:bg-slate-800"
            aria-label="Toggle Menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-slate-800 bg-slate-950 px-4 py-4 space-y-3">
            <div className="flex flex-col gap-2 text-xs font-semibold text-slate-300">
              <a href="#top" onClick={() => setMobileMenuOpen(false)} className="py-1.5">
                Home
              </a>
              <a href="#explore" onClick={() => setMobileMenuOpen(false)} className="py-1.5">
                Explore Problems
              </a>
              <a href="#how-it-works" onClick={() => setMobileMenuOpen(false)} className="py-1.5">
                How It Works
              </a>
              <a href="#features" onClick={() => setMobileMenuOpen(false)} className="py-1.5">
                Features
              </a>
              <a href="#about" onClick={() => setMobileMenuOpen(false)} className="py-1.5">
                About
              </a>
            </div>
            <div className="flex gap-2 pt-2 border-t border-slate-800">
              <Link
                href="/login"
                className="flex-1 py-2 text-center rounded-xl border border-slate-700 text-xs font-semibold text-slate-200"
              >
                Login
              </Link>
              <Link
                href="/signup"
                className="flex-1 py-2 text-center rounded-xl bg-teal-500 text-slate-950 text-xs font-bold"
              >
                Get Started
              </Link>
            </div>
          </div>
        )}
      </header>

      {/* 2. HERO SECTION */}
      <section
        id="top"
        className="relative overflow-hidden border-b border-slate-800/80 bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-24 grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div className="space-y-6">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-500/10 border border-teal-400/25 text-teal-300 text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5" />
              Intelligent Real-World Problem Discovery and Solution Network
            </span>
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white leading-tight">
              Every Problem Deserves a Solution.
            </h1>
            <p className="text-sm sm:text-base text-slate-300 max-w-xl leading-relaxed">
              Discover real-world challenges, connect with innovators, and transform ideas into meaningful solutions.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <a
                href="#explore"
                className="px-5 py-3 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 text-sm font-bold inline-flex items-center gap-2 transition"
              >
                <span>Explore Problems</span>
                <ArrowRight className="w-4 h-4" />
              </a>
              <Link
                href="/signup"
                className="px-5 py-3 rounded-xl border border-slate-700 hover:border-teal-400/60 hover:bg-slate-800/60 text-white text-sm font-semibold transition"
              >
                Get Started
              </Link>
            </div>
          </div>

          {/* Abstract Network Illustration */}
          <div className="relative flex items-center justify-center">
            <div className="w-full max-w-md aspect-square rounded-3xl bg-slate-900/70 border border-slate-800 p-6 flex items-center justify-center shadow-2xl">
              <svg viewBox="0 0 320 320" className="w-full h-full">
                <defs>
                  <linearGradient id="ptGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#14b8a6" />
                    <stop offset="100%" stopColor="#06b6d4" />
                  </linearGradient>
                </defs>
                <g stroke="url(#ptGrad)" strokeOpacity="0.35" strokeWidth="1.5">
                  <line x1="160" y1="160" x2="70" y2="80" />
                  <line x1="160" y1="160" x2="250" y2="90" />
                  <line x1="160" y1="160" x2="245" y2="230" />
                  <line x1="160" y1="160" x2="75" y2="235" />
                  <line x1="70" y1="80" x2="250" y2="90" />
                  <line x1="250" y1="90" x2="245" y2="230" />
                  <line x1="75" y1="235" x2="245" y2="230" />
                </g>
                <circle cx="160" cy="160" r="22" fill="#0f172a" stroke="#2dd4bf" strokeWidth="2.5" />
                <circle cx="70" cy="80" r="12" fill="#0f172a" stroke="#06b6d4" strokeWidth="2" />
                <circle cx="250" cy="90" r="14" fill="#0f172a" stroke="#2dd4bf" strokeWidth="2" />
                <circle cx="245" cy="230" r="12" fill="#0f172a" stroke="#06b6d4" strokeWidth="2" />
                <circle cx="75" cy="235" r="14" fill="#0f172a" stroke="#2dd4bf" strokeWidth="2" />
              </svg>
            </div>
          </div>
        </div>
      </section>

      {/* 3. HOW IT WORKS */}
      <section id="how-it-works" className="py-16 sm:py-20 border-b border-slate-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-10">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <h2 className="text-2xl sm:text-3xl font-bold text-white">How It Works</h2>
            <p className="text-xs sm:text-sm text-slate-400">
              From problem discovery to verified real-world impact in four structured stages.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {howItWorks.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="rounded-2xl bg-slate-900/70 border border-slate-800 p-5 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-teal-400">{item.step}</span>
                    <Icon className="w-5 h-5 text-cyan-400" />
                  </div>
                  <h3 className="text-sm font-bold text-white">{item.title}</h3>
                  <p className="text-xs text-slate-400 leading-relaxed">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. CORE FEATURES */}
      <section id="features" className="py-16 sm:py-20 border-b border-slate-800/80 bg-slate-900/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-10">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <h2 className="text-2xl sm:text-3xl font-bold text-white">Core Features</h2>
            <p className="text-xs sm:text-sm text-slate-400">
              Built for rigorous problem-solving, constraint analysis, and verifiable solution lineage.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {coreFeatures.map((f) => {
              const Icon = f.icon;
              return (
                <div
                  key={f.title}
                  className="rounded-2xl bg-slate-900/80 border border-slate-800 p-5 space-y-2.5 hover:border-teal-500/40 transition"
                >
                  <div className="w-9 h-9 rounded-xl bg-teal-500/10 border border-teal-400/20 text-teal-400 flex items-center justify-center">
                    <Icon className="w-4 h-4" />
                  </div>
                  <h3 className="text-sm font-bold text-white">{f.title}</h3>
                  <p className="text-xs text-slate-400 leading-relaxed">{f.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 5. EXPLORE PUBLIC PROBLEMS */}
      <section id="explore" className="py-16 sm:py-20 border-b border-slate-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold text-white">
                Explore Public Problems
              </h2>
              <p className="text-xs sm:text-sm text-slate-400 mt-1">
                Live public problem briefs from the PROBLEMTRACE network.
              </p>
            </div>
            <Link
              href="/signup"
              className="text-xs font-semibold text-teal-400 hover:text-teal-300 inline-flex items-center gap-1"
            >
              <span>Join to contribute</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-44 rounded-2xl bg-slate-900/60 border border-slate-800 animate-pulse"
                />
              ))}
            </div>
          ) : problems.length === 0 ? (
            <div className="rounded-2xl bg-slate-900/70 border border-slate-800 p-10 text-center space-y-3">
              <Layers className="w-8 h-8 text-slate-500 mx-auto" />
              <p className="text-sm font-semibold text-white">
                No public problems published yet
              </p>
              <p className="text-xs text-slate-400">
                Be the first to publish a real-world problem brief on PROBLEMTRACE.
              </p>
              <Link
                href="/signup"
                className="inline-block px-4 py-2 rounded-xl bg-teal-500 text-slate-950 text-xs font-bold"
              >
                Get Started
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {problems.map((p) => (
                <div
                  key={p.id}
                  className="rounded-2xl bg-slate-900/80 border border-slate-800 p-5 flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-teal-400 truncate">
                        {p.category}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 font-medium">
                        {p.status}
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-white line-clamp-2">
                      {p.title}
                    </h3>
                    <p className="text-xs text-slate-400 line-clamp-3 leading-relaxed">
                      {p.description}
                    </p>
                  </div>
                  <div className="pt-3 border-t border-slate-800 flex items-center justify-between">
                    <span className="text-[11px] text-slate-500">
                      {p.post_code}
                    </span>
                    <Link
                      href="/login"
                      className="text-xs font-semibold text-teal-400 hover:text-teal-300"
                    >
                      Sign in to collaborate →
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 6. PLATFORM IMPACT */}
      <section id="about" className="py-16 sm:py-20 border-b border-slate-800/80 bg-slate-900/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
          <div className="text-center max-w-xl mx-auto space-y-2">
            <h2 className="text-2xl sm:text-3xl font-bold text-white">Platform Impact</h2>
            <p className="text-xs sm:text-sm text-slate-400">
              Live metrics from the PROBLEMTRACE database.
            </p>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: "Total Public Problems", value: stats.totalPublicProblems },
              { label: "Active Contributors", value: stats.activeContributors },
              { label: "Solutions Completed", value: stats.solutionsCompleted },
              { label: "Communities Formed", value: stats.communitiesFormed },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-2xl bg-slate-900/80 border border-slate-800 p-5 text-center space-y-1"
              >
                <p className="text-2xl sm:text-3xl font-extrabold text-teal-400">
                  {stat.value}
                </p>
                <p className="text-xs text-slate-400">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 7. FINAL CALL TO ACTION */}
      <section className="py-16 sm:py-24 text-center px-4 sm:px-6">
        <div className="max-w-2xl mx-auto space-y-5">
          <h2 className="text-2xl sm:text-4xl font-extrabold text-white">
            Be the Person Who Turns Problems Into Possibilities.
          </h2>
          <Link
            href="/signup"
            className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 text-sm font-bold transition"
          >
            <span>Join PROBLEMTRACE</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>

      {/* 8. FOOTER */}
      <footer className="mt-auto border-t border-slate-800 bg-slate-950 py-8 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <div className="flex items-center gap-2">
            <Network className="w-4 h-4 text-teal-400" />
            <span className="font-bold text-slate-200">PROBLEMTRACE</span>
            <span>· Intelligent Real-World Problem Discovery and Solution Network</span>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <a href="#about" className="hover:text-teal-400">
              About
            </a>
            <a href="mailto:support@problemtrace.org" className="hover:text-teal-400">
              Contact
            </a>
            <Link href="/login" className="hover:text-teal-400">
              Privacy Policy
            </Link>
            <Link href="/signup" className="hover:text-teal-400">
              Terms of Service
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

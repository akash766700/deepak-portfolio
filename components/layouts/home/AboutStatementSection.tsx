"use client";

import React, { useEffect, useRef } from "react";
import Box from "@mui/material/Box";
import Container from "@mui/material/Container";
import Typography from "@mui/material/Typography";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ABOUT_STATEMENT_DATA } from "@/assets/Generic-data";
import LanyardBadge from "@/components/widgets/LanyardBadge";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

const WORDS = ABOUT_STATEMENT_DATA.statement.split(" ");

export default function AboutStatementSection() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const headlineRef = useRef<HTMLHeadingElement | null>(null);
  const cardRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;

    // Character-by-character scrub color reveal from faint grey to dark black
    const charElements = headlineRef.current?.querySelectorAll(".scrub-char");
    let ctx = gsap.context(() => {
      if (charElements && charElements.length > 0) {
        gsap.fromTo(
          charElements,
          {
            color: "rgba(15, 23, 42, 0.16)",
            opacity: 0.35,
          },
          {
            color: "#0F172A",
            opacity: 1,
            stagger: 0.02,
            ease: "none",
            scrollTrigger: {
              trigger: headlineRef.current,
              start: "top 82%",
              end: "bottom 48%",
              scrub: 0.8,
            },
          },
        );
      }

      // Gentle entrance reveal for the 3D Lanyard Badge
      if (cardRef.current) {
        gsap.fromTo(
          cardRef.current,
          {
            opacity: 0.2,
            y: 28,
          },
          {
            opacity: 1,
            y: 0,
            ease: "power2.out",
            force3D: true,
            scrollTrigger: {
              trigger: cardRef.current,
              start: "top 92%",
              end: "center 65%",
              scrub: 0.5,
            },
          },
        );
      }
    }, sectionRef);

    return () => {
      ctx.revert();
    };
  }, []);

  return (
    <Box
      ref={sectionRef}
      id="about"
      component="section"
      sx={{
        position: "relative",
        width: "100%",
        minHeight: "auto",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        bgcolor: "transparent",
        pt: { xs: 8, sm: 10, md: 12 },
        pb: { xs: 6, sm: 8, md: 10 },
        scrollMarginTop: { xs: "90px", md: "115px" },
        overflow: "visible",
        zIndex: 5,
      }}
    >
      <Container
        maxWidth="lg"
        sx={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          textAlign: "center",
          position: "relative",
          zIndex: 15,
          px: { xs: 2.5, sm: 4, md: 6 },
        }}
      >
        {/* Top Pill / Badge: 001 • WHO WE ARE */}
        <Box
          sx={{
            display: "inline-flex",
            alignItems: "center",
            gap: 1.2,
            px: 2,
            py: 0.65,
            mb: { xs: 3.5, md: 4.5 },
            bgcolor: "rgba(255, 255, 255, 0.72)",
            backdropFilter: "blur(14px)",
            WebkitBackdropFilter: "blur(14px)",
            border: "1px solid rgba(0, 0, 0, 0.08)",
            borderRadius: "9999px",
            boxShadow: "0 2px 10px rgba(0, 0, 0, 0.03)",
          }}
        >
          <Typography
            sx={{
              fontFamily: "var(--font-outfit), sans-serif",
              fontSize: { xs: "0.72rem", sm: "0.78rem" },
              fontWeight: 600,
              letterSpacing: "0.08em",
              color: "#64748B",
            }}
          >
            {ABOUT_STATEMENT_DATA.badgeNumber}
          </Typography>
          <Box
            sx={{
              width: 5,
              height: 5,
              borderRadius: "50%",
              bgcolor: "#0F172A",
            }}
          />
          <Typography
            sx={{
              fontFamily: "var(--font-outfit), sans-serif",
              fontSize: { xs: "0.72rem", sm: "0.78rem" },
              fontWeight: 600,
              letterSpacing: "0.08em",
              color: "#0F172A",
              textTransform: "uppercase",
            }}
          >
            {ABOUT_STATEMENT_DATA.badgeLabel}
          </Typography>
        </Box>

        {/* Main Headline: Refined, slightly smaller & editorial scale */}
        <Typography
          ref={headlineRef}
          component="h2"
          sx={{
            position: "relative",
            fontFamily: "var(--font-outfit), sans-serif",
            fontSize: {
              xs: "1.45rem",
              sm: "1.85rem",
              md: "2.35rem",
              lg: "2.65rem",
            },
            fontWeight: 450,
            lineHeight: { xs: 1.35, md: 1.3 },
            letterSpacing: "-0.025em",
            maxWidth: "860px",
            margin: "0 auto",
            userSelect: "none",
          }}
        >
          {WORDS.map((word, wordIdx) => (
            <span
              key={wordIdx}
              style={{
                display: "inline-block",
                whiteSpace: "nowrap",
                marginRight: "0.26em",
              }}
            >
              {word.split("").map((char, charIdx) => (
                <span
                  key={charIdx}
                  className="scrub-char"
                  style={{
                    display: "inline-block",
                    color: "rgba(15, 23, 42, 0.16)",
                    willChange: "color, opacity",
                  }}
                >
                  {char}
                </span>
              ))}
            </span>
          ))}
        </Typography>
      </Container>

      {/* Bottom Area: Infinite Sliding Marquee + Screen-Free 3D Lanyard */}
      <Box
        sx={{
          position: "relative",
          width: "100%",
          mt: { xs: 3, sm: 4, md: 5 },
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          overflow: "visible",
        }}
      >
        {/* Clipped Background Marquee Band (keeps horizontal scrollbars at 0 without clipping Lanyard!) */}
        <Box
          sx={{
            position: "absolute",
            inset: 0,
            overflow: "hidden",
            pointerEvents: "none",
            zIndex: 1,
          }}
        >
          {/* Infinite Sliding Marquee Track: Right-to-Left Continuous Animation */}
          <Box
            sx={{
              position: "absolute",
              top: "50%",
              transform: "translateY(-50%)",
              width: "max-content",
              whiteSpace: "nowrap",
              display: "flex",
              alignItems: "center",
              pointerEvents: "none",
              userSelect: "none",
              animation: "slideMarquee 58s linear infinite",
              "@keyframes slideMarquee": {
                "0%": {
                  transform: "translate3d(0, -50%, 0)",
                },
                "100%": {
                  transform: "translate3d(-50%, -50%, 0)",
                },
              },
            }}
          >
            {/* Repeat list twice for seamless infinite looping */}
            {[
              ...ABOUT_STATEMENT_DATA.marqueeMetrics,
              ...ABOUT_STATEMENT_DATA.marqueeMetrics,
              ...ABOUT_STATEMENT_DATA.marqueeMetrics,
              ...ABOUT_STATEMENT_DATA.marqueeMetrics,
            ].map((item, index) => (
              <Box
                key={index}
                sx={{
                  display: "inline-flex",
                  alignItems: "baseline",
                  gap: { xs: 2, sm: 3, md: 4 },
                  mx: { xs: 3, sm: 5, md: 7 },
                }}
              >
                {/* Bold Solid Metric Number (10+, 100%, 5X, etc.) */}
                <Typography
                  component="span"
                  sx={{
                    fontFamily: "var(--font-outfit), sans-serif",
                    fontSize: {
                      xs: "2.5rem",
                      sm: "3.8rem",
                      md: "5.8rem",
                      lg: "7.2rem",
                    },
                    fontWeight: 800,
                    letterSpacing: "-0.04em",
                    textTransform: "uppercase",
                    color: "#0F172A",
                    lineHeight: 1,
                  }}
                >
                  {item.value}
                </Typography>

                {/* Faded Label (YEARS EXPERIENCE, AUDIT COMPLIANCE, etc.) */}
                <Typography
                  component="span"
                  sx={{
                    fontFamily: "var(--font-outfit), sans-serif",
                    fontSize: {
                      xs: "2.5rem",
                      sm: "3.8rem",
                      md: "5.8rem",
                      lg: "7.2rem",
                    },
                    fontWeight: 800,
                    letterSpacing: "-0.035em",
                    textTransform: "uppercase",
                    color: "#CBD1DC",
                    opacity: 0.95,
                    lineHeight: 1,
                  }}
                >
                  {item.label}
                </Typography>
              </Box>
            ))}
          </Box>
        </Box>

        {/* Center 3D Interactive Executive Lanyard Badge over Marquee */}
        <Box
          ref={cardRef}
          sx={{
            position: "relative",
            zIndex: 3,
            width: "100%",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
          }}
        >
          <LanyardBadge height={{ xs: 400, sm: 460, md: 500 }} showHint={false} />
        </Box>
      </Box>
    </Box>
  );
}

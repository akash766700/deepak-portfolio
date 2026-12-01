import React from "react";
import dynamic from "next/dynamic";
import Box from "@mui/material/Box";
import Navbar from "@/components/widgets/Navbar";
import ConstellationField from "@/components/widgets/ConstellationField";
import HeroSection from "./HeroSection";
import AboutStatementSection from "./AboutStatementSection";

const CapabilitiesSection = dynamic(() => import("./CapabilitiesSection"));
const WhyChooseSection = dynamic(() => import("./WhyChooseSection"));
const ProcessStepperSection = dynamic(() => import("./ProcessStepperSection"));
const CaseStudiesSection = dynamic(() => import("./CaseStudiesSection"));
const TechnologyEcosystemSection = dynamic(() => import("./TechnologyEcosystemSection"));
const TestimonialsSection = dynamic(() => import("./TestimonialsSection"));
const PricingSection = dynamic(() => import("./PricingSection"));
const FAQSection = dynamic(() => import("./FAQSection"));
const Footer = dynamic(() => import("@/components/widgets/Footer"));

export default function HomeLayout() {
  return (
    <Box
      component="main"
      sx={{
        minHeight: "100vh",
        position: "relative",
        overflowX: "clip",
        bgcolor: "#FAFBFD",
      }}
    >
      {/* Global Persistent Animated Constellation Texture (Fixed behind ALL sections) */}
      <Box
        sx={{
          position: "fixed",
          inset: 0,
          width: "100vw",
          height: "100vh",
          zIndex: 0,
          pointerEvents: "none",
        }}
      >
        <ConstellationField
          mode="light"
          color="#1E293B"
          speed={1.2}
          size={0.8}
          strokeWidth={1.1}
          length={1.3}
          density={0.7}
          opacity={0.5}
        />
      </Box>
      <Navbar />
      <HeroSection />
      <AboutStatementSection />
      <CapabilitiesSection />
      <WhyChooseSection />
      <ProcessStepperSection />
      <CaseStudiesSection />
      <TechnologyEcosystemSection />
      <TestimonialsSection />
      <PricingSection />
      <FAQSection />
      <Footer />
    </Box>
  );
}

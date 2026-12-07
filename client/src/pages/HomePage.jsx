import React from "react";
import {
  HeroPromoBanners,
  AllInclusiveToursSection,
  FlashSaleSection,
  AboutUsSection,
} from "../components/home";
import { CombosSection } from "../components/combo";

export default function HomePage({
  serverTours = [],
  onSelectIntroTour,
  onBookTour,
  onBookCombo,
  onViewMoreTours,
  onViewMoreCombos,
}) {
  return (
    <>
      <HeroPromoBanners onSelectTour={onSelectIntroTour} />
      <AllInclusiveToursSection
        onSelectTour={onBookTour}
        serverTours={serverTours}
        onViewMoreTours={onViewMoreTours}
      />
      <FlashSaleSection
        onSelectTour={onBookTour}
        serverTours={serverTours}
        onViewMoreTours={onViewMoreTours}
      />
      <CombosSection
        onSelectTour={onBookCombo}
        onViewMoreCombos={onViewMoreCombos}
      />
      <AboutUsSection />
    </>
  );
}

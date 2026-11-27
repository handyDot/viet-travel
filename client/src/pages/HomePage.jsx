import React from "react";
import {
  HeroPromoBanners,
  AllInclusiveToursSection,
  FlashSaleSection,
  AboutUsSection,
} from "../components/home";
import { DestinationCatalogView } from "../components/tour";
import { CombosSection } from "../components/combo";

export default function HomePage({
  serverTours = [],
  onSelectIntroTour,
  onSelectDestination,
  onBookHotel,
  onBookTour,
  onBookCombo,
  onViewMoreTours,
  onViewMoreCombos,
}) {
  return (
    <>
      <HeroPromoBanners onSelectTour={onSelectIntroTour} />
      <DestinationCatalogView
        onSelectDestination={onSelectDestination}
        onSelectHotelForBooking={onBookHotel}
      />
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
